"use client";

import { useActionState, useState } from "react";
import { Alerte, Badge, Button, Card, Confirmer, Envoyer, Icone, Input } from "@/components/ui";
import type { Extension } from "@/lib/extensions";
import type { Resultat } from "@/lib/extensions/serveur";
import { basculer, enregistrer, retirer } from "./actions";

export type Etat = {
  actif: boolean;
  /** Réglages non confidentiels déjà enregistrés. */
  config: Record<string, string>;
  /** Secrets enregistrés : on ne sait que leur nom, jamais leur valeur. */
  secretsDefinis: string[];
  /** Discord relié par l'ancien réglage des paramètres de l'asso. */
  ancien?: boolean;
};

/** Carte d'une extension : état, réglages et retrait. Les secrets ne reviennent jamais dans le formulaire. */
export function Carte({ extension: ext, etat, gere }: { extension: Extension; etat: Etat | null; gere: boolean }) {
  const [retour, action] = useActionState(enregistrer, null);
  const [ouvert, setOuvert] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  // Pause et retrait : l'erreur éventuelle s'affiche sous les boutons.
  const lancer = (fonction: (d: FormData) => Promise<Resultat>) => async (donnees: FormData) => {
    const r = await fonction(donnees);
    setErreur(r.ok ? null : r.erreur);
  };
  const branche = etat !== null;

  return (
    <Card ombre={branche && etat.actif} className="flex h-full flex-col gap-3 transition-all duration-300 motion-reduce:transition-none">
      <div className="flex items-center gap-3">
        <span
          className={`flex size-12 shrink-0 items-center justify-center rounded-carte border border-trait transition-all duration-300 motion-reduce:transition-none ${branche && etat.actif ? "bg-moutarde" : "bg-sable"}`}
        >
          <Icone nom={ext.icone} className="size-6" />
        </span>
        <h3 className="min-w-0 flex-1 text-xl break-words">{ext.nom}</h3>
        {branche && <Badge ton={etat.actif ? "sauge" : "sable"}>{etat.actif ? "Actif" : "En pause"}</Badge>}
      </div>
      <p>{ext.description}</p>
      <p className="text-sm">
        {ext.publication === "webhook"
          ? "AssoHUB publie directement."
          : "AssoHUB prépare le texte, vous le collez sur le service."}
      </p>

      {gere && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant={branche ? "secondaire" : "primaire"} aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)}>
              {branche ? "Réglages" : "Brancher"}
            </Button>
            {branche && (
              <form action={lancer(basculer)}>
                <input type="hidden" name="extension" value={ext.id} />
                <input type="hidden" name="actif" value={etat.actif ? "0" : "1"} />
                <Envoyer>{etat.actif ? "Mettre en pause" : "Réactiver"}</Envoyer>
              </form>
            )}
          </div>

          {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
          <div className={`grid transition-all duration-300 motion-reduce:transition-none ${ouvert ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`} inert={!ouvert}>
            <div className="min-h-0 overflow-hidden">
              <form action={action} className="flex flex-col gap-3 pt-1">
                <input type="hidden" name="extension" value={ext.id} />
                {ext.champs.map((c) => {
                  const defini = c.secret && etat?.secretsDefinis.includes(c.nom);
                  return (
                    <div key={c.nom} className="flex flex-col gap-1">
                      <Input
                        id={`${ext.id}-${c.nom}`}
                        name={c.nom}
                        label={c.label}
                        type={c.secret ? "password" : c.type === "url" ? "url" : "text"}
                        autoComplete="off"
                        defaultValue={c.secret ? "" : etat?.config[c.nom] ?? ""}
                        placeholder={defini ? "Déjà enregistré : laisser vide pour le garder" : undefined}
                        required={!defini}
                      />
                      {c.aide && <span className="text-sm">{c.aide}</span>}
                    </div>
                  );
                })}
                {retour && !retour.ok && <Alerte ton="erreur">{retour.erreur}</Alerte>}
                {retour?.ok && <Alerte ton="succes">Enregistré.</Alerte>}
                <Envoyer enCours="Enregistrement…">Enregistrer</Envoyer>
              </form>
              {branche && (
                <form action={lancer(retirer)} className="mt-3">
                  <input type="hidden" name="extension" value={ext.id} />
                  <Confirmer
                    question={`Débrancher ${ext.nom} et effacer ses réglages et secrets ?`}
                    titre="Débrancher"
                    confirmation="Débrancher"
                  >
                    Débrancher
                  </Confirmer>
                </form>
              )}
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
