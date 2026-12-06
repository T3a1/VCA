import Link from "next/link";
import { Badge, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { anneeValide, construireAnnee, MOIS, type EvtAnnee } from "@/lib/calendrier/annee";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { ONGLETS_CALENDRIER } from "../onglets";
import type { TypeAsso } from "../obligations/referentiel";
import { Imprimer } from "./Imprimer";

const FUSEAU = "Europe/Paris";
const jourCourt = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { timeZone: FUSEAU, day: "numeric" });

export default async function PageAnnee({ searchParams }: { searchParams: Promise<{ annee?: string }> }) {
  const membre = await requireMember((await getAssoActive())?.id);
  const courante = Number(new Date().toLocaleDateString("sv-SE", { timeZone: FUSEAU }).slice(0, 4));
  const annee = anneeValide((await searchParams).annee, courante);
  const supabase = await createClient();
  const global = membre.role === "admin_espace";

  let requeteAssos = supabase.from("assos").select("id, type").eq("espace_id", membre.espaceId);
  if (!global) requeteAssos = requeteAssos.eq("id", membre.assoId!);
  const assos = await requeteAssos;
  const types = (assos.error ? [] : assos.data).map((a) => a.type as TypeAsso);

  // Marge d'un jour de chaque côté pour le fuseau ; le regroupement se fait à l'heure de Paris.
  let requete = supabase
    .from("evenements")
    .select("id, titre, lieu, debut, assos(nom)")
    .eq("espace_id", membre.espaceId)
    .gte("debut", `${annee - 1}-01-01T00:00:00Z`)
    .lt("debut", `${annee + 1}-01-01T00:00:00Z`)
    .order("debut");
  if (!global) requete = requete.eq("asso_id", membre.assoId!);
  const { data, error } = await requete;
  if (error && !schemaAbsent(error)) throw new Error(`evenements: ${error.message}`);
  const evenements: EvtAnnee[] = ((error ? [] : data) as unknown as { id: string; titre: string; lieu: string | null; debut: string; assos: { nom: string } | null }[]).map(
    (e) => ({ id: e.id, titre: e.titre, lieu: e.lieu, debut: e.debut, asso: e.assos?.nom }),
  );

  const mois = construireAnnee(annee, types, evenements);
  const vide = mois.every((m) => !m.obligations.length && !m.evenements.length && !m.precedents.length);
  const lien = (a: number) => `/calendrier/annee?annee=${a}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="print:hidden">
        <Titre icone="calendrier" sousTitre="Obligations, événements et rappel de l’an dernier : anticipe tes mois chargés.">L’année de l’asso</Titre>
        <Onglets label="Calendrier" onglets={ONGLETS_CALENDRIER} actif="/calendrier/annee" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Année" className="flex items-center gap-3 print:hidden">
          <Link href={lien(annee - 1)} className="underline decoration-moutarde decoration-2">← {annee - 1}</Link>
          <Link href={lien(annee + 1)} className="underline decoration-moutarde decoration-2">{annee + 1} →</Link>
        </nav>
        <h2 className="text-2xl">{annee}</h2>
        <Imprimer />
      </div>

      {vide && <EtatVide>Rien de prévu en {annee} pour le moment. Les obligations et les événements apparaîtront ici.</EtatVide>}

      {!vide && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 print:grid-cols-3 print:gap-2">
          {mois.map((m) => (
            <li key={m.mois} className="break-inside-avoid">
              <Card className="flex h-full flex-col gap-2 p-3">
                <h3 className="text-lg font-semibold">{MOIS[m.mois - 1]}</h3>
                {m.obligations.map((o) => (
                  <Badge key={o.titre} ton="terracotta" className="block whitespace-normal">Obligation · {o.titre}</Badge>
                ))}
                {m.evenements.map((e) => (
                  <Link key={e.id} href={`/evenements/${e.id}`} className="text-sm underline decoration-moutarde decoration-2 print:no-underline">
                    <strong>{jourCourt(e.debut)}</strong> · {e.titre}
                    {e.asso ? ` (${e.asso})` : ""}
                  </Link>
                ))}
                {m.precedents.length > 0 && (
                  <div className="mt-auto border-t border-trait/30 pt-2 text-sm">
                    <p className="font-semibold">L’an dernier en {MOIS[m.mois - 1].toLowerCase()}</p>
                    <ul className="list-disc pl-5">
                      {m.precedents.map((e) => (
                        <li key={e.id}>{e.titre}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {!m.obligations.length && !m.evenements.length && !m.precedents.length && <p className="text-sm text-brun/60">Rien de prévu.</p>}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
