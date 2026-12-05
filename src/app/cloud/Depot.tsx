"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, Card } from "@/components/ui";
import { SOURCES, verifierFichier } from "@/lib/cloud/fichiers";
import { importerFichier, relireFichier } from "./actions";
import { ERREURS } from "./postes";
import { Relecture } from "./Relecture";

type Ligne = {
  id: string;
  fichier: File;
  etat: "attente" | "envoi" | "revue" | "ok" | "echec";
  message?: string;
  documentId?: string;
  /** Faux si le fichier lui-même est refusé : réessayer ne changerait rien. */
  reprise?: boolean;
  /** Passer par la relecture avant d'enregistrer. */
  relire?: boolean;
  /** Résultat de l'analyse, en attente de validation. */
  revue?: { texte: string; masques: number };
  termes?: string[];
};

/** Dépôt de plusieurs fichiers (sélection ou glisser-déposer), envoyés un par un. */
export function Depot({ assoId, dossierId }: { assoId: string; dossierId: string }) {
  const router = useRouter();
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [survol, setSurvol] = useState(false);
  const [relire, setRelire] = useState(true);
  // Un seul envoi à la fois : les ajouts et reprises s'enchaînent sur cette file.
  const file = useRef(Promise.resolve());

  // Des fichiers survolent la page : la zone de dépôt la couvre en entier.
  useEffect(() => {
    const survoler = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault(); // sans quoi le navigateur ouvrirait le fichier
      setSurvol(true);
    };
    window.addEventListener("dragover", survoler);
    return () => window.removeEventListener("dragover", survoler);
  }, []);

  const maj = (id: string, valeurs: Partial<Ligne>) =>
    setLignes((l) => l.map((ligne) => (ligne.id === id ? { ...ligne, ...valeurs } : ligne)));

  async function envoyer({ id, fichier, relire, termes = [] }: Ligne) {
    maj(id, { etat: "envoi", message: undefined });
    const donnees = new FormData();
    donnees.set("asso", assoId);
    donnees.set("dossier", dossierId);
    donnees.set("fichier", fichier);
    for (const terme of termes) donnees.append("terme", terme);
    try {
      if (relire) {
        const analyse = await relireFichier(donnees);
        if (analyse.ok) maj(id, { etat: "revue", revue: analyse });
        else maj(id, { etat: "echec", message: analyse.erreur, reprise: !analyse.definitif });
        return;
      }
      const resultat = await importerFichier(donnees);
      if (resultat.ok) {
        maj(id, { etat: "ok", documentId: resultat.documentId, message: `${resultat.masques} élément(s) masqué(s)` });
        router.refresh();
      } else {
        maj(id, { etat: "echec", message: resultat.erreur, reprise: !resultat.definitif });
      }
    } catch {
      maj(id, { etat: "echec", message: "Connexion interrompue.", reprise: true });
    }
  }

  const programmer = (ligne: Ligne) => {
    // On mémorise relire et termes sur la ligne : « Réessayer » repart avec.
    maj(ligne.id, { etat: "attente", relire: ligne.relire, termes: ligne.termes });
    file.current = file.current.then(() => envoyer(ligne));
  };

  function ajouter(liste: FileList | null) {
    const nouvelles = Array.from(liste ?? [], (fichier): Ligne => {
      const refus = verifierFichier(fichier.name, fichier.size);
      return {
        id: crypto.randomUUID(),
        fichier,
        etat: refus ? "echec" : "attente",
        message: refus ? ERREURS[refus] : undefined,
        relire,
      };
    });
    setLignes((l) => [...l, ...nouvelles]);
    for (const ligne of nouvelles) if (ligne.etat === "attente") programmer(ligne);
  }

  const traites = lignes.filter((l) => l.etat === "ok" || l.etat === "echec").length;

  return (
    <Card className="flex flex-col gap-3">
      {survol && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setSurvol(false)}
          onDrop={(e) => {
            e.preventDefault();
            setSurvol(false);
            ajouter(e.dataTransfer.files);
          }}
          className="fixed inset-0 z-50 bg-brun/70 p-4"
        >
          <div className="pointer-events-none flex h-full items-center justify-center rounded-carte border-4 border-dashed border-moutarde text-center font-titre text-3xl font-bold uppercase text-papier">
            Déposez vos fichiers ici
          </div>
        </div>
      )}

      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-bouton border-2 border-dashed border-brun p-4 text-center focus-within:outline-2 focus-within:outline-moutarde hover:bg-sable">
        <span className="font-semibold">Glissez des fichiers n’importe où, ou cliquez pour les choisir</span>
        <span className="text-sm">PDF, DOCX, MD, TXT, export Discord JSON · 4 Mo par fichier</span>
        <input
          type="file"
          multiple
          className="sr-only"
          accept={Object.keys(SOURCES).map((e) => `.${e}`).join(",")}
          onChange={(e) => {
            ajouter(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="accent-terracotta" checked={relire} onChange={(e) => setRelire(e.target.checked)} />
        Vérifier le masquage avant d’enregistrer
      </label>

      {lignes.length > 0 && (
        <>
          <div className="flex items-center gap-3 text-sm font-semibold" aria-live="polite">
            <progress className="h-2 flex-1 accent-terracotta" max={lignes.length} value={traites} />
            {traites} / {lignes.length}
          </div>
          <ul className="flex flex-col gap-2 text-sm">
            {lignes.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 font-semibold break-all">{l.fichier.name}</span>
                <span className={`flex flex-wrap items-center gap-2 ${l.etat === "echec" ? "text-terracotta" : ""}`}>
                  {l.etat === "attente" && "En attente"}
                  {l.etat === "envoi" && (l.relire ? "Analyse…" : "Masquage et indexation…")}
                  {l.etat === "revue" && "À vérifier"}
                  {l.etat === "ok" && `Ajouté · ${l.message}`}
                  {l.etat === "echec" && l.message}
                  {l.documentId && (
                    <Link
                      href={`/cloud?asso=${assoId}&dossier=${dossierId}&apercu=${l.documentId}`}
                      scroll={false}
                      className="font-semibold text-brun underline"
                    >
                      Aperçu
                    </Link>
                  )}
                  {l.etat === "echec" && l.reprise && (
                    <Button variant="secondaire" onClick={() => programmer(l)}>
                      Réessayer
                    </Button>
                  )}
                </span>
                {l.etat === "revue" && l.revue && (
                  <Relecture
                    {...l.revue}
                    valider={(termes) => programmer({ ...l, relire: false, termes })}
                    annuler={() => setLignes((liste) => liste.filter((x) => x.id !== l.id))}
                  />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
