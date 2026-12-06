"use client";

import { useState } from "react";
import { Button, Envoyer, Fichier, Input, Modal, Select } from "@/components/ui";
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
            <div className="min-w-0 flex-1">
              <Select id={`dossier-${document.id}`} name="dossier" label="Dossier" defaultValue={document.dossierId ?? ""} required>
                {!document.dossierId && <option value="">Choisir…</option>}
                {dossiers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nom}
                  </option>
                ))}
              </Select>
            </div>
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
              <Fichier
                id={`fichier-${document.id}`}
                name="fichier"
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
                Mettre ce document à la corbeille ? Il reste restaurable pendant 30 jours.
              </p>
              <div className="flex flex-wrap gap-2">
                <Envoyer enCours="Suppression…">Oui, mettre à la corbeille</Envoyer>
                <Button type="button" variant="secondaire" onClick={() => setConfirme(false)}>
                  Annuler
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap justify-between gap-2">
              <Button type="button" variant="doux" onClick={() => setConfirme(true)}>
                Mettre à la corbeille…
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
