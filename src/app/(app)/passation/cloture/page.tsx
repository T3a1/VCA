import { Alerte, Badge, Button, Card, Case, EtatVide, Onglets, Select, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { ONGLETS_PASSATION } from "../onglets";
import { cloturerPassation } from "./actions";

const ERREURS: Record<string, string> = {
  droits: "Seul le bureau (ou l'admin de l'espace) peut clôturer une passation.",
  champs: "Choisis deux personnes différentes et coche la confirmation.",
  membres: "Le sortant doit être au bureau et l'entrant membre de l'association.",
  enregistrement: "La clôture a échoué en cours de route : vérifie les rôles puis relance.",
};

export default async function CloturePage({
  searchParams,
}: {
  searchParams: Promise<{ asso?: string; erreur?: string; ok?: string; sortant?: string; entrant?: string }>;
}) {
  const params = await searchParams;
  const { assoId, role } = await requireMember(params.asso ?? (await getAssoActive())?.id);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("membres")
    .select("user_id, role, poste, profiles(nom)")
    .eq("asso_id", assoId ?? "")
    .order("role");
  if (error) throw new Error(`membres: ${error.message}`);

  const equipe = data.map((m) => ({
    id: m.user_id as string,
    role: m.role as string,
    poste: m.poste as string | null,
    nom: [m.profiles].flat()[0]?.nom || "Sans nom",
  }));
  const libelle = (m: (typeof equipe)[number]) => `${m.nom} (${m.role}${m.poste ? `, ${m.poste}` : ""})`;
  const personne = (id?: string) => equipe.find((m) => m.id === id);
  const sortant = personne(params.sortant);
  const entrant = personne(params.entrant);
  const autorise = role === "bureau" || role === "admin_espace";

  return (
    <>
      <Titre icone="fleche">Clôturer la passation</Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation/cloture" label="Passation" />
      <div className="flex max-w-2xl flex-col gap-6">
        {params.erreur && ERREURS[params.erreur] && <Alerte ton="erreur">{ERREURS[params.erreur]}</Alerte>}
        {params.ok !== undefined && sortant && entrant && (
          <Card ombre className="flex flex-col gap-2">
            <Badge ton="sauge" className="self-start">Passation clôturée</Badge>
            <p>{libelle(entrant)} reprend le poste.</p>
            <p>{libelle(sortant)} garde la lecture en tant qu&apos;ancien.</p>
            <p>Accès transférés : {params.ok}</p>
          </Card>
        )}
        {autorise ? (
          <Card>
            <form action={cloturerPassation} className="flex flex-col gap-4">
              <input type="hidden" name="asso" value={assoId ?? ""} />
              <Select id="sortant" name="sortant" label="Sortant (bureau)" required>
                {equipe.filter((m) => m.role === "bureau").map((m) => (
                  <option key={m.id} value={m.id}>{libelle(m)}</option>
                ))}
              </Select>
              <Select id="entrant" name="entrant" label="Entrant" required defaultValue="">
                <option value="" disabled>Choisir…</option>
                {equipe.map((m) => (
                  <option key={m.id} value={m.id}>{libelle(m)}</option>
                ))}
              </Select>
              <Case name="confirme" required className="items-start">
                Je confirme : les rôles basculent et les accès du sortant passent à l&apos;entrant.
              </Case>
              <Button type="submit" className="self-start">Clôturer la passation</Button>
            </form>
          </Card>
        ) : (
          params.ok === undefined && <EtatVide>{ERREURS.droits}</EtatVide>
        )}
      </div>
    </>
  );
}
