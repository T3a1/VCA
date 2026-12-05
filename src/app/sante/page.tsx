import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { chargerObligations } from "../calendrier/obligations/donnees";
import { contexte } from "./commun";
import { score } from "./score";

export default async function PageSante() {
  const { asso, ...membre } = await contexte();
  // Les accès et documents ne sont lisibles que par le bureau et les anciens : sinon le score serait faux.
  if (membre.role === "membre") return <Card>Le score de passation est réservé au bureau et aux anciens.</Card>;
  const supabase = await createClient();
  const compter = (table: string) => supabase.from(table).select("id", { count: "exact", head: true }).eq("asso_id", asso.id);
  const [passations, acces, documents, wiki, obligations] = await Promise.all([
    supabase.from("passations").select("checklist, fiche_poste").eq("asso_id", asso.id),
    supabase.from("acces").select("transfere_le").eq("asso_id", asso.id),
    compter("documents"),
    compter("wiki_fiches"),
    chargerObligations({ ...membre, assoId: asso.id, role: "bureau" }),
  ]);
  const erreur = passations.error ?? acces.error ?? documents.error ?? wiki.error;
  if (erreur) throw new Error(`sante: ${erreur.message}`);

  const etapes = passations.data!.flatMap((p) => (p.checklist ?? []) as { fait: boolean }[]);
  const { total, points } = score({
    passations: passations.data!.length,
    etapes: etapes.length,
    etapesFaites: etapes.filter((e) => e.fait).length,
    fiches: passations.data!.filter((p) => p.fiche_poste).length,
    accesTotal: acces.data!.length,
    accesTransferes: acces.data!.filter((a) => a.transfere_le).length,
    retards: obligations.flatMap((a) => a.lignes).filter((l) => !l.fait && l.reste < 0).length,
    documents: documents.count ?? 0,
    wiki: wiki.count ?? 0,
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">
        <span className="surligne">Santé de la passation</span> — {asso.nom}
      </h1>
      <Card ombre className="flex flex-col gap-2">
        <p className="text-6xl font-semibold">{total}/100</p>
        <progress value={total} max={100} aria-label="Score de passation" className="w-full" />
      </Card>
      <Card className="flex flex-col gap-2">
        <h2 className="text-2xl">Points à traiter</h2>
        {points.length === 0 && <p>Tout est prêt.</p>}
        <ul className="flex flex-col gap-2">
          {points.map((p) => (
            <li key={p.titre} className="flex flex-wrap items-center gap-2">
              <Badge ton="moutarde">+{p.gain}</Badge>
              <Link className="font-semibold underline" href={p.href}>
                {p.titre}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
