import { Alerte, Badge, Button, Card, EtatVide, Input, Onglets, Select, Titre } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { changerStatut, creerTache, supprimerTache } from "./actions";
import { contexte, STATUTS, type Statut } from "./donnees";
import { ONGLETS_TACHES } from "./onglets";
import { Tableau } from "./Tableau";

export default async function PageTaches({ searchParams }: { searchParams: Promise<{ vue?: string; erreur?: string }> }) {
  const { membre, assoId, gere } = await contexte();
  const params = await searchParams;
  const vue = params.vue === "toutes" || params.vue === "tableau" ? params.vue : "mes";
  const supabase = await createClient();

  let requete = supabase
    .from("taches")
    .select("id, titre, responsable_id, echeance, statut")
    .eq("asso_id", assoId ?? "")
    .order("echeance", { nullsFirst: false })
    .order("created_at");
  if (vue === "mes") requete = requete.eq("responsable_id", membre.userId);
  const [taches, membres] = assoId
    ? await Promise.all([requete, supabase.from("membres").select("user_id, profiles(nom)").eq("asso_id", assoId)])
    : [{ data: [], error: null }, { data: [], error: null }];

  const equipe = (membres.data ?? []).map((m) => ({ id: m.user_id as string, nom: [m.profiles].flat()[0]?.nom || "Sans nom" }));
  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  // Les tâches faites passent en bas.
  const liste = [...(taches.data ?? [])].sort((a, b) => Number(a.statut === "fait") - Number(b.statut === "fait"));

  return (
    <>
      <Titre icone="coche" sousTitre="Les actions du bureau et qui s'en occupe.">
        Tâches
      </Titre>
      <Onglets onglets={ONGLETS_TACHES} actif={`/taches?vue=${vue}`} label="Vues des tâches" />
      <div className={`flex flex-col gap-6 ${vue === "tableau" ? "" : "max-w-2xl"}`}>
        {params.erreur && <Alerte ton="erreur">La modification n&apos;a pas été enregistrée.</Alerte>}
        {!assoId && <EtatVide>Choisis une association pour voir ses tâches.</EtatVide>}
        {(taches.error || membres.error) && <Alerte ton="erreur">Les tâches sont momentanément indisponibles.</Alerte>}
        {assoId && !taches.error && liste.length === 0 && (
          <EtatVide>{vue === "mes" ? "Aucune tâche ne t'est assignée." : "Aucune tâche pour le moment."}</EtatVide>
        )}
        {vue === "tableau" && assoId && !taches.error && (
          <Tableau
            initiales={(taches.data ?? []).map((t) => ({
              id: t.id as string,
              titre: t.titre as string,
              statut: t.statut as Statut,
              responsable: equipe.find((m) => m.id === t.responsable_id)?.nom ?? "Sans responsable",
              echeance: t.echeance as string | null,
              retard: t.statut !== "fait" && !!t.echeance && t.echeance < aujourdhui,
              deplacable: gere || t.responsable_id === membre.userId,
            }))}
          />
        )}
        {vue !== "tableau" && liste.map((t) => {
          const retard = t.statut !== "fait" && t.echeance && t.echeance < aujourdhui;
          return (
            <Card key={t.id} className="flex flex-col gap-2">
              <strong className={`break-words ${t.statut === "fait" ? "line-through opacity-60" : ""}`}>{t.titre}</strong>
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span>{equipe.find((m) => m.id === t.responsable_id)?.nom ?? "Sans responsable"}</span>
                {t.echeance && (
                  <Badge ton={retard ? "terracotta" : "sable"}>
                    {retard ? "En retard · " : ""}
                    {t.echeance.split("-").reverse().join("/")}
                  </Badge>
                )}
                <Badge ton={t.statut === "fait" ? "sauge" : "moutarde"}>{STATUTS[t.statut as keyof typeof STATUTS]}</Badge>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {(gere || t.responsable_id === membre.userId) && (
                  <form action={changerStatut.bind(null, vue, t.id)} className="flex flex-wrap items-center gap-2">
                    <div className="min-w-36">
                      <Select key={t.statut} id={`statut-${t.id}`} name="statut" defaultValue={t.statut} aria-label={`Statut de ${t.titre}`}>
                        {Object.entries(STATUTS).map(([valeur, libelle]) => (
                          <option key={valeur} value={valeur}>
                            {libelle}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <Button type="submit" variant="secondaire">Mettre à jour</Button>
                  </form>
                )}
                {gere && (
                  <form action={supprimerTache.bind(null, vue, t.id)}>
                    <Button type="submit" variant="doux">Supprimer</Button>
                  </form>
                )}
              </div>
            </Card>
          );
        })}
        {gere && assoId && (
          <Card ombre>
            <form action={creerTache.bind(null, vue)} className="flex flex-col gap-4">
              <h2 className="text-2xl">Nouvelle tâche</h2>
              <Input id="titre" name="titre" label="Action à faire" required maxLength={200} />
              <Select id="responsable" name="responsable" label="Responsable" defaultValue="">
                <option value="">Sans responsable</option>
                {equipe.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nom}
                  </option>
                ))}
              </Select>
              <Input id="echeance" name="echeance" label="Échéance" type="date" />
              <Button type="submit" className="self-start">Assigner la tâche</Button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
