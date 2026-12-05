"use server";

import { revalidatePath } from "next/cache";
import { askClaude, MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { POSTES, type ItemChecklist, type Message } from "./postes";

async function contexte() {
  const m = await requireMember((await getAssoActive())?.id);
  if (!m.assoId || (m.role !== "bureau" && m.role !== "ancien")) throw new Error("droits");
  return { assoId: m.assoId, userId: m.userId, supabase: await createClient() };
}

export async function demarrerPassation(poste: string) {
  if (!POSTES[poste]) return { error: "Poste inconnu." };
  try {
    const { assoId, userId, supabase } = await contexte();
    const checklist: ItemChecklist[] = POSTES[poste].checklist.map((label) => ({ label, fait: false }));
    // Enrichissement : accès à transférer pour ce poste + prochaines obligations de l'asso.
    const [{ data: acces }, { data: obligations }] = await Promise.all([
      supabase.from("acces").select("service").eq("asso_id", assoId).eq("poste", poste).is("transfere_a", null),
      supabase
        .from("obligations_asso")
        .select("titre, echeance")
        .eq("asso_id", assoId)
        .eq("fait", false)
        .gte("echeance", new Date().toISOString().slice(0, 10))
        .order("echeance")
        .limit(3),
    ]);
    for (const a of acces ?? []) checklist.push({ label: `Transférer l'accès : ${a.service}`, fait: false });
    for (const o of obligations ?? []) {
      const date = new Date(o.echeance).toLocaleDateString("fr-FR");
      checklist.push({ label: `Échéance à reprendre : ${o.titre} (${date})`, fait: false });
    }
    const { error } = await supabase.from("passations").insert({ asso_id: assoId, poste, sortant_id: userId, checklist });
    if (error) return { error: "Création impossible." };
    revalidatePath("/passation");
    return {};
  } catch {
    return { error: "Réservé au bureau et aux anciens." };
  }
}

export async function cocher(id: string, index: number, fait: boolean) {
  try {
    const { supabase } = await contexte();
    const { data } = await supabase.from("passations").select("checklist").eq("id", id).single();
    const liste = (data?.checklist ?? []) as ItemChecklist[];
    if (!liste[index]) return { error: "Élément introuvable." };
    liste[index].fait = fait;
    const { error } = await supabase.from("passations").update({ checklist: liste }).eq("id", id);
    if (error) return { error: "La case n'a pas été enregistrée." };
    revalidatePath("/passation");
    return {};
  } catch {
    return { error: "La case n'a pas été enregistrée." };
  }
}

const SYSTEM_ENTRETIEN = (poste: string) => `Tu mènes un entretien de passation avec le sortant du poste « ${poste} » d'une association étudiante.
Pose UNE seule question courte à la fois, en français : missions récurrentes, échéances, contacts clés, pièges à éviter, outils et accès, ce qu'il referait autrement.
Rebondis sur ses réponses. Après 6 réponses environ, remercie-le et dis qu'il peut générer la fiche de poste. Ne demande jamais de mot de passe.`;

export async function repondreEntretien(id: string, reponse?: string): Promise<{ messages?: Message[]; error?: string }> {
  try {
    const { supabase } = await contexte();
    const { data } = await supabase.from("passations").select("poste, entretien").eq("id", id).single();
    if (!data) return { error: "Passation introuvable." };
    const messages = (data.entretien ?? []) as Message[];
    const r = reponse?.trim();
    if (r) messages.push({ role: "user", content: r.slice(0, 2000) });
    const poste = POSTES[data.poste]?.label ?? data.poste;
    const question = await askClaude({
      system: SYSTEM_ENTRETIEN(poste),
      maxTokens: 300,
      // L'échange commence toujours côté utilisateur, y compris après la première question.
      messages: [{ role: "user", content: "Commençons l'entretien." }, ...messages],
    });
    messages.push({ role: "assistant", content: question.trim() });
    const { error } = await supabase.from("passations").update({ entretien: messages }).eq("id", id);
    if (error) return { error: "La réponse n'a pas été enregistrée." };
    revalidatePath("/passation");
    return { messages };
  } catch (e) {
    if (e instanceof QuotaError) return { error: MESSAGE_QUOTA };
    return { error: "L'assistant est indisponible, réessaie dans un instant." };
  }
}

export async function genererFiche(id: string): Promise<{ error?: string }> {
  try {
    const { supabase } = await contexte();
    const { data } = await supabase.from("passations").select("poste, entretien").eq("id", id).single();
    const messages = (data?.entretien ?? []) as Message[];
    if (!data || messages.filter((m) => m.role === "user").length < 2) return { error: "Réponds d'abord à quelques questions." };
    const poste = POSTES[data.poste]?.label ?? data.poste;
    const transcript = messages.map((m) => `${m.role === "user" ? "Sortant" : "Entretien"} : ${m.content}`).join("\n");
    const texte = await askClaude({
      system: `Tu rédiges, en français et en markdown concis, à partir de l'entretien : d'abord une fiche de poste « ${poste} » (missions, échéances, contacts, outils), puis après une ligne contenant uniquement "---INFOS---" la liste des infos et accès à transmettre à l'entrant. N'invente rien, ne note aucun mot de passe.`,
      maxTokens: 1500,
      messages: [{ role: "user", content: transcript }],
    });
    const [fiche, infos] = texte.split("---INFOS---");
    const { error } = await supabase.from("passations").update({ fiche_poste: fiche.trim(), infos_a_transmettre: infos?.trim() ?? null }).eq("id", id);
    if (error) return { error: "La fiche n'a pas été enregistrée." };
    revalidatePath("/passation");
    return {};
  } catch (e) {
    if (e instanceof QuotaError) return { error: MESSAGE_QUOTA };
    return { error: "Génération impossible, réessaie." };
  }
}
