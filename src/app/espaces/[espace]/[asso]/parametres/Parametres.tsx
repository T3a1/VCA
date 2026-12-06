"use client";

import { useActionState } from "react";
import { Alerte } from "@/components/ui/Alerte";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Case } from "@/components/ui/Case";
import { Envoyer } from "@/components/ui/Envoyer";
import { Input } from "@/components/ui/Input";
import { ZoneTexte } from "@/components/ui/ZoneTexte";
import { enregistrerParametres, testerWebhook, type Retour } from "./actions";

function Message({ etat }: { etat: Retour }) {
  if (etat.erreur) return <Alerte ton="erreur">{etat.erreur}</Alerte>;
  if (etat.message) return <Alerte ton="succes">{etat.message}</Alerte>;
  return null;
}

export function Parametres({
  assoId,
  nom,
  description,
  logoUrl,
  webhookMasque,
}: {
  assoId: string;
  nom: string;
  description: string;
  logoUrl: string;
  /** Webhook déjà enregistré, masqué : le jeton ne quitte jamais le serveur. */
  webhookMasque: string | null;
}) {
  const [etat, enregistrer] = useActionState(enregistrerParametres, {});
  const [test, tester, testEnCours] = useActionState(testerWebhook, {});

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <form action={enregistrer} className="flex flex-col gap-4">
          <input type="hidden" name="asso_id" value={assoId} />
          <ZoneTexte
            id="description"
            name="description"
            label="Description de ton asso"
            defaultValue={description}
            rows={4}
            maxLength={500}
            placeholder="Qui es-tu, que fais-tu ?"
          />
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-60 flex-1">
              <Input
                id="logo_url"
                name="logo_url"
                type="url"
                label="Adresse du logo (https://…)"
                defaultValue={logoUrl}
                maxLength={500}
                placeholder="https://exemple.org/logo.png"
              />
            </div>
            {logoUrl && (
              // Aperçu d'une adresse externe saisie par le bureau : pas de next/image (domaines inconnus).
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={`Logo de ${nom}`}
                className="size-20 rounded-carte border border-trait bg-papier object-contain"
              />
            )}
          </div>
          <Input
            id="webhook"
            name="webhook"
            type="password"
            autoComplete="off"
            label="Webhook Discord"
            placeholder={webhookMasque ? `Enregistré : ${webhookMasque}` : "https://discord.com/api/webhooks/…"}
          />
          <p className="-mt-2 text-sm">
            Dans Discord : Paramètres du salon, Intégrations, Webhooks. Laisse vide pour garder l&apos;actuel.
          </p>
          {webhookMasque && (
            <Case name="retirer_webhook" className="text-sm font-semibold">
              Retirer le webhook enregistré
            </Case>
          )}
          <Message etat={etat} />
          <div>
            <Envoyer enCours="Enregistrement…">Enregistrer</Envoyer>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="text-xl">Tester le webhook</h2>
        <p className="mt-1 text-sm">
          Poste un message de test dans le salon. Enregistre d&apos;abord si tu viens de changer le webhook.
        </p>
        <form action={tester} className="mt-3 flex flex-col gap-3">
          <input type="hidden" name="asso_id" value={assoId} />
          <Message etat={test} />
          <div>
            <Button variant="secondaire" disabled={testEnCours}>
              {testEnCours ? "Envoi…" : "Tester"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
