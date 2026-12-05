import { AppLayout, Badge, Button, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { LIENS } from "../../wiki/liens";
import { cloturerPassation } from "./actions";

const ERREURS: Record<string, string> = {
  droits: "Seul le bureau (ou l'admin de l'espace) peut clôturer une passation.",
  champs: "Choisissez deux personnes différentes et cochez la confirmation.",
  membres: "Le sortant doit être au bureau et l'entrant membre de l'association.",
  enregistrement: "La clôture a échoué en cours de route : vérifiez les rôles puis relancez.",
};

const SELECT = "rounded-bouton border border-brun bg-papier px-3 py-2";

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
    <AppLayout liens={LIENS}>
      <div className="flex max-w-2xl flex-col gap-6">
        <h1 className="text-4xl">
          Clôturer la <span className="surligne">passation</span>
        </h1>
        {params.erreur && <p className="font-semibold text-terracotta">{ERREURS[params.erreur]}</p>}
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
              <label className="flex flex-col gap-1 text-sm font-semibold">
                Sortant (bureau)
                <select name="sortant" required className={SELECT}>
                  {equipe.filter((m) => m.role === "bureau").map((m) => (
                    <option key={m.id} value={m.id}>{libelle(m)}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold">
                Entrant
                <select name="entrant" required defaultValue="" className={SELECT}>
                  <option value="" disabled>Choisir…</option>
                  {equipe.map((m) => (
                    <option key={m.id} value={m.id}>{libelle(m)}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-start gap-2">
                <input type="checkbox" name="confirme" required className="mt-1" />
                Je confirme : les rôles basculent et les accès du sortant passent à l&apos;entrant.
              </label>
              <Button type="submit" className="self-start">Clôturer la passation</Button>
            </form>
          </Card>
        ) : (
          params.ok === undefined && <p>{ERREURS.droits}</p>
        )}
      </div>
    </AppLayout>
  );
}
