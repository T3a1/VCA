import { EtatVide, Badge, Card, Envoyer, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { contexte } from "./acces";
import { ajouterPartenaire, noterEchange } from "./actions";
import { Conventions, type Convention } from "./Conventions";

type Partenaire = {
  id: string;
  nom: string;
  categorie: string | null;
  contact_nom: string | null;
  email: string | null;
  telephone: string | null;
  partenaire_echanges: { id: string; jour: string; resume: string }[];
};

export default async function PagePartenaires({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { asso, lit, ecrit } = await contexte();
  if (!lit) return <Card>Les partenaires sont réservés au bureau et aux anciens de l’association.</Card>;

  const supabase = await createClient();
  // Absentes (liste vide) tant que leur migration n'est pas appliquée.
  const { data: conventions } = await supabase
    .from("conventions")
    .select("id, partenaire_id, titre, contreparties, echeance, relance_le, honoree")
    .eq("asso_id", asso.id);
  const { data, error } = await supabase
    .from("partenaires")
    .select("id, nom, categorie, contact_nom, email, telephone, partenaire_echanges(id, jour, resume)")
    .eq("asso_id", asso.id)
    .order("nom");
  // Table absente tant que la migration n'est pas appliquée.
  if (error?.code === "PGRST205" || error?.code === "42P01") return <Card>Module Partenaires pas encore activé.</Card>;
  if (error) throw new Error(`partenaires: ${error.message}`);
  const partenaires = data as Partenaire[];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-4xl">
        <span className="surligne">Partenaires</span> — {asso.nom}
      </h1>
      {erreur && <p role="alert" className="font-semibold text-terracotta">Enregistrement impossible : vérifiez les champs et vos droits.</p>}
      {partenaires.length === 0 && <EtatVide>Aucun partenaire pour le moment.</EtatVide>}
      {partenaires.map((p) => (
        <Card key={p.id} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl">{p.nom}</h2>
            {p.categorie && <Badge>{p.categorie}</Badge>}
          </div>
          <p className="text-sm break-words">{[p.contact_nom, p.email, p.telephone].filter(Boolean).join(" · ") || "Aucun contact renseigné"}</p>
          <ul className="text-sm">
            {[...p.partenaire_echanges]
              .sort((a, b) => b.jour.localeCompare(a.jour))
              .map((e) => (
                <li key={e.id}>
                  <strong>{new Date(e.jour).toLocaleDateString("fr-FR", { timeZone: "UTC" })}</strong> : {e.resume}
                </li>
              ))}
          </ul>
          <Conventions
            partenaire={p.id}
            conventions={(conventions ?? []).filter((c) => c.partenaire_id === p.id) as Convention[]}
            ecrit={ecrit && !!conventions}
          />
          {ecrit && (
            <form action={noterEchange} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="partenaire" value={p.id} />
              <Input id={`jour-${p.id}`} label="Date" name="jour" type="date" />
              <Input id={`resume-${p.id}`} label="Échange" name="resume" required maxLength={1000} />
              <Envoyer>Noter</Envoyer>
            </form>
          )}
        </Card>
      ))}
      {ecrit && (
        <Card>
          <form action={ajouterPartenaire} className="grid gap-3 sm:grid-cols-2">
            <h2 className="text-2xl sm:col-span-2">Ajouter un partenaire</h2>
            <Input id="nom" label="Nom" name="nom" required />
            <Input id="categorie" label="Catégorie (traiteur, sponsor…)" name="categorie" />
            <Input id="contact_nom" label="Contact" name="contact_nom" />
            <Input id="email" label="E-mail" name="email" type="email" />
            <Input id="telephone" label="Téléphone" name="telephone" />
            <div className="self-end">
              <Envoyer>Ajouter</Envoyer>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
