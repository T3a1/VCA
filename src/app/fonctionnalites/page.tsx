import Link from "next/link";
import { Badge, Icone, Mascotte } from "@/components/ui";
import { CATEGORIES, MODULES, type Categorie, type Module } from "@/lib/modules";

export const metadata = {
  title: "Fonctionnalités",
  description: "Tout ce qu'AssoHUB garde et transmet d'un bureau à l'autre : documents, assistant, wiki, passation, événements, trésorerie.",
};

const PROBLEMES = [
  { barre: "border-terracotta", titre: "Les infos partent en juin", texte: "Mots de passe, contacts et habitudes quittent l'asso avec le bureau sortant." },
  { barre: "border-moutarde", titre: "Tout est éparpillé", texte: "Drive, groupes de messagerie, tableurs : personne ne sait où est la bonne version." },
  { barre: "border-sauge", titre: "Les erreurs reviennent", texte: "Salle double-réservée, subvention oubliée : la leçon n'a été notée nulle part." },
] as const;

/** Ton de chaque catégorie : une barre colorée, et une phrase qui dit à quoi elle sert. */
const RUBRIQUES: Record<Categorie, { barre: string; resume: string }> = {
  socle: { barre: "border-trait", resume: "Toujours actif, pour tout le monde." },
  memoire: { barre: "border-terracotta", resume: "Ce qui reste quand le bureau change." },
  organisation: { barre: "border-moutarde", resume: "Faire tourner l'année de l'asso." },
  gestion: { barre: "border-sauge", resume: "Les chiffres et les papiers, en règle." },
  reseau: { barre: "border-sable", resume: "S'entraider entre assos de l'espace." },
};

/** Le parcours d'une asso : une vraie suite d'étapes, chacune appuyée sur des modules. */
const ETAPES = [
  { barre: "border-terracotta", verbe: "Découvrir", texte: "Importe tes documents. Les données sensibles sont masquées, puis chaque fichier est classé par poste.", modules: ["cloud", "wiki"] },
  { barre: "border-moutarde", verbe: "Comprendre", texte: "Pose une question en français : la réponse arrive avec le document d'où elle vient.", modules: ["assistant", "recherche"] },
  { barre: "border-sauge", verbe: "Agir", texte: "Prépare l'événement, suis le budget, répartis les tâches. Les conflits de salle sont signalés avant l'envoi.", modules: ["evenements", "tresorerie", "taches"] },
  { barre: "border-trait", verbe: "Transmettre", texte: "Chaque poste a sa fiche, ses accès et ses contacts. Le nouveau bureau reprend poste par poste.", modules: ["passation", "journal"] },
] as const;

const nomModule = (id: string) => MODULES.find((m) => m.id === id)?.nom ?? id;

const reserve = (m: Module) => (m.roles ? (m.roles.includes("ancien") ? "Bureau et anciens" : "Bureau") : null);

const lien = "font-semibold underline underline-offset-4 hover:text-terracotta focus-visible:rounded-sm focus-visible:outline-terracotta";
const bouton =
  "inline-flex min-h-12 items-center justify-center rounded-bouton px-5 py-3 font-semibold transition motion-reduce:transition-none";

export default function Fonctionnalites() {
  return (
    <>
      <header className="border-b border-trait bg-sable text-brun">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4 md:px-10">
          <Link href="/fonctionnalites" className="font-titre text-2xl font-bold leading-none text-terracotta">
            AssoHUB
          </Link>
          <Link
            href="/connexion"
            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-terracotta focus-visible:outline-terracotta"
          >
            Se connecter
          </Link>
        </div>
      </header>

      <main id="contenu">
        <section aria-labelledby="titre" className="bg-sable text-brun">
          <div className="apparition mx-auto grid max-w-6xl gap-10 px-6 pb-12 pt-6 md:grid-cols-[7fr_3fr] md:items-end md:px-10 md:pb-16 md:pt-12">
            <div className="flex flex-col gap-6">
              <h1 id="titre" className="max-w-3xl text-4xl leading-[1.1] sm:text-5xl md:text-6xl">
                Ne repars plus de <span className="surligne">zéro</span> à chaque nouveau bureau
              </h1>
              <p className="max-w-xl text-lg leading-relaxed">
                AssoHUB garde les documents, les décisions et les contacts de ton asso, puis les transmet à ceux qui reprennent.
                Voici ce qu&apos;il y a dedans.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/connexion" className={`${bouton} bg-terracotta text-papier shadow-carte hover:brightness-110`}>
                  Essayer la démo
                </Link>
                <a href="#modules" className={`${bouton} border border-trait bg-papier hover:bg-sable`}>
                  Voir les modules
                </a>
              </div>
            </div>
            <div aria-hidden="true" className="hidden justify-end md:flex">
              <Mascotte className="w-40 lg:w-52" />
            </div>
          </div>
          <div className="mx-auto max-w-6xl px-6 pb-12 md:px-10 md:pb-16">
            <h2 className="mb-5 text-xl text-terracotta">Ce qui se perd aujourd&apos;hui</h2>
            <ul className="grid gap-5 md:grid-cols-3 md:gap-8">
              {PROBLEMES.map((p) => (
                <li key={p.titre} className={`border-l-[6px] pl-4 ${p.barre}`}>
                  <p className="font-semibold leading-snug">{p.titre}</p>
                  <p className="mt-1 leading-snug">{p.texte}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="modules" aria-labelledby="modules-titre" className="mx-auto max-w-6xl scroll-mt-4 px-6 py-12 md:px-10 md:py-16">
          <h2 id="modules-titre" className="text-3xl md:text-4xl">
            <span className="surligne">{MODULES.length} modules</span>, à installer selon ton asso
          </h2>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed">
            Le socle est toujours là. Le reste, ton bureau l&apos;active ou le retire depuis la page Modules.
          </p>

          <div className="mt-10 flex flex-col gap-10 md:gap-12">
            {(Object.keys(CATEGORIES) as Categorie[]).map((c) => (
              <section key={c} aria-labelledby={`cat-${c}`} className="grid gap-5 md:grid-cols-[15rem_1fr] md:gap-10">
                <div className={`self-start border-l-[6px] pl-4 ${RUBRIQUES[c].barre}`}>
                  <h3 id={`cat-${c}`} className="text-2xl leading-tight">
                    {CATEGORIES[c]}
                  </h3>
                  <p className="mt-1 leading-snug">{RUBRIQUES[c].resume}</p>
                </div>
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {MODULES.filter((m) => m.categorie === c).map((m) => (
                    <li key={m.id} className="flex gap-3 border-t border-sable py-4">
                      <span aria-hidden="true" className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-bouton bg-papier ring-1 ring-trait">
                        <Icone nom={m.icone} className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold leading-tight">
                          {m.nom}
                          {reserve(m) && <Badge ton="sable">{reserve(m)}</Badge>}
                        </p>
                        <p className="mt-1 leading-snug">{m.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>

        <section aria-labelledby="parcours-titre" className="border-y border-trait bg-papier">
          <div className="mx-auto max-w-6xl px-6 py-12 md:px-10 md:py-16">
            <h2 id="parcours-titre" className="text-3xl md:text-4xl">
              De la découverte à la <span className="surligne">passation</span>
            </h2>
            <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              {ETAPES.map((e, i) => (
                <li key={e.verbe} className={`flex flex-col gap-3 border-t-[6px] pt-4 ${e.barre}`}>
                  <p className="flex items-baseline gap-3">
                    <span aria-hidden="true" className="font-titre text-4xl font-bold leading-none">
                      {i + 1}
                    </span>
                    <span className="font-titre text-2xl font-bold leading-none">{e.verbe}</span>
                  </p>
                  <p className="leading-snug">{e.texte}</p>
                  <p className="mt-auto text-sm font-semibold">{e.modules.map(nomModule).join(", ")}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-trait bg-sable text-brun">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 md:px-10 md:py-16">
          <div className="flex flex-col gap-4">
            <p className="max-w-2xl font-titre text-3xl font-bold leading-tight md:text-4xl">
              Teste avec un bureau <span className="surligne">fictif</span>, sans mot de passe
            </p>
            <div>
              <Link href="/connexion" className={`${bouton} bg-terracotta text-papier shadow-carte hover:brightness-110`}>
                Essayer la démo
              </Link>
            </div>
          </div>
          <nav aria-label="Pied de page" className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-trait pt-6 text-sm">
            <span className="font-titre text-lg font-bold leading-none text-terracotta">AssoHUB</span>
            <Link href="/confidentialite" className={`${lien} inline-flex min-h-11 items-center`}>
              Confidentialité et sécurité
            </Link>
            <Link href="/connexion" className={`${lien} inline-flex min-h-11 items-center`}>
              Se connecter
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
