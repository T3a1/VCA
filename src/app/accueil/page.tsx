import Link from "next/link";
import { redirect } from "next/navigation";
import { Cadre } from "@/app/accueil/Cadre";
import { euros } from "@/app/tresorerie/montants";
import { Badge, Card, Icone, type NomIcone, Progression, Titre, Tuile } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getContexte } from "@/lib/espaces";
import { chargerTableau } from "./donnees";

type Lien = { href: string; titre: string; icone: NomIcone };

const MODULES: Lien[] = [
  { href: "/cloud", titre: "Cloud", icone: "dossier" },
  { href: "/assistant", titre: "Assistant", icone: "message" },
  { href: "/wiki", titre: "Wiki", icone: "livre" },
  { href: "/evenements", titre: "Événements", icone: "calendrier" },
  { href: "/calendrier", titre: "Calendrier", icone: "horloge" },
  { href: "/calendrier/obligations", titre: "Obligations", icone: "coche" },
  { href: "/cloud/acces", titre: "Accès", icone: "cle" },
  { href: "/tresorerie", titre: "Trésorerie", icone: "euro" },
  { href: "/passation", titre: "Passation", icone: "fleche" },
  { href: "/espaces", titre: "Espace", icone: "personnes" },
];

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

export default async function Accueil() {
  const { active, membres } = await getContexte();
  if (membres.length === 0) redirect("/espaces/nouveau");
  const membre = await requireMember(active?.id);
  const tableau = active ? await chargerTableau(membre, active.id) : null;
  const actions = ACTIONS[membre.role] ?? ACTIONS.membre;

  return (
    <Cadre>
      <Titre icone="accueil" sousTitre={tableau && "Où en est l’association aujourd’hui."}>
        {active ? active.nom : "Accueil"}
      </Titre>

      {tableau && (
        <div className="flex flex-col gap-6">
          <ul className="flex flex-wrap gap-3">
            {actions.map((a, i) => (
              <li key={a.href}>
                <Link
                  href={a.href}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-bouton border border-brun px-4 py-2 font-semibold ${
                    i === 0 ? "bg-terracotta text-papier shadow-carte hover:brightness-110" : "bg-papier hover:bg-sable"
                  }`}
                >
                  <Icone nom={a.icone} />
                  {a.titre}
                </Link>
              </li>
            ))}
          </ul>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Tuile libelle="Documents" valeur={tableau.documents} detail="dans la mémoire" icone="document" href="/cloud" />
            <Tuile libelle="Événements" valeur={tableau.aVenir} detail="à venir" icone="calendrier" href="/evenements" />
            <Tuile
              libelle="Obligations"
              valeur={tableau.urgentes.length}
              detail="à traiter sous 60 jours"
              icone="alerte"
              href="/calendrier/obligations"
              alerte={tableau.urgentes.length > 0}
            />
            {tableau.orphelins !== null && (
              <Tuile
                libelle="Accès"
                valeur={tableau.orphelins}
                detail="sans repreneur"
                icone="cle"
                href="/cloud/acces"
                alerte={tableau.orphelins > 0}
              />
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card ombre className="flex flex-col gap-3">
              <h2 className="text-2xl">Prochaines échéances</h2>
              {tableau.urgentes.length === 0 && tableau.evenements.length === 0 && <p>Rien d’urgent pour le moment.</p>}
              <ul className="flex flex-col gap-2">
                {tableau.urgentes.slice(0, 4).map((o) => (
                  <li key={o.titre} className="flex flex-wrap items-center gap-2 border-b border-sable pb-2">
                    <Badge ton={o.reste < 0 ? "terracotta" : "moutarde"}>{o.reste < 0 ? "En retard" : jour(o.date)}</Badge>
                    <Link href="/calendrier/obligations" className="min-w-0 break-words hover:underline">
                      {o.titre}
                    </Link>
                  </li>
                ))}
                {tableau.evenements.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center gap-2 border-b border-sable pb-2">
                    <Badge>{jour(e.debut)}</Badge>
                    <Link href="/evenements" className="min-w-0 break-words font-semibold hover:underline">
                      {e.titre}
                    </Link>
                    {e.lieu && <span className="text-sm">{e.lieu}</span>}
                  </li>
                ))}
              </ul>
            </Card>

            <Card ombre className="flex flex-col gap-3">
              <h2 className="text-2xl">Activité récente</h2>
              {tableau.activite.length === 0 && <p>Aucune activité : commencez par déposer un document.</p>}
              <ul className="flex flex-col gap-2">
                {tableau.activite.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-2 border-b border-sable pb-2">
                    <Badge ton={a.type === "suppression" ? "terracotta" : "sauge"}>{ACTIVITES[a.type]}</Badge>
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
          </div>

          {tableau.tresorerie && (
            <Card ombre className="flex flex-col gap-2">
              <h2 className="text-2xl">Budget</h2>
              <Progression valeur={tableau.tresorerie.depense} max={tableau.tresorerie.prevu} label="Part du budget dépensée" />
              <p>
                {euros(tableau.tresorerie.depense)} dépensés sur {euros(tableau.tresorerie.prevu)} · solde{" "}
                <strong className={tableau.tresorerie.solde < 0 ? "text-terracotta" : ""}>
                  {euros(tableau.tresorerie.solde)}
                </strong>
              </p>
              <Link href="/tresorerie" className="font-semibold underline">
                Voir la trésorerie
              </Link>
            </Card>
          )}
        </div>
      )}

      <h2 className="mt-8 mb-3 text-2xl">Tous les modules</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {MODULES.map((m) => (
          <li key={m.href}>
            <Link
              href={m.href}
              className="flex h-full flex-col items-center gap-2 rounded-carte border border-brun bg-papier p-4 text-center font-semibold hover:bg-sable"
            >
              <Icone nom={m.icone} className="size-7" />
              {m.titre}
            </Link>
          </li>
        ))}
      </ul>
    </Cadre>
  );
}
