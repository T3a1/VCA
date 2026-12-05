import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card } from "@/components/ui";
import { getContexte } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";

const quand = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Paris",
});

type Nom = { nom: string } | null;

export default async function Dashboard({ params }: { params: Promise<{ espace: string }> }) {
  const { espace: slug } = await params;
  const { espaces, assos, membres } = await getContexte();
  const espace = espaces.find((e) => e.slug === slug);
  if (!espace || !membres.some((m) => m.role === "admin_espace" && m.espace_id === espace.id)) notFound();

  const annuaire = assos.filter((a) => a.espace_id === espace.id);
  const nomAsso = new Map(annuaire.map((a) => [a.id, a.nom]));
  const supabase = await createClient();
  const [tous, passations, evenements] = await Promise.all([
    supabase.from("membres").select("user_id, asso_id").eq("espace_id", espace.id),
    supabase
      .from("passations")
      .select("id, asso_id, poste, sortant:profiles!sortant_id(nom), entrant:profiles!entrant_id(nom)")
      .eq("statut", "en_cours")
      .in("asso_id", annuaire.map((a) => a.id)),
    supabase
      .from("evenements")
      .select("id, asso_id, titre, lieu, debut")
      .eq("espace_id", espace.id)
      .gte("fin", new Date().toISOString())
      .order("debut")
      .limit(8),
  ]);
  const erreur = tous.error ?? passations.error ?? evenements.error;
  if (erreur) throw new Error(`dashboard: ${erreur.message}`);

  const chiffres = [
    ["Assos", annuaire.length],
    ["Membres", new Set(tous.data!.map((m) => m.user_id)).size],
    ["Passations en cours", passations.data!.length],
  ] as const;

  return (
    <>
      <Link href={`/espaces/${espace.slug}`} className="text-sm underline">
        ← {espace.nom}
      </Link>
      <h1 className="mt-2 text-4xl">
        <span className="surligne">Tableau de bord</span>
      </h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {chiffres.map(([label, valeur]) => (
          <Card key={label} ombre>
            <p className="font-titre text-4xl font-bold text-terracotta">{valeur}</p>
            <p className="font-semibold">{label}</p>
          </Card>
        ))}
      </div>

      <h2 className="mt-8 text-2xl">Assos</h2>
      <Card className="mt-4">
        <ul className="flex flex-col gap-2">
          {annuaire.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-2">
              <Link href={`/espaces/${espace.slug}/${a.slug}`} className="font-semibold underline">
                {a.nom}
              </Link>
              <Badge>{a.type}</Badge>
              <span className="text-sm">{tous.data!.filter((m) => m.asso_id === a.id).length} membre(s)</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-2xl">Passations en cours</h2>
          <Card className="mt-4">
            {passations.data!.length === 0 && <p>Aucune passation en cours.</p>}
            <ul className="flex flex-col gap-3">
              {passations.data!.map((p) => (
                <li key={p.id}>
                  <p className="font-semibold">
                    {nomAsso.get(p.asso_id)} <Badge ton="moutarde">{p.poste.replaceAll("_", " ")}</Badge>
                  </p>
                  <p className="text-sm">
                    {(p.sortant as unknown as Nom)?.nom ?? "?"} → {(p.entrant as unknown as Nom)?.nom ?? "à désigner"}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </section>
        <section>
          <h2 className="text-2xl">Événements à venir</h2>
          <Card className="mt-4">
            {evenements.data!.length === 0 && <p>Aucun événement à venir.</p>}
            <ul className="flex flex-col gap-3">
              {evenements.data!.map((e) => (
                <li key={e.id}>
                  <p className="font-semibold">{e.titre}</p>
                  <p className="text-sm">
                    {quand.format(new Date(e.debut))} · {nomAsso.get(e.asso_id)}
                    {e.lieu && ` · ${e.lieu}`}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </div>
    </>
  );
}
