import { notFound } from "next/navigation";
import { Card, Titre } from "@/components/ui";
import { contexte } from "../actions";
import { Importeur } from "../Importeur";

const TYPES = {
  adhesions: { titre: "Importer des adhésions", colonnes: "Nom ; Email ; Cotisation ; Payée", retour: "/adhesions" },
  materiel: { titre: "Importer du matériel", colonnes: "Matériel ; Quantité", retour: "/materiel" },
} as const;

export default async function PageImport({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (type !== "adhesions" && type !== "materiel") notFound();
  const { asso, ecrit } = await contexte();
  if (!ecrit) return <Card>L’import est réservé au bureau de l’association.</Card>;
  const t = TYPES[type];
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Titre sousTitre={asso.nom}>{t.titre}</Titre>
      <p>
        Colonnes attendues : {t.colonnes} (séparateur « ; » ou « , », 500 lignes et 1 Mo maximum). Tu vérifies d’abord un aperçu, rien n’est enregistré avant ta confirmation.
      </p>
      <Importeur type={type} retour={t.retour} />
    </div>
  );
}
