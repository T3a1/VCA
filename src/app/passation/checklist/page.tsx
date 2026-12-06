import Link from "next/link";
import { Alerte, EtatVide, Envoyer, Onglets, Select, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { MODELES_CHECKLIST } from "@/lib/passation/modeles-checklist";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { ONGLETS_PASSATION } from "../onglets";
import { creerTachesChecklist } from "./actions";

export const metadata = { title: "Checklist de passation" };

type Membre = { user_id: string; poste: string | null; profiles: { nom: string } | { nom: string }[] | null };
const nomDe = (m: Membre) => {
  const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
  return p?.nom?.trim() || "Membre sans nom";
};

export default async function ChecklistPassation({ searchParams }: { searchParams: Promise<{ poste?: string; erreur?: string; crees?: string; doublons?: string }> }) {
  const { poste, erreur, crees, doublons } = await searchParams;
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  const entete = (
    <>
      <Titre icone="fleche" sousTitre="Choisis un poste : on te propose les étapes de passation, à transformer en tâches pour le successeur.">
        Checklist de passation
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/passation/checklist" label="Passation" />
    </>
  );

  if (!m.assoId || (m.role !== "bureau" && m.role !== "admin_espace")) {
    return (
      <>
        {entete}
        <EtatVide>Cette page est réservée au bureau : demande à un membre du bureau de préparer la passation.</EtatVide>
      </>
    );
  }

  const modele = poste && Object.hasOwn(MODELES_CHECKLIST, poste) ? MODELES_CHECKLIST[poste] : null;
  const pill = (actif: boolean) => `shrink-0 rounded-bouton border px-3 py-1.5 font-semibold ${actif ? "border-trait bg-moutarde" : "border-trait/40 hover:bg-sable"}`;
  const choix = (
    <nav aria-label="Choisir le poste" className="flex gap-2 overflow-x-auto pb-1">
      {Object.entries(MODELES_CHECKLIST).map(([cle, mo]) => (
        <Link key={cle} href={`/passation/checklist?poste=${cle}`} aria-current={cle === poste ? "true" : undefined} className={pill(cle === poste)}>
          {mo.label}
        </Link>
      ))}
    </nav>
  );

  let membres: Membre[] = [];
  if (modele) {
    const supabase = await createClient();
    const r = (await supabase.from("membres").select("user_id, poste, profiles(nom)").eq("asso_id", m.assoId).limit(200)) as unknown as { data: Membre[] | null; error: { code?: string; message?: string } | null };
    if (r.error && !schemaAbsent(r.error)) throw new Error(`checklist: ${r.error.message}`);
    membres = r.data ?? [];
  }

  return (
    <>
      {entete}
      {choix}
      {erreur && <Alerte ton="erreur">Impossible de créer les tâches. Réessaie dans un instant.</Alerte>}
      {crees !== undefined && (
        <Alerte ton="succes">
          {Number(crees)} tâche(s) créée(s){Number(doublons) > 0 ? `, ${Number(doublons)} déjà ouverte(s) ignorée(s)` : ""}. <Link href="/taches?vue=toutes" className="underline">Voir les tâches</Link>
        </Alerte>
      )}
      {!modele ? (
        <EtatVide>Choisis un poste ci-dessus pour voir la checklist de passation proposée.</EtatVide>
      ) : (
        <form action={creerTachesChecklist} className="flex max-w-3xl flex-col gap-4">
          <input type="hidden" name="poste" value={poste} />
          <ol className="flex flex-col gap-1">
            {modele.etapes.map((e) => (
              <li key={e.titre}>
                {e.titre.replace(/^Passation : /, "")} <span className="text-sm text-brun/70">sous {e.jours} jours</span>
              </li>
            ))}
          </ol>
          <Select id="successeur" name="successeur" label="Assigner au successeur (facultatif)" defaultValue="">
            <option value="">Personne pour l&apos;instant</option>
            {membres.map((mb) => (
              <option key={mb.user_id} value={mb.user_id}>
                {nomDe(mb)}{mb.poste ? ` · ${mb.poste}` : ""}
              </option>
            ))}
          </Select>
          <div>
            <Envoyer enCours="Création…">Créer ces tâches</Envoyer>
          </div>
        </form>
      )}
    </>
  );
}
