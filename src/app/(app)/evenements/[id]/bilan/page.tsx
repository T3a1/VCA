import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { masquer } from "@/lib/cloud/masking";
import { createClient } from "@/lib/supabase/server";
import { gereEvenement, lireEvenement } from "../../donnees";
import { nomDuBilan } from "./document";
import { ongletsEvenement } from "../../onglets";
import { Formulaire } from "./Formulaire";

export default async function PageBilan({ params }: { params: Promise<{ id: string }> }) {
  await requireMember();
  const e = await lireEvenement((await params).id);
  if (!e) notFound();
  const supabase = await createClient();
  const { data: existant } = await supabase
    .from("documents")
    .select("id, contenu")
    .eq("asso_id", e.asso_id)
    .eq("titre", masquer(nomDuBilan(e.titre, e.debut)).texte)
    .limit(1)
    .maybeSingle();
  const gere = await gereEvenement(e);

  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <div>
        <Titre icone="calendrier" sousTitre={e.titre}>Bilan</Titre>
        <Onglets label="Événement" onglets={ongletsEvenement(e.id, gere)} actif={`/evenements/${e.id}/bilan`} />
      </div>
      {existant ? (
        <>
          <Card className="whitespace-pre-wrap break-words">{existant.contenu}</Card>
          <p>
            Ce bilan fait partie de la mémoire de l’asso.{" "}
            <Link href={`/cloud?doc=${existant.id}`} className="font-semibold underline">Le voir dans le Cloud</Link>
          </p>
        </>
      ) : !gere ? (
        <EtatVide>Aucun bilan consultable pour cet événement.</EtatVide>
      ) : Date.parse(e.debut) > Date.now() ? (
        <EtatVide>Le bilan s’écrit une fois l’événement commencé.</EtatVide>
      ) : (
        <>
          <p>Chiffres et leçons rejoignent la mémoire : l’assistant pourra les citer au prochain bureau. Les données sensibles sont masquées.</p>
          <Formulaire evenementId={e.id} />
        </>
      )}
    </div>
  );
}
