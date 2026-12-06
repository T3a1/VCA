import Link from "next/link";
import { Alerte, Badge, Button, Card, EtatVide, Envoyer, Input, Select, Titre } from "@/components/ui";
import { contexte, inactif } from "@/app/(app)/materiel/commun";
import { getContexte } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { publier, retirer } from "./actions";

export default async function PageEntraide({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, ecrit } = await contexte();
  const { assos } = await getContexte();
  const voisines = assos.filter((a) => a.espace_id === asso.espace_id);
  const nomAsso = (id: string) => voisines.find((a) => a.id === id)?.nom ?? "?";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entraides")
    .select("id, asso_id, type, titre, contact")
    .in("asso_id", voisines.map((a) => a.id))
    .order("created_at", { ascending: false });
  if (inactif(error?.code)) return <Card>Module Entraide pas encore activé.</Card>;
  if (error) throw new Error(`entraide: ${error.message}`);

  return (
    <div className="flex flex-col gap-4">
      <Titre
        icone="coeur"
        sousTitre={
          <>
            Compétences proposées et besoins des assos de l’espace. Pour emprunter du matériel, va voir{" "}
            <Link href="/materiel" className="font-semibold underline">
              l’inventaire
            </Link>
            .
          </>
        }
      >
        Entraide entre assos
      </Titre>
      {erreur && <Alerte ton="erreur">Impossible : vérifie les champs et tes droits.</Alerte>}
      {data.length === 0 && <EtatVide>Aucune annonce d’entraide.</EtatVide>}
      {data.map((e) => (
        <Card key={e.id} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge ton={e.type === "offre" ? "sauge" : "moutarde"}>{e.type === "offre" ? "Propose" : "Cherche"}</Badge>
            <h2 className="text-xl">{e.titre}</h2>
            <Badge>{nomAsso(e.asso_id)}</Badge>
          </div>
          <p className="text-sm">Contact : {e.contact}</p>
          {ecrit && e.asso_id === asso.id && (
            <form action={retirer}>
              <input type="hidden" name="id" value={e.id} />
              <Button variant="secondaire" type="submit">Retirer</Button>
            </form>
          )}
        </Card>
      ))}
      {ecrit && (
        <Card>
          <form action={publier} className="flex flex-col gap-3">
            <Select id="type" label="Type" name="type">
              <option value="offre">Nous proposons</option>
              <option value="demande">Nous cherchons</option>
            </Select>
            <Input id="titre" name="titre" label="Compétence ou besoin" required maxLength={200} />
            <Input id="contact" name="contact" label="Contact" required maxLength={200} />
            <Envoyer>Publier</Envoyer>
          </form>
        </Card>
      )}
    </div>
  );
}
