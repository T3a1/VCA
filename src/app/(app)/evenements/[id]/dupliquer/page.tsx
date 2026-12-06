import { notFound, redirect } from "next/navigation";
import { Card, Onglets, Titre } from "@/components/ui";
import { assosGerables, gereEvenement, lireEvenement, membreActif } from "../../donnees";
import { anneesAAjouter, dateReconduite, lirePreparation } from "../../duplication";
import { Formulaire } from "../../nouveau/Formulaire";
import { ongletsEvenement } from "../../onglets";
import { getCurrentMember } from "@/lib/auth";

const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export default async function PageDupliquer({ params }: { params: Promise<{ id: string }> }) {
  await membreActif();
  const source = await lireEvenement((await params).id);
  if (!source) notFound();
  const membre = await getCurrentMember(source.asso_id);
  if (!membre || !(await gereEvenement(source))) redirect(`/evenements/${source.id}`);
  const assos = (await assosGerables(membre)).filter((a) => a.id === source.asso_id);
  const { actions, budgets, depense } = await lirePreparation(source.id);
  const prevu = budgets.reduce((total, b) => total + b.prevu, 0);
  const annees = anneesAAjouter(source.debut);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Titre icone="calendrier" sousTitre={source.titre}>Reconduire l&apos;événement</Titre>
        <Onglets label="Événement" onglets={ongletsEvenement(source.id, true)} actif={`/evenements/${source.id}`} />
      </div>
      <Card className="flex flex-col gap-2">
        <p>
          <strong>Checklist :</strong>{" "}
          {actions.length ? `${actions.length} action(s) reprises, échéances décalées, responsables à désigner.` : "aucune à reprendre."}
        </p>
        <p>
          <strong>Budget indicatif :</strong>{" "}
          {budgets.length ? `${euros.format(prevu)} prévus la dernière fois, ${euros.format(depense)} dépensés.` : "aucun budget rattaché."}
        </p>
      </Card>
      <Formulaire
        assos={assos}
        initial={{
          source: source.id,
          asso_id: source.asso_id,
          titre: source.titre,
          lieu: source.lieu ?? "",
          description: source.description ?? "",
          debut: dateReconduite(source.debut, annees),
          fin: dateReconduite(source.fin, annees),
        }}
      />
    </div>
  );
}
