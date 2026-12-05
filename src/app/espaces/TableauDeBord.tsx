import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Card } from "@/components/ui";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { conflitsAVenir } from "../calendrier/avenir";
import { chargerObligations, dateFr, delai } from "../calendrier/obligations/donnees";
import { formaterPeriode } from "../evenements/dates";
import { listerEvenements } from "../evenements/donnees";
import { POSTES } from "../passation/postes";

function Bloc({ titre, href, lien, children }: { titre: string; href: string; lien: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col items-start gap-2">
      <h3 className="text-xl">{titre}</h3>
      {children}
      <Link href={href} className="mt-auto font-semibold text-terracotta underline">
        {lien}
      </Link>
    </Card>
  );
}

/** Résumé d'une asso, pour ses membres et l'admin de l'espace. */
export async function TableauDeBord({ assoId }: { assoId: string }) {
  const membre = await getCurrentMember(assoId);
  if (!membre) return null;
  const supabase = await createClient();
  const [evenements, obligations, passations] = await Promise.all([
    listerEvenements(membre.espaceId),
    chargerObligations(membre),
    supabase.from("passations").select("id, poste, checklist").eq("asso_id", assoId).eq("statut", "en_cours"),
  ]);
  if (passations.error) throw new Error(`passations: ${passations.error.message}`);

  const prochains = evenements.filter((e) => e.asso_id === assoId && Date.parse(e.fin) > Date.now()).slice(0, 3);
  const conflits = conflitsAVenir(evenements).filter((c) => c.a.asso_id === assoId || c.b.asso_id === assoId);
  const urgentes = obligations.find((a) => a.id === assoId)?.lignes.filter((l) => l.urgente) ?? [];
  const voitPassations = membre.role !== "membre";

  return (
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      <Bloc titre="Prochains événements" href="/evenements" lien="Tous les événements">
        {prochains.length === 0 && <p>Rien de prévu.</p>}
        {prochains.map((e) => (
          <Link key={e.id} href={`/evenements/${e.id}`}>
            <strong className="underline">{e.titre}</strong>
            <span className="block text-sm">{formaterPeriode(e.debut, e.fin)}</span>
          </Link>
        ))}
      </Bloc>
      <Bloc titre="Conflits" href="/calendrier" lien="Voir le calendrier">
        {conflits.length === 0 && <Badge ton="sauge">Aucun conflit</Badge>}
        {conflits.slice(0, 3).map((c) => {
          // L'événement de l'autre asso est celui à nommer dans l'alerte.
          const [nous, eux] = c.a.asso_id === assoId ? [c.a, c.b] : [c.b, c.a];
          return (
            <p key={c.a.id + c.b.id} className="text-sm">
              <Badge ton="terracotta">{c.motif === "lieu" ? "Même lieu" : "Même soir"}</Badge>{" "}
              <strong>{nous.titre}</strong> et « {eux.titre} » ({eux.assos?.nom})
            </p>
          );
        })}
      </Bloc>
      <Bloc titre="Échéances proches" href="/calendrier/obligations" lien="Toutes les obligations">
        {urgentes.length === 0 && <Badge ton="sauge">Rien d’urgent</Badge>}
        {urgentes.slice(0, 3).map((u) => (
          <p key={u.titre} className="text-sm">
            <Badge ton="terracotta">{delai(u.reste)}</Badge> <strong>{u.titre}</strong> ({dateFr(u.date)})
          </p>
        ))}
      </Bloc>
      {voitPassations && (
        <Bloc titre="Passation en cours" href="/passation" lien="Ouvrir la passation">
          {passations.data.length === 0 && <p>Aucune passation en cours.</p>}
          {passations.data.map((p) => {
            const liste = p.checklist as { fait: boolean }[];
            return (
              <p key={p.id}>
                {POSTES[p.poste]?.label ?? p.poste}{" "}
                <Badge ton="moutarde">{liste.filter((i) => i.fait).length}/{liste.length}</Badge>
              </p>
            );
          })}
        </Bloc>
      )}
    </div>
  );
}
