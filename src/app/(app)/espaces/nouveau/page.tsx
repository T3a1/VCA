import { POSTES } from "@/app/(app)/passation/postes";
import { Alerte, Card, Envoyer, Input, Onglets, Select, Titre } from "@/components/ui";
import { getContexte } from "@/lib/espaces";
import { TYPES_ASSO, TYPES_ESPACE } from "@/lib/espaces/demarrage";
import { ongletsEspace } from "../onglets";
import { demarrer } from "./actions";

const ERREURS: Record<string, string> = {
  champs: "Il manque une information : remplis le nom de l'espace et celui de l'asso.",
  droits: "Seul l'admin de l'espace peut y ajouter une asso.",
  enregistrement: "La création a échoué, rien n'a été enregistré. Réessaie dans un instant.",
};

function Choix({ nom, label, options }: { nom: string; label: string; options: [string, string][] }) {
  return (
    <Select id={nom} name={nom} label={label}>
      {options.map(([valeur, texte]) => (
        <option key={valeur} value={valeur}>
          {texte}
        </option>
      ))}
    </Select>
  );
}

export default async function Nouveau({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { espaces, membres, active } = await getContexte();
  const geres = espaces.filter((e) => membres.some((m) => m.role === "admin_espace" && m.espace_id === e.id));

  const courant = espaces.find((e) => e.id === active?.espace_id);

  return (
    <>
      <Titre icone="plus" sousTitre="Trois étapes : l'espace, l'asso, ton poste. Les dossiers de base sont créés pour toi.">
        Démarrer une asso
      </Titre>
      {courant && (
        <Onglets
          onglets={ongletsEspace(courant.slug, geres.some((e) => e.id === courant.id))}
          actif="/espaces/nouveau"
          label="Sections de l'espace"
        />
      )}
      {erreur && ERREURS[erreur] && (
        <Alerte ton="erreur" className="mb-4 max-w-xl">
          {ERREURS[erreur]}
        </Alerte>
      )}
      <form action={demarrer} className="flex max-w-xl flex-col gap-4">
        <Card className="flex flex-col gap-3">
          <h2 className="text-2xl">1. L&apos;espace</h2>
          {geres.length > 0 && (
            <Choix
              nom="espace_id"
              label="Ajouter l'asso à"
              options={[
                ...geres.map((e): [string, string] => [e.id, e.nom]),
                ["", "Un nouvel espace (à remplir ci-dessous)"],
              ]}
            />
          )}
          <Input
            id="espace_nom"
            name="espace_nom"
            label="Nom du nouvel espace"
            maxLength={80}
            required={geres.length === 0}
            placeholder="Campus de Lille"
          />
          <Choix nom="espace_type" label="Type d'espace" options={Object.entries(TYPES_ESPACE)} />
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="text-2xl">2. L&apos;asso</h2>
          <Input id="asso_nom" name="asso_nom" label="Nom de l'asso" maxLength={80} required />
          <Choix nom="asso_type" label="Type d'asso" options={Object.entries(TYPES_ASSO)} />
          <p className="text-sm">Les modules adaptés à ce type sont installés pour toi ; tu pourras en ajouter ou en retirer dans le store.</p>
          <Input id="asso_description" name="asso_description" label="Description (facultative)" maxLength={300} />
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="text-2xl">3. Ton poste</h2>
          <Choix nom="poste" label="Poste au bureau" options={Object.entries(POSTES).map(([cle, p]) => [cle, p.label])} />
        </Card>
        <div>
          <Envoyer enCours="Création…">Créer</Envoyer>
        </div>
      </form>
    </>
  );
}
