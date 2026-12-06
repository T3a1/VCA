import Link from "next/link";
import { Alerte, Badge, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { detecterManques, MESSAGE_QUOTA, QuotaError, type ManquesPoste } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { ONGLETS_PASSATION } from "../onglets";

export default async function Manques() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const autorise = !!m.assoId && (m.role === "bureau" || m.role === "ancien");
  let postes: ManquesPoste[] = [];
  let erreur = "";
  if (autorise) {
    try {
      postes = await detecterManques(m.assoId!, m.role);
    } catch (e) {
      erreur = e instanceof QuotaError ? MESSAGE_QUOTA : "L'analyse est indisponible, réessaie dans un instant.";
    }
  }
  const total = postes.flatMap((p) => p.manques).filter((x) => !x.couvert).length;

  return (
    <>
      <Titre icone="fleche" sousTitre="L'IA compare les documents de l'asso aux sujets qu'un successeur doit retrouver, poste par poste.">
        Ce qu'il manque pour la passation
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation/manques" label="Passation" />
      {!autorise && <EtatVide>Réservé au bureau et aux anciens.</EtatVide>}
      {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
      {autorise && !erreur && (
        <>
          <p className="mb-4 font-semibold">{total === 0 ? "Tout est couvert." : `${total} sujet${total > 1 ? "s" : ""} à compléter.`}</p>
          <div className="grid max-w-4xl gap-6 md:grid-cols-2">
            {postes.map((p) => (
              <Card key={p.poste} ombre>
                <h2 className="mb-3 text-2xl">{p.label}</h2>
                <ul className="flex flex-col gap-3">
                  {p.manques.map((x) => (
                    <li key={x.sujet}>
                      <div className="flex items-center gap-2">
                        <Badge ton={x.couvert ? "sauge" : "sable"}>{x.couvert ? "Couvert" : "À compléter"}</Badge>
                        <span className="font-semibold">{x.sujet}</span>
                      </div>
                      {x.suggestion && <p className="mt-1 text-sm text-brun/70">{x.suggestion}</p>}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
          <p className="mt-6">
            <Link href="/cloud" className="font-semibold text-terracotta underline">Ajouter des documents dans le cloud</Link>
          </p>
        </>
      )}
    </>
  );
}
