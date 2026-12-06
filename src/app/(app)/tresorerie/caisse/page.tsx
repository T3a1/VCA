import Link from "next/link";
import { Alerte, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { libelleValeur, VALEURS } from "@/lib/caisse";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "../acces";
import { euros } from "../montants";
import { ONGLETS_TRESORERIE } from "../onglets";
import { supprimerComptage } from "./actions";
import { Comptage } from "./Comptage";

const RETOURS: Record<string, { ton: "succes" | "erreur"; texte: string }> = {
  compte: { ton: "succes", texte: "Comptage enregistré." },
  supprime: { ton: "succes", texte: "Comptage supprimé." },
  champs: { ton: "erreur", texte: "Comptage impossible à enregistrer." },
  droits: { ton: "erreur", texte: "Action impossible avec tes droits." },
};

type Comptage = { id: string; detail: Record<string, number>; total: number; ecart: number | null; motif: string; note: string; created_at: string; profiles: { nom: string } | { nom: string }[] | null };

export default async function PageCaisse({ searchParams }: { searchParams: Promise<{ retour?: string; depuis?: string }> }) {
  const { retour, depuis } = await searchParams;
  const { asso, lit, ecrit } = await contexte();
  if (!lit) return <Card>La caisse est réservée au bureau et aux anciens de l’association.</Card>;

  const { data, error } = await (await createClient())
    .from("caisse_comptages")
    .select("id, detail, total, ecart, motif, note, created_at, profiles(nom)")
    .eq("asso_id", asso.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const message = retour ? RETOURS[retour] : undefined;
  const entete = (
    <>
      <Titre icone="euro" sousTitre={asso.nom}>Caisse</Titre>
      <Onglets onglets={ONGLETS_TRESORERIE} actif="/tresorerie/caisse" label="Trésorerie" />
    </>
  );
  if (error) return <>{entete}<EtatVide>La caisse n&apos;est pas encore disponible : la mise à jour de la base reste à appliquer.</EtatVide></>;

  const comptages = (data ?? []) as unknown as Comptage[];
  // « Repartir du dernier comptage » : ?depuis=<id> préremplit les quantités.
  const base = comptages.find((c) => c.id === depuis) ?? null;
  const nom = (p: Comptage["profiles"]) => (Array.isArray(p) ? p[0]?.nom : p?.nom)?.trim() || "Membre";

  return (
    <div className="flex flex-col gap-6">
      {entete}
      {message && <Alerte ton={message.ton}>{message.texte}</Alerte>}
      <Card ombre className="max-w-3xl">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="text-2xl">Compter la caisse</h2>
          {comptages[0] && !base && ecrit && <Link href={`/tresorerie/caisse?depuis=${comptages[0].id}`} className="text-sm font-semibold underline">Repartir du dernier comptage</Link>}
        </div>
        {ecrit ? <Comptage key={base?.id ?? "vide"} depart={base?.detail ?? {}} /> : <p>Seul le bureau compte la caisse ; tu peux consulter l&apos;historique.</p>}
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl">Historique</h2>
        {comptages.length === 0 && <EtatVide>Aucun comptage pour le moment.</EtatVide>}
        <ul className="grid max-w-3xl gap-3">
          {comptages.map((c) => (
            <li key={c.id}>
              <Card className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-xl">{euros(c.total)}</strong>
                  {c.ecart !== null && c.ecart !== 0 && <span className={`font-semibold ${c.ecart < 0 ? "text-terracotta" : ""}`}>{c.ecart > 0 ? "+" : ""}{euros(c.ecart)} depuis le précédent</span>}
                  {c.ecart === 0 && <span>Aucun écart</span>}
                  <span className="ml-auto text-sm">{new Date(c.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" })} · {nom(c.profiles)}</span>
                </div>
                {(c.motif || c.note) && <p className="break-words text-sm">{[c.motif, c.note].filter(Boolean).join(" — ")}</p>}
                <details className="text-sm">
                  <summary className="cursor-pointer font-semibold underline">Détail</summary>
                  <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                    {VALEURS.filter((v) => c.detail[String(v)]).map((v) => <li key={v}>{c.detail[String(v)]} × {libelleValeur(v)}</li>)}
                    {Object.keys(c.detail).length === 0 && <li>Caisse vide.</li>}
                  </ul>
                  <div className="mt-2 flex gap-4">
                    {ecrit && <Link href={`/tresorerie/caisse?depuis=${c.id}`} className="font-semibold underline">Repartir de ce comptage</Link>}
                    {ecrit && <form action={supprimerComptage}><input type="hidden" name="comptage" value={c.id} /><button className="font-semibold underline">Supprimer</button></form>}
                  </div>
                </details>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
