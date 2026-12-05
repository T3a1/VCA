import Link from "next/link";
import { Badge, Button, Card, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { changerStatut, creerTache, supprimerTache } from "./actions";
import { contexte, STATUTS } from "./donnees";

const champ = "rounded-bouton border border-brun bg-papier px-3 py-2";

export default async function PageTaches({ searchParams }: { searchParams: Promise<{ vue?: string; erreur?: string }> }) {
  const { membre, assoId, assoNom, gere } = await contexte();
  const params = await searchParams;
  const vue = params.vue === "toutes" ? "toutes" : "mes";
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
  const onglet = (cible: string, libelle: string) => (
    <Link
      href={`/taches?vue=${cible}`}
      aria-current={vue === cible ? "page" : undefined}
      className={`font-semibold ${vue === cible ? "surligne" : "text-terracotta underline"}`}
    >
      {libelle}
    </Link>
  );

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl md:text-4xl">
        Tâches <span className="surligne">{assoNom}</span>
      </h1>
      <nav className="flex gap-4">
        {onglet("mes", "Mes tâches")}
        {onglet("toutes", "Toutes les tâches")}
      </nav>
      {params.erreur && <p role="alert" className="font-semibold text-terracotta">La modification n&apos;a pas été enregistrée.</p>}
      {!assoId && <p>Choisissez une association pour voir ses tâches.</p>}
      {(taches.error || membres.error) && <p className="font-semibold text-terracotta">Les tâches sont momentanément indisponibles.</p>}
      {assoId && !taches.error && liste.length === 0 && <p>{vue === "mes" ? "Aucune tâche ne vous est assignée." : "Aucune tâche pour le moment."}</p>}
      {liste.map((t) => {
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
                  <select key={t.statut} name="statut" defaultValue={t.statut} aria-label={`Statut de ${t.titre}`} className={champ}>
                    {Object.entries(STATUTS).map(([valeur, libelle]) => (
                      <option key={valeur} value={valeur}>
                        {libelle}
                      </option>
                    ))}
                  </select>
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
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Responsable
              <select name="responsable" defaultValue="" className={champ}>
                <option value="">Sans responsable</option>
                {equipe.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nom}
                  </option>
                ))}
              </select>
            </label>
            <Input id="echeance" name="echeance" label="Échéance" type="date" />
            <Button type="submit" className="self-start">Assigner la tâche</Button>
          </form>
        </Card>
      )}
    </div>
  );
}
