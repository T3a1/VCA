"use client";

import { useState } from "react";
import { Button, Envoyer, Input, Modal } from "@/components/ui";
import { SOURCES } from "@/lib/cloud/fichiers";
import { deplacerDocument, etiqueterDocument, renommerDocument, remplacerDocument, supprimerDocument } from "./actions";

/** Renommer, déplacer, remplacer ou supprimer un document (réservé au bureau). */
export function Gerer({
  assoId,
  document,
  dossiers,
}: {
  assoId: string;
  document: { id: string; titre: string; dossierId: string | null; etiquettes: string[] };
  dossiers: { id: string; nom: string }[];
}) {
  const [ouvert, setOuvert] = useState(false);
  const [confirme, setConfirme] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  function fermer() {
    setOuvert(false);
    setConfirme(false);
    setErreur(null);
  }

  const executer = (action: (donnees: FormData) => Promise<string | null>) => async (donnees: FormData) => {
    donnees.set("asso", assoId);
    donnees.set("document", document.id);
    const refus = await action(donnees).catch(() => "Connexion interrompue.");
    if (refus) setErreur(refus);
    else fermer();
  };

  return (
    <>
      <Button type="button" variant="secondaire" onClick={() => setOuvert(true)}>
        Gérer
      </Button>
      <Modal ouvert={ouvert} onFermer={fermer} titre="Gérer le document">
        <div className="flex flex-col gap-4">
          <p className="font-semibold break-all">{document.titre}</p>
          {erreur && (
            <p role="alert" className="font-semibold text-terracotta">
              {erreur}
            </p>
          )}

          <form action={executer(renommerDocument)} className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <Input
                id={`titre-${document.id}`}
                name="titre"
                label="Nom"
                defaultValue={document.titre}
                maxLength={200}
                required
              />
            </div>
            <Envoyer>Renommer</Envoyer>
          </form>

          <form action={executer(deplacerDocument)} className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold">
              Dossier
              <select
                name="dossier"
                defaultValue={document.dossierId ?? ""}
                required
                className="w-full rounded-bouton border border-brun bg-papier px-3 py-2 focus:outline-2 focus:outline-moutarde"
              >
                {!document.dossierId && <option value="">Choisir…</option>}
                {dossiers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nom}
                  </option>
                ))}
              </select>
            </label>
            <Envoyer>Déplacer</Envoyer>
          </form>
          <p className="text-sm">Déplacer change qui peut lire le document, y compris via l’assistant.</p>

          <form action={executer(etiqueterDocument)} className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <Input
                id={`etiquettes-${document.id}`}
                name="etiquettes"
                label="Étiquettes (séparées par des virgules)"
                defaultValue={document.etiquettes.join(", ")}
                maxLength={400}
              />
            </div>
            <Envoyer>Étiqueter</Envoyer>
          </form>

          <form action={executer(remplacerDocument)} className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <Input
                id={`fichier-${document.id}`}
                name="fichier"
                type="file"
                label="Nouvelle version"
                accept={Object.keys(SOURCES).map((e) => `.${e}`).join(",")}
                required
              />
            </div>
            <Envoyer enCours="Envoi…">Remplacer</Envoyer>
          </form>
          <p className="text-sm">
            L’ancienne version reste dans l’historique. Les données sensibles du nouveau fichier sont masquées
            automatiquement, sans relecture.
          </p>

          {confirme ? (
            <form action={executer(supprimerDocument)} className="flex flex-col gap-2">
              <p className="font-semibold text-terracotta">
                Supprimer définitivement le fichier et ses extraits mémorisés ? Cette action est irréversible.
              </p>
              <div className="flex flex-wrap gap-2">
                <Envoyer enCours="Suppression…">Oui, supprimer</Envoyer>
                <Button type="button" variant="secondaire" onClick={() => setConfirme(false)}>
                  Annuler
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap justify-between gap-2">
              <Button type="button" variant="doux" onClick={() => setConfirme(true)}>
                Supprimer…
              </Button>
              <Button type="button" variant="secondaire" onClick={fermer}>
                Fermer
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
