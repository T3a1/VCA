"use client";

import { useState } from "react";
import { Alerte, Button, Input, Modal, Select } from "@/components/ui";
import { creerLienPartage } from "./partage";

/** Lien de lecture temporaire vers le texte masqué d'un document (réservé au bureau). */
export function Partager({ assoId, documentId, titre }: { assoId: string; documentId: string; titre: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [duree, setDuree] = useState("24h");
  const [lien, setLien] = useState<{ url: string; expire: string } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  const [enCours, setEnCours] = useState(false);

  function fermer() {
    setOuvert(false);
    setLien(null);
    setErreur(null);
    setCopie(false);
  }

  async function generer() {
    setEnCours(true);
    setErreur(null);
    setCopie(false);
    const r = await creerLienPartage(assoId, documentId, duree).catch(() => ({ erreur: "Connexion interrompue, réessaie." }));
    setEnCours(false);
    if ("chemin" in r && r.chemin && r.expire) setLien({ url: `${window.location.origin}${r.chemin}`, expire: r.expire });
    else setErreur(("erreur" in r && r.erreur) || "Le lien n'a pas pu être créé.");
  }

  async function copier() {
    if (!lien) return;
    try {
      await navigator.clipboard.writeText(lien.url);
      setCopie(true);
    } catch {
      setErreur("Copie impossible : sélectionne le lien à la main.");
    }
  }

  return (
    <>
      <Button type="button" variant="secondaire" className="w-full" onClick={() => setOuvert(true)}>
        Partager
      </Button>
      <Modal ouvert={ouvert} onFermer={fermer} titre="Partager temporairement">
        <div className="flex flex-col gap-4">
          <p className="font-semibold break-all">{titre}</p>
          <p className="text-sm">
            Toute personne ayant le lien peut lire le texte masqué de ce document, sans compte, jusqu&apos;à son expiration.
          </p>
          {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
          <Select id={`duree-${documentId}`} label="Durée du lien" value={duree} onChange={(e) => setDuree(e.target.value)}>
            <option value="24h">24 heures</option>
            <option value="7j">7 jours</option>
          </Select>
          <Button type="button" variant="doux" disabled={enCours} onClick={generer}>
            {enCours ? "Création…" : lien ? "Créer un nouveau lien" : "Créer le lien"}
          </Button>
          {lien && (
            <div className="flex flex-col gap-2">
              <Input id={`lien-${documentId}`} label="Lien à transmettre" readOnly value={lien.url} onFocus={(e) => e.currentTarget.select()} />
              <p className="text-sm">Expire le {new Date(lien.expire).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}.</p>
              <Button type="button" variant="secondaire" onClick={copier}>
                {copie ? "Copié !" : "Copier le lien"}
              </Button>
            </div>
          )}
          <Button type="button" variant="secondaire" onClick={fermer}>
            Fermer
          </Button>
        </div>
      </Modal>
    </>
  );
}
