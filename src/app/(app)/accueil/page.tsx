import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { euros } from "@/app/(app)/tresorerie/montants";
import { Badge, Card, EtatVide, Icone, type NomIcone, Progression, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { COOKIE_MASQUE, COOKIE_VUES, lireVues, premiersPas } from "@/lib/accueil/premiers-pas";
import { getContexte } from "@/lib/espaces";
import { lienActif } from "@/lib/modules";
import { modulesInstalles } from "@/lib/modules/installes";
import { createClient } from "@/lib/supabase/server";
import { COOKIE_TUILES, lireTuiles, TUILES } from "@/lib/accueil/tuiles";
import { personnaliserAccueil } from "./actions";
import { chargerTableau } from "./donnees";
import { PremiersPas } from "./PremiersPas";

/** Signaux « premiers pas » ; une table absente ou une erreur compte comme « pas fait ». */
async function chargerSignaux(userId: string, assoId: string) {
  const supabase = await createClient();
  const [questions, depots, profil, arrivee] = await Promise.all([
    supabase.from("assistant_conversations").select("id", { count: "exact", head: true }).eq("asso_id", assoId).eq("user_id", userId),
    supabase.from("documents").select("id", { count: "exact", head: true }).eq("asso_id", assoId).eq("uploaded_by", userId),
    supabase.from("profiles").select("nom").eq("id", userId).maybeSingle(),
    supabase.from("membres").select("created_at").eq("asso_id", assoId).eq("user_id", userId).maybeSingle(),
  ]);
  return {
    aPoseQuestion: (questions.count ?? 0) > 0,
    aDeposeDocument: (depots.count ?? 0) > 0,
    profilComplet: !!profil.data?.nom?.trim(),
    arrivee: (arrivee.data?.created_at as string | undefined) ?? null,
  };
}

type Lien = { href: string; titre: string; icone: NomIcone };

const ACTIONS: Record<string, Lien[]> = {
  bureau: [
    { href: "/cloud", titre: "Déposer un document", icone: "plus" },
    { href: "/evenements", titre: "Préparer un événement", icone: "calendrier" },
    { href: "/assistant", titre: "Poser une question", icone: "message" },
    { href: "/passation", titre: "Préparer la passation", icone: "fleche" },
  ],
  ancien: [
    { href: "/assistant", titre: "Poser une question", icone: "message" },
    { href: "/passation", titre: "Voir la passation", icone: "fleche" },
    { href: "/cloud", titre: "Retrouver un document", icone: "recherche" },
  ],
  membre: [
    { href: "/assistant", titre: "Poser une question", icone: "message" },
    { href: "/cloud", titre: "Retrouver un document", icone: "recherche" },
    { href: "/calendrier", titre: "Voir le calendrier", icone: "calendrier" },
  ],
};

const ACTIVITES: Record<string, string> = { depot: "Dépôt", suppression: "Suppression", transfert: "Transfert" };

const jour = (date: string) =>
  new Date(date).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });

export default async function Accueil({ searchParams }: { searchParams: Promise<{ perso?: string }> }) {
  const { perso } = await searchParams;
  const { active, membres } = await getContexte();
  if (membres.length === 0) redirect("/espaces/nouveau");
  const membre = await requireMember(active?.id);
  const jar = await cookies();
  const vues = lireVues(jar.get(COOKIE_VUES)?.value);
  const afficherPas = active && jar.get(COOKIE_MASQUE)?.value !== "1";
  // Tableau et signaux sont indépendants : un seul aller-retour au lieu de deux.
  const [tableau, signaux, installes] = await Promise.all([
    active ? chargerTableau(membre, active.id) : null,
    afficherPas ? chargerSignaux(membre.userId, active.id) : null,
    active ? modulesInstalles(active.id).catch(() => null) : null,
  ]);
  const actions = (ACTIONS[membre.role] ?? ACTIONS.membre).filter((a) => lienActif(a.href, membre.role, installes));
  // Réunion en cours (de 15 min avant à 3 h après le début) : accès direct à la visio.
  const maintenant = Date.now();
  const { data: enCours } = active
    ? await (await createClient())
        .from("reunions")
        .select("id, titre")
        .eq("asso_id", active.id)
        .gte("debut", new Date(maintenant - 3 * 3600_000).toISOString())
        .lte("debut", new Date(maintenant + 15 * 60_000).toISOString())
        .order("debut", { ascending: false })
        .limit(1)
    : { data: null };
  const reunionEnCours = enCours?.[0] ?? null;
  const pas = signaux ? premiersPas({ vues, ...signaux }, false) : null;

  if (!tableau) {
    return (
      <>
        <Titre icone="accueil">Accueil</Titre>
        <EtatVide
          action={
            <Link href="/espaces" className="font-semibold underline">
              Choisir une asso
            </Link>
          }
        >
          Aucune asso active pour le moment.
        </EtatVide>
      </>
    );
  }

  // Obligations urgentes et événements à venir, dans l'ordre des dates : le plus pressé en haut.
  const aVenir = [
    ...tableau.urgentes.map((o) => ({
      cle: `o-${o.titre}`,
      date: o.date,
      titre: o.titre,
      href: "/calendrier/obligations",
      genre: "Obligation",
      retard: o.reste < 0,
      lieu: null as string | null,
    })),
    ...tableau.evenements.map((e) => ({
      cle: `e-${e.id}`,
      date: e.debut,
      titre: e.titre,
      href: `/evenements/${e.id}`,
      genre: "Événement",
      retard: false,
      lieu: e.lieu as string | null,
    })),
  ]
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .slice(0, 6);

  const chiffres: { libelle: string; valeur: number; detail: string; href: string; icone: NomIcone; alerte: boolean }[] = [
    { libelle: "Obligations", valeur: tableau.urgentes.length, detail: "à traiter sous 60 jours", href: "/calendrier/obligations", icone: "alerte", alerte: tableau.urgentes.length > 0 },
  ];
  if (tableau.orphelins !== null) {
    chiffres.push({ libelle: "Accès", valeur: tableau.orphelins, detail: "sans repreneur", href: "/cloud/acces", icone: "cle", alerte: tableau.orphelins > 0 });
  }
  chiffres.push(
    { libelle: "Événements", valeur: tableau.aVenir, detail: "à venir", href: "/evenements", icone: "calendrier", alerte: false },
    { libelle: "Documents", valeur: tableau.documents, detail: "dans la mémoire", href: "/cloud", icone: "document", alerte: false },
  );

  const etatTuiles = lireTuiles(jar.get(COOKIE_TUILES)?.value);
  const titres = Object.fromEntries(TUILES.map((t) => [t.id, t.titre])) as Record<string, string>;
  const tuiles = {
    avenir: (
    <Card ombre className="flex flex-col gap-3">
      <h2 className="text-2xl">À venir</h2>
      {aVenir.length === 0 && <p>Rien d’urgent pour le moment.</p>}
      <ul className="flex flex-col">
        {aVenir.map((x) => (
          <li key={x.cle} className="flex flex-wrap items-center gap-2 border-b border-sable py-2 last:border-b-0">
            <Badge ton={x.retard ? "terracotta" : x.genre === "Obligation" ? "moutarde" : "sable"}>
              {x.retard ? "En retard" : jour(x.date)}
            </Badge>
            <Link href={x.href} className="min-w-0 flex-1 font-semibold break-words hover:underline">
              {x.titre}
            </Link>
            <span className="text-sm">{x.lieu ? `${x.genre}, ${x.lieu}` : x.genre}</span>
          </li>
        ))}
      </ul>
    </Card>
    ),
    activite: (
    <Card className="flex flex-col gap-3">
      <h2 className="text-2xl">Activité récente</h2>
      {tableau.activite.length === 0 && <p>Aucune activité : commence par déposer un document.</p>}
      <ul className="flex flex-col">
        {tableau.activite.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 border-b border-sable py-2 last:border-b-0">
            <Badge ton={a.type === "suppression" ? "terracotta" : "sauge"}>{ACTIVITES[a.type] ?? a.type}</Badge>
            <span className="min-w-0 flex-1 break-words">{a.objet}</span>
            <span className="text-sm">{jour(a.date)}</span>
          </li>
        ))}
      </ul>
      {membre.role === "bureau" && (
        <Link href="/journal" className="font-semibold underline">
          Tout le journal
        </Link>
      )}
    </Card>
    ),
    chiffres: (
    <Card className="flex h-fit flex-col gap-3">
      <h2 className="text-2xl">En chiffres</h2>
      <ul className="flex flex-col">
        {chiffres.map((c) => (
          <li key={c.libelle} className="border-b border-sable last:border-b-0">
            <Link href={c.href} className="flex min-h-11 items-center gap-3 py-2 hover:bg-sable">
              <Icone nom={c.icone} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{c.libelle}</span>
                <span className="block text-sm">{c.detail}</span>
              </span>
              <strong className={`font-titre text-3xl ${c.alerte ? "text-terracotta" : ""}`}>{c.valeur}</strong>
            </Link>
          </li>
        ))}
      </ul>
      {tableau.tresorerie && (
        <div className="flex flex-col gap-2 border-t border-trait pt-3">
          <h3 className="text-xl">Budget</h3>
          <Progression valeur={tableau.tresorerie.depense} max={tableau.tresorerie.prevu} label="Part du budget dépensée" />
          <p className="text-sm">
            {euros(tableau.tresorerie.depense)} dépensés sur {euros(tableau.tresorerie.prevu)}, solde{" "}
            <strong className={tableau.tresorerie.solde < 0 ? "text-terracotta" : ""}>{euros(tableau.tresorerie.solde)}</strong>
          </p>
          <Link href="/tresorerie" className="font-semibold underline">
            Voir la trésorerie
          </Link>
        </div>
      )}
    </Card>
    ),
  };
  const visibles = etatTuiles.ordre.filter((id) => !etatTuiles.masquees.includes(id));

  return (
    <>
      <Titre icone="accueil" sousTitre="Où en est l’association aujourd’hui.">
        {active?.nom}
      </Titre>

      {reunionEnCours && (
        <Card ombre className="mb-6 flex flex-wrap items-center gap-3">
          <Badge ton="moutarde">Réunion en cours</Badge>
          <span className="min-w-0 flex-1 font-semibold break-words">{reunionEnCours.titre}</span>
          <Link
            href={`/reunions/${reunionEnCours.id}`}
            className="inline-flex min-h-10 items-center rounded-bouton border border-brun bg-terracotta px-4 py-2 font-semibold text-papier shadow-carte hover:brightness-110"
          >
            Rejoindre la visio
          </Link>
        </Card>
      )}

      {pas && <PremiersPas etapes={pas.etapes} faites={pas.faites} vues={vues} />}

      <ul className="mb-6 flex flex-wrap gap-3">
        {actions.map((a, i) => (
          <li key={a.href}>
            <Link
              href={a.href}
              className={`inline-flex min-h-11 items-center gap-2 rounded-bouton border border-trait px-4 py-2 font-semibold ${
                i === 0 ? "bg-terracotta text-papier shadow-carte hover:brightness-110" : "bg-papier hover:bg-sable"
              }`}
            >
              <Icone nom={a.icone} />
              {a.titre}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mb-4 flex justify-end">
        <Link href={perso ? "/accueil" : "/accueil?perso=1"} className="text-sm font-semibold underline">
          {perso ? "Terminer" : "Personnaliser l’accueil"}
        </Link>
      </div>
      {perso && (
        <Card className="mb-6 flex max-w-xl flex-col gap-3">
          <h2 className="text-2xl">Mon accueil</h2>
          <form action={personnaliserAccueil} className="flex flex-col gap-2">
            <ul className="flex flex-col gap-2">
              {etatTuiles.ordre.map((id, i) => {
                const masquee = etatTuiles.masquees.includes(id);
                return (
                  <li key={id} className="flex items-center gap-2 rounded-bouton border border-trait px-3 py-2">
                    <span className={`flex-1 font-semibold ${masquee ? "line-through opacity-60" : ""}`}>{titres[id]}</span>
                    <button name="geste" value={`haut:${id}`} disabled={i === 0} aria-label={`Monter ${titres[id]}`} className="rounded-bouton border border-trait px-2 py-1 disabled:opacity-40">↑</button>
                    <button name="geste" value={`bas:${id}`} disabled={i === etatTuiles.ordre.length - 1} aria-label={`Descendre ${titres[id]}`} className="rounded-bouton border border-trait px-2 py-1 disabled:opacity-40">↓</button>
                    <button name="geste" value={`masquer:${id}`} className="rounded-bouton border border-trait px-2 py-1 text-sm font-semibold">{masquee ? "Afficher" : "Masquer"}</button>
                  </li>
                );
              })}
            </ul>
            <button name="geste" value="reinitialiser" className="self-start text-sm font-semibold underline">Réinitialiser</button>
          </form>
        </Card>
      )}

      {/* « En chiffres » occupe la colonne de droite sur toute la hauteur : plus de vide au-dessus, quel que soit l'ordre choisi. */}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        {visibles.map((id) => {
          const chiffres = id === "chiffres";
          const autres = Math.max(1, visibles.length - (visibles.includes("chiffres") ? 1 : 0));
          return (
            <div
              key={id}
              className={`min-w-0 ${chiffres ? "lg:col-start-3 lg:row-start-1" : "lg:col-span-2 lg:col-start-1"}`}
              style={chiffres ? { gridRowEnd: `span ${autres}` } : undefined}
            >
              {tuiles[id]}
            </div>
          );
        })}
      </div>
    </>
  );
}
