import Link from "next/link";
import { Alerte, Badge, Button, Card, EtatVide, Input, Onglets, Select, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { ongletsCloud } from "../onglets";
import { POSTES } from "../postes";
import { ajouterAcces, transfererAcces } from "./actions";

const ERREURS: Record<string, string> = {
  droits: "Tu n'as pas les droits pour cette action.",
  secret: "Ne saisis jamais de mot de passe ni de clé : indique seulement qui détient l'accès.",
  enregistrement: "L'enregistrement a échoué.",
};

export default async function AccesPage({
  searchParams,
}: {
  searchParams: Promise<{ asso?: string; erreur?: string }>;
}) {
  const params = await searchParams;
  const membre = await requireMember(params.asso ?? (await getAssoActive())?.id);
  const { assoId, role } = membre;

  if (!assoId || (role !== "bureau" && role !== "ancien")) {
    return (
      <>
        <Titre icone="cle">Accès à transmettre</Titre>
        <EtatVide>Cette liste est réservée au bureau et aux anciens de l'association.</EtatVide>
      </>
    );
  }

  const supabase = await createClient();
  const [acces, membres] = await Promise.all([
    supabase
      .from("acces")
      .select("id, service, description, url, poste, detenteur_id, transfere_a, transfere_le")
      .eq("asso_id", assoId)
      .order("service"),
    supabase.from("membres").select("user_id, role, poste, profiles(nom)").eq("asso_id", assoId),
  ]);
  const erreur = acces.error ?? membres.error;
  if (erreur) throw new Error(`accès: ${erreur.message}`);

  const equipe = membres.data!.map((m) => ({
    id: m.user_id as string,
    role: m.role as string,
    poste: m.poste as string | null,
    // Relation plusieurs-vers-un : un seul profil, quel que soit le typage de la bibliothèque.
    nom: [m.profiles].flat()[0]?.nom ?? "Sans nom",
  }));
  const nom = (id: string | null) => equipe.find((m) => m.id === id)?.nom ?? "personne";
  const bureauActuel = equipe.filter((m) => m.role === "bureau");
  const bureau = role === "bureau";
  const nomPoste = (poste: string) => POSTES.find((p) => p.poste === poste)?.nom ?? poste;

  // Sans repreneur : personne, ou un détenteur qui n'est plus au bureau.
  const orphelin = (a: { detenteur_id: string | null; transfere_a: string | null }) =>
    !bureauActuel.some((m) => m.id === (a.transfere_a ?? a.detenteur_id));
  const orphelins = acces.data!.filter(orphelin);

  const onglets = ongletsCloud(assoId, role);

  return (
    <>
      <Titre icone="cle" sousTitre="Qui détient quoi. Les mots de passe restent dans le coffre de l'asso, jamais ici.">
        Accès à transmettre
      </Titre>
      <Onglets onglets={onglets} actif={onglets[1].href} label="Sections du cloud" />
      {params.erreur && ERREURS[params.erreur] && <Alerte ton="erreur">{ERREURS[params.erreur]}</Alerte>}

      {orphelins.length > 0 && (
        <Alerte ton="info" className="mt-4">
          <p>{orphelins.length} accès sans repreneur au bureau actuel</p>
          <p className="font-normal">{orphelins.map((a) => a.service).join(", ")}</p>
        </Alerte>
      )}
      <p className="mt-4">
        <Link href={`/cloud/acces/attestation?asso=${assoId}`} className="font-semibold underline">
          Attestation de transfert
        </Link>
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {acces.data!.length === 0 && (
          <EtatVide>{bureau ? "Aucun accès recensé : ajoute le premier ci-dessous." : "Aucun accès recensé."}</EtatVide>
        )}
        {acces.data!.map((a) => {
          const actuel = a.transfere_a ?? a.detenteur_id;
          const successeur = bureauActuel.find((m) => m.poste === a.poste && m.id !== actuel);
          const choix = bureauActuel.filter((m) => m.id !== actuel);
          return (
            <Card key={a.id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 font-semibold">
                  {a.service}
                  {a.poste && <Badge>{nomPoste(a.poste)}</Badge>}
                  {orphelin(a) && <span className="text-sm text-terracotta">Sans repreneur</span>}
                </p>
                {a.description && <p>{a.description}</p>}
                {a.url && <p className="text-sm break-all">{a.url}</p>}
                <p className="text-sm">
                  Détenu par <strong>{nom(actuel)}</strong>
                  {a.transfere_le &&
                    ` · transmis par ${nom(a.detenteur_id)} le ${new Date(a.transfere_le).toLocaleDateString("fr-FR")}`}
                </p>
              </div>
              {bureau && choix.length > 0 && (
                <form action={transfererAcces} className="flex max-w-full flex-wrap items-center gap-2">
                  <input type="hidden" name="asso" value={assoId} />
                  <input type="hidden" name="acces" value={a.id} />
                  <Select
                    name="nouveau"
                    aria-label={`Nouveau détenteur de ${a.service}`}
                    defaultValue={successeur?.id ?? ""}
                    required
                    className="min-w-0 max-w-full"
                  >
                    <option value="" disabled>
                      Nouveau détenteur
                    </option>
                    {choix.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nom}
                        {m.poste ? ` (${nomPoste(m.poste)})` : ""}
                      </option>
                    ))}
                  </Select>
                  <Button variant="doux">Transférer</Button>
                </form>
              )}
            </Card>
          );
        })}
      </div>

      {bureau && (
        <Card ombre className="mt-8 max-w-xl">
          <h2 className="mb-3 text-2xl">Ajouter un accès</h2>
          <form action={ajouterAcces} className="flex flex-col gap-3">
            <input type="hidden" name="asso" value={assoId} />
            <Input id="service" name="service" label="Service" placeholder="Banque, Instagram…" required />
            <Input id="description" name="description" label="Description" />
            <Input id="url" name="url" type="url" label="Adresse du service" />
            <Select id="poste" name="poste" label="Poste">
              <option value="">Aucun</option>
              {POSTES.filter((p) => p.poste).map((p) => (
                <option key={p.poste} value={p.poste!}>
                  {p.nom}
                </option>
              ))}
            </Select>
            <Select id="detenteur" name="detenteur" label="Détenteur">
              <option value="">Personne</option>
              {equipe.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nom}
                </option>
              ))}
            </Select>
            <Button>Ajouter</Button>
          </form>
        </Card>
      )}
    </>
  );
}
