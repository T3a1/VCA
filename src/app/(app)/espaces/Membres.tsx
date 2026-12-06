"use client";

import { useActionState } from "react";
import { POSTES } from "@/app/(app)/passation/postes";
import { Alerte } from "@/components/ui/Alerte";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Confirmer } from "@/components/ui/Confirmer";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { ROLES_ASSO } from "@/lib/espaces/membres";
import { inviter, modifierMembre, type Retour } from "./membres-actions";

export type Membre = { id: string; nom: string; role: string; poste: string | null };

// Listes à largeur de leur contenu, côte à côte avec les boutons.
const liste = "w-auto!";

function Choix({ role = "membre", poste }: { role?: string; poste?: string | null }) {
  return (
    <>
      <Select name="role" aria-label="Rôle" defaultValue={role} className={liste}>
        {Object.entries(ROLES_ASSO).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </Select>
      <Select name="poste" aria-label="Poste" defaultValue={poste ?? ""} className={liste}>
        <option value="">Sans poste</option>
        {Object.entries(POSTES).map(([cle, p]) => (
          <option key={cle} value={cle}>
            {p.label}
          </option>
        ))}
      </Select>
    </>
  );
}

function Message({ etat }: { etat: Retour }) {
  if (etat.erreur) {
    return (
      <Alerte ton="erreur">{etat.erreur}</Alerte>
    );
  }
  if (!etat.message) return null;
  return (
    <Alerte ton="succes">
      {etat.message} {etat.motDePasse && <code className="select-all font-bold">{etat.motDePasse}</code>}
    </Alerte>
  );
}

export function Membres({ assoId, membres, gere }: { assoId: string; membres: Membre[]; gere: boolean }) {
  const [invitation, envoyerInvitation, invitationEnCours] = useActionState(inviter, {});
  const [modification, envoyerModification, modificationEnCours] = useActionState(modifierMembre, {});

  return (
    <>
      <Card className="mt-4 flex flex-col gap-3">
        {membres.length === 0 && <p>Aucun membre pour le moment.</p>}
        <Message etat={modification} />
        <ul className="flex flex-col gap-3">
          {membres.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-2">
              <span className="min-w-40 font-semibold">{m.nom}</span>
              {gere ? (
                // La clé recale les listes sur la valeur enregistrée.
                <form key={`${m.role}-${m.poste}`} action={envoyerModification} className="flex flex-wrap gap-2">
                  <input type="hidden" name="asso_id" value={assoId} />
                  <input type="hidden" name="membre_id" value={m.id} />
                  <Choix role={m.role} poste={m.poste} />
                  <Button variant="secondaire" name="action" value="modifier" disabled={modificationEnCours}>
                    Enregistrer
                  </Button>
                  <Confirmer
                    name="action"
                    value="retirer"
                    disabled={modificationEnCours}
                    titre="Retirer un membre"
                    question={`Retirer ${m.nom} de l'asso ?`}
                    confirmation="Retirer"
                  >
                    Retirer
                  </Confirmer>
                </form>
              ) : (
                <>
                  <Badge ton={m.role === "bureau" ? "terracotta" : "sable"}>{m.role}</Badge>
                  {m.poste && <span className="text-sm">{m.poste.replaceAll("_", " ")}</span>}
                </>
              )}
            </li>
          ))}
        </ul>
      </Card>
      {gere && (
        <Card className="mt-4">
          <h3 className="mb-3 text-xl">Inviter quelqu&apos;un</h3>
          <form action={envoyerInvitation} className="flex flex-col gap-3">
            <input type="hidden" name="asso_id" value={assoId} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input id="email" name="email" type="email" label="Email" required />
              <Input id="nom" name="nom" label="Nom (si pas encore de compte)" maxLength={80} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Choix />
              <Button disabled={invitationEnCours}>{invitationEnCours ? "Invitation…" : "Inviter"}</Button>
            </div>
            <Message etat={invitation} />
          </form>
        </Card>
      )}
    </>
  );
}
