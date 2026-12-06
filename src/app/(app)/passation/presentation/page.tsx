import Link from "next/link";
import { EtatVide, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { sansMarkdown } from "@/lib/texte";
import { POSTES } from "../postes";
import { Diapos, type Diapo } from "./Diapos";

export const metadata = { title: "Présentation de passation" };

const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const jour = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
type Res<T> = { data: T[] | null; error: { code?: string; message?: string } | null };
const ok = <T,>(r: Res<T>): T[] => {
  if (schemaAbsent(r.error)) return [];
  if (r.error) throw new Error(`presentation: ${r.error.message}`);
  return r.data ?? [];
};

/** Guide d'un poste, une diapo par sujet : même sélection que le dossier de passation. */
export default async function Presentation({ searchParams }: { searchParams: Promise<{ poste?: string }> }) {
  const { poste } = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const id = m.assoId ?? "";
  const labels = Object.values(POSTES).map((p) => p.label);
  if (!poste || !labels.includes(poste)) {
    return (
      <>
        <Titre icone="fleche">Présentation de passation</Titre>
        <EtatVide action={<Link href="/passation/dossier" className="font-semibold underline">Choisir un poste</Link>}>
          Choisis un poste dans le dossier de passation, puis « Présenter ».
        </EtatVide>
      </>
    );
  }

  const cle = Object.entries(POSTES).find(([, p]) => p.label === poste)?.[0];
  const termes = [norm(poste), ...(cle ? [norm(cle.replace("_", " "))] : [])];
  const parle = (...t: (string | null | undefined)[]) => termes.some((x) => norm(t.filter(Boolean).join(" ")).includes(x));
  const supabase = await createClient();
  const [wikiR, tachesR, evtsR, contratsR, contactsR] = await Promise.all([
    supabase.from("wiki_fiches").select("id, titre, contenu").eq("asso_id", id).order("updated_at", { ascending: false }).limit(300),
    supabase.from("taches").select("id, titre, echeance").eq("asso_id", id).neq("statut", "fait").order("echeance", { nullsFirst: false }).limit(200),
    supabase.from("evenements").select("id, titre, debut, lieu").eq("asso_id", id).gte("debut", new Date().toISOString()).order("debut").limit(6),
    supabase.from("contrats").select("id, intitule, fournisseur, echeance").eq("asso_id", id).order("echeance").limit(50),
    supabase.from("partenaires").select("id, nom, contact_nom, email, telephone").eq("asso_id", id).order("nom").limit(100),
  ]);
  const wiki = ok(wikiR as Res<{ id: string; titre: string; contenu: string }>).filter((f) => parle(f.titre, f.contenu)).slice(0, 12);
  const taches = ok(tachesR as Res<{ id: string; titre: string; echeance: string | null }>);
  const tachesPoste = taches.filter((t) => parle(t.titre));
  const aFaire = (tachesPoste.length ? tachesPoste : taches).slice(0, 8);
  const evts = ok(evtsR as Res<{ id: string; titre: string; debut: string; lieu: string | null }>);
  const contrats = ok(contratsR as Res<{ id: string; intitule: string; fournisseur: string | null; echeance: string }>).filter((c) => parle(c.intitule, c.fournisseur)).slice(0, 8);
  const contacts = ok(contactsR as Res<{ id: string; nom: string; contact_nom: string | null; email: string | null; telephone: string | null }>)
    .filter((c) => parle(c.nom, c.contact_nom))
    .slice(0, 8);

  const diapos: Diapo[] = [{ titre: `Passation : ${poste}`, sous: asso?.nom ?? undefined, texte: "Ce qu'il faut savoir pour reprendre le poste." }];
  for (const f of wiki) diapos.push({ titre: f.titre, texte: sansMarkdown(f.contenu).slice(0, 480) });
  if (aFaire.length) diapos.push({ titre: "À faire", lignes: aFaire.map((t) => `${t.titre}${t.echeance ? ` — pour le ${jour(t.echeance)}` : ""}`) });
  if (evts.length) diapos.push({ titre: "Événements à venir", lignes: evts.map((e) => `${e.titre} — ${jour(e.debut)}${e.lieu ? `, ${e.lieu}` : ""}`) });
  if (contrats.length) diapos.push({ titre: "Contrats", lignes: contrats.map((c) => `${c.intitule}${c.fournisseur ? ` (${c.fournisseur})` : ""} — échéance le ${jour(c.echeance)}`) });
  if (contacts.length)
    diapos.push({ titre: "Contacts utiles", lignes: contacts.map((c) => [c.nom, c.contact_nom, c.email, c.telephone].filter(Boolean).join(" · ")) });
  diapos.push({ titre: "Des questions ?", texte: "L'assistant répond avec les sources de l'asso, à tout moment." });

  return <Diapos diapos={diapos} retour={`/passation/dossier?poste=${encodeURIComponent(poste)}`} />;
}
