"use server";

import { revalidatePath } from "next/cache";
import { parisVersIso } from "@/app/(app)/evenements/dates";
import { askClaude, askMemory, MESSAGE_QUOTA, QuotaError, type EchangePrecedent, type MemoryAnswer } from "@/lib/ai";
import { candidats, doublonDe } from "@/lib/taches-liens";
import { consigne, parserProposition, TYPES, validerProposition, type Proposition, type TypeAction } from "@/lib/assistant/propositions";
import { createClient } from "@/lib/supabase/server";
import { noter } from "./agents/journal";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";

export async function poserQuestion(question: string, historique: EchangePrecedent[] = []): Promise<MemoryAnswer | { error: string }> {
  const q = question.trim();
  if (!q) return { error: "Pose une question." };
  if (q.length > 1000) return { error: "Question trop longue." };
  const membre = await requireMember((await getAssoActive())?.id);
  if (!membre.assoId) return { error: "Choisis d'abord une asso." };
  try {
    return await askMemory(
      membre.assoId,
      q,
      membre.role,
      historique.slice(-3).map((e) => ({ question: String(e.question).slice(0, 500), answer: String(e.answer).slice(0, 1500) })),
    );
  } catch (e) {
    console.error("assistant", e);
    if (e instanceof QuotaError) return { error: MESSAGE_QUOTA };
    return { error: "L'assistant est indisponible, réessaie dans un instant." };
  }
}

/** Qui peut déclencher quoi : même règle que les pages (et la RLS tranche en dernier). */
async function droit(type: TypeAction) {
  const membre = await requireMember((await getAssoActive())?.id);
  const bureau = membre.role === "bureau" || membre.role === "admin_espace";
  const permis = type === "annonce" ? membre.role === "admin_espace" : bureau;
  return { membre, permis, asso: await getAssoActive() };
}
const REFUS: Record<TypeAction, string> = {
  tache: "Seul le bureau peut créer une tâche.",
  reunion: "Seul le bureau peut préparer une réunion.",
  annonce: "Seul l'administrateur de l'espace peut publier une annonce.",
};

/** Étape 1 : l'IA comprend la phrase et prépare l'action. Rien n'est écrit. */
export async function proposerAction(type: string, texte: string): Promise<{ proposition: Proposition } | { error: string }> {
  if (!(TYPES as string[]).includes(type)) return { error: "Action inconnue." };
  const t = type as TypeAction;
  const phrase = texte.trim().slice(0, 1000);
  if (!phrase) return { error: "Dis ce qu'il faut faire après l'action, par exemple « relancer la mairie vendredi »." };
  const { membre, permis } = await droit(t);
  if (!permis) return { error: REFUS[t] };
  try {
    const brut = await askClaude({
      system: consigne(t),
      maxTokens: 500,
      messages: [{ role: "user", content: `Date de référence : ${new Date().toISOString().slice(0, 10)}\n\n${phrase}` }],
    });
    let proposition = parserProposition(t, brut);
    if (!proposition) return { error: "Je n'ai pas bien compris : reformule avec plus de détails (date, lieu…)." };
    if (proposition.type === "tache" && membre.assoId) {
      const supabase = await createClient();
      const [{ data: membres }, { data: existantes }] = await Promise.all([
        supabase.from("membres").select("user_id, profiles(nom)").eq("asso_id", membre.assoId),
        supabase.from("taches").select("titre").eq("asso_id", membre.assoId).neq("statut", "fait"),
      ]);
      const liste = (membres ?? []).flatMap((m) => {
        const nom = ([m.profiles].flat()[0] as { nom?: string } | null)?.nom?.trim();
        return nom ? [{ id: m.user_id as string, nom }] : [];
      });
      const trouves = proposition.responsableNom ? candidats(proposition.responsableNom, liste) : [];
      proposition = {
        ...proposition,
        responsableId: trouves.length === 1 ? trouves[0].id : null,
        responsableNom: trouves.length === 1 ? trouves[0].nom : proposition.responsableNom,
        candidats: trouves.length > 1 ? trouves : undefined,
        doublon: doublonDe(proposition.titre, (existantes ?? []).map((t) => String(t.titre))),
      };
    }
    return { proposition };
  } catch (e) {
    console.error("assistant-action", e);
    return { error: e instanceof QuotaError ? MESSAGE_QUOTA : "L'assistant est indisponible, réessaie dans un instant." };
  }
}

/** Étape 2 : après confirmation, la proposition est revalidée puis écrite avec les droits de l'utilisateur. */
export async function confirmerAction(brut: Proposition): Promise<{ ok: true; href: string; message: string } | { error: string }> {
  const proposition = validerProposition(String(brut?.type), brut as unknown as Record<string, unknown>);
  if (!proposition) return { error: "Action invalide." };
  const { membre, permis, asso } = await droit(proposition.type);
  if (!permis || !asso || !membre.assoId) return { error: REFUS[proposition.type] };
  const supabase = await createClient();
  if (proposition.type === "tache") {
    const { error } = await supabase.from("taches").insert({ asso_id: membre.assoId, titre: proposition.titre, responsable_id: proposition.responsableId, echeance: proposition.echeance });
    if (error) return { error: "La tâche n'a pas pu être créée." };
    revalidatePath("/taches");
    return trace(membre.assoId, proposition, "/taches?vue=toutes", `Tâche « ${proposition.titre} » créée.`);
  }
  if (proposition.type === "annonce") {
    const { error } = await supabase.from("annonces").insert({ espace_id: asso.espace_id, titre: proposition.titre, message: proposition.message });
    if (error) return { error: "L'annonce n'a pas pu être publiée." };
    revalidatePath("/annonces");
    return trace(membre.assoId, proposition, "/annonces", `Annonce « ${proposition.titre} » publiée.`);
  }
  const debut = parisVersIso(proposition.debut);
  if (!debut) return { error: "Date de réunion invalide." };
  const { data, error } = await supabase.from("reunions").insert({ asso_id: membre.assoId, titre: proposition.titre, debut, lieu: proposition.lieu, created_by: membre.userId }).select("id").single();
  if (error) return { error: "La réunion n'a pas pu être créée." };
  revalidatePath("/reunions");
  return trace(membre.assoId, proposition, `/reunions/${data.id}`, `Réunion « ${proposition.titre} » créée.`);
}

async function trace(assoId: string, proposition: Proposition, href: string, message: string) {
  await noter({ assoId, source: "assistant", action: proposition.type, contenu: proposition }, { statut: "confirme", resultat: message, href });
  return { ok: true as const, href, message };
}
