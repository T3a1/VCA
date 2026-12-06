import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Onglets, Titre } from "@/components/ui";
import { getContexte } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { ongletsEspace } from "../../onglets";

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
  const [tous, passations, evenements, docs, tousEvts] = await Promise.all([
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
    supabase.from("documents").select("asso_id, created_at").in("asso_id", annuaire.map((a) => a.id)),
    supabase.from("evenements").select("asso_id, debut").eq("espace_id", espace.id),
  ]);
  const erreur = tous.error ?? passations.error ?? evenements.error ?? docs.error ?? tousEvts.error;
  if (erreur) throw new Error(`dashboard: ${erreur.message}`);

  const chiffres = [
    ["Assos", annuaire.length],
    ["Membres", new Set(tous.data!.map((m) => m.user_id)).size],
    ["Passations en cours", passations.data!.length],
  ] as const;

  const il_y_a_30j = Date.now() - 30 * 864e5;
  const stats = annuaire
    .map((a) => {
      const d = docs.data!.filter((x) => x.asso_id === a.id);
      const e = tousEvts.data!.filter((x) => x.asso_id === a.id);
      const recent =
        d.filter((x) => new Date(x.created_at).getTime() > il_y_a_30j).length +
        e.filter((x) => new Date(x.debut).getTime() > il_y_a_30j).length;
      return { a, docs: d.length, evts: e.length, recent };
    })
    .sort((x, y) => y.recent - x.recent || y.docs + y.evts - (x.docs + x.evts));
  const maxActivite = Math.max(1, ...stats.map((s) => s.recent));

  const lignes = stats.map((s) => {
    const nb = tous.data!.filter((m) => m.asso_id === s.a.id).length;
    const risques = [
      nb === 0 ? "aucun membre" : nb === 1 && "un seul membre",
      s.recent === 0 && "aucune activité depuis 30 j",
      passations.data!.some((p) => p.asso_id === s.a.id && !p.entrant) && "passation sans repreneur",
    ].filter((r): r is string => !!r);
    return { ...s, nb, risques };
  });
  const aRisque = lignes.filter((l) => l.risques.length).sort((x, y) => y.risques.length - x.risques.length);

  // Une cellule commençant par = + - @ serait lue comme une formule par le tableur.
  const cellule = (v: string | number) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;
  const csv = [
    ["Asso", "Type", "Membres", "Documents", "Événements", "Activité 30 j", "Risques"],
    ...lignes.map((l) => [l.a.nom, l.a.type, l.nb, l.docs, l.evts, l.recent, l.risques.join(", ")]),
  ]
    .map((l) => l.map(cellule).join(";"))
    .join("\r\n");

  return (
    <>
      <Titre icone="personnes" sousTitre={espace.nom}>
        Tableau de bord
      </Titre>
      <Onglets onglets={ongletsEspace(espace.slug, true)} actif={`/espaces/${espace.slug}/admin`} label="Sections de l'espace" />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {chiffres.map(([label, valeur]) => (
          <Card key={label} ombre>
            <p className="font-titre text-4xl font-bold text-terracotta">{valeur}</p>
            <p className="font-semibold">{label}</p>
          </Card>
        ))}
      </div>

      <a
        href={`data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + csv)}`}
        download={`assos-${espace.slug}.csv`}
        className="mt-4 inline-block font-semibold underline"
      >
        Exporter en CSV
      </a>

      <h2 className="mt-8 text-2xl">Assos à risque</h2>
      <Card className="mt-4">
        {aRisque.length === 0 && <p>Aucune asso à risque.</p>}
        <ul className="flex flex-col gap-2">
          {aRisque.map(({ a, risques }) => (
            <li key={a.id} className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{a.nom}</span>
              {risques.map((r) => (
                <Badge key={r} ton="moutarde">
                  {r}
                </Badge>
              ))}
            </li>
          ))}
        </ul>
      </Card>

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

      <h2 className="mt-8 text-2xl">Activité par asso</h2>
      <Card className="mt-4">
        <ul className="flex flex-col gap-3">
          {stats.map(({ a, docs: nd, evts, recent }) => (
            <li key={a.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">{a.nom}</span>
                <span className="text-sm">
                  {nd} doc(s) · {evts} événement(s) · {recent} sur 30 j
                </span>
              </div>
              <div className="mt-1 h-3 rounded-full border-2 border-trait bg-papier">
                <div className="h-full rounded-full bg-terracotta" style={{ width: `${(recent / maxActivite) * 100}%` }} />
              </div>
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
