import Link from "next/link";
import { Badge, Card, Mascotte } from "@/components/ui";

const problemes = [
  { titre: "Les infos disparaissent", texte: "Chaque juin, le bureau part avec ses mots de passe, ses contacts et ses habitudes." },
  { titre: "Tout est éparpillé", texte: "Drive, groupes de messagerie, tableurs : personne ne sait où est la bonne version." },
  { titre: "On refait les mêmes erreurs", texte: "Salle double-réservée, subvention oubliée : la leçon n'a été notée nulle part." },
];

const modules = [
  { ton: "terracotta", titre: "Cloud", texte: "Tous vos documents au même endroit, importés et indexés.", lignes: ["Budget_2025.pdf", "Statuts.docx", "Convention_salle.pdf"] },
  { ton: "moutarde", titre: "Assistant", texte: "Posez une question, obtenez la réponse avec ses sources.", lignes: ["Qui contacter pour la salle ?", "→ Le service vie étudiante", "Source : Convention_salle.pdf"] },
  { ton: "sauge", titre: "Wiki", texte: "Des fiches vivantes sur chaque poste et chaque procédure.", lignes: ["Trésorier·ère", "Organiser un gala", "Demander une subvention"] },
  { ton: "terracotta", titre: "Événements", texte: "Planning, salles et conflits détectés avant qu'ils arrivent.", lignes: ["Gala · 14 mars", "Amphi B · 18h", "⚠ Conflit de salle évité"] },
  { ton: "moutarde", titre: "Passation", texte: "Un parcours guidé pour que le nouveau bureau prenne la main.", lignes: ["☑ Accès transmis", "☑ Contacts clés", "☐ Rendez-vous de passation"] },
] as const;

const parcours = ["Découvrir", "Comprendre", "Agir", "Transmettre"];

const temoignages = [
  { nom: "Camille, présidente de BDE", texte: "On a retrouvé en 2 minutes la convention qu'on cherchait depuis une semaine." },
  { nom: "Yanis, trésorier", texte: "Le nouveau bureau a pris la main sans me poser 40 questions." },
  { nom: "Inès, responsable événements", texte: "Le conflit de salle a été repéré avant d'envoyer les invitations." },
];

export default function Landing() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 md:py-16">
      <section className="relative flex flex-col gap-6 pb-16">
        <Badge ton="sauge">Pour les BDE et associations étudiantes</Badge>
        <h1 className="max-w-3xl text-4xl sm:text-5xl md:text-7xl">
          Ne repartez plus de <span className="surligne">zéro</span> à chaque bureau
        </h1>
        <p className="max-w-2xl text-lg sm:text-xl">
          Passation garde la mémoire de votre asso et la transmet d&apos;un bureau à l&apos;autre, sans rien perdre.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/connexion"
            className="rounded-bouton border border-brun bg-terracotta px-5 py-3 font-semibold text-papier shadow-carte hover:brightness-110"
          >
            Essayer la démo
          </Link>
          <a
            href="#modules"
            className="rounded-bouton border border-brun bg-papier px-5 py-3 font-semibold hover:bg-sable"
          >
            Découvrir les modules
          </a>
        </div>
        <Mascotte className="absolute bottom-0 right-0 hidden w-40 md:block" />
      </section>

      <section className="pb-16">
        <h2 className="mb-6 text-3xl">Le problème</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {problemes.map((p) => (
            <Card key={p.titre}>
              <h3 className="mb-2 text-xl">{p.titre}</h3>
              <p>{p.texte}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="modules" className="pb-16">
        <h2 className="mb-6 text-3xl">Tout votre BDE, au même endroit</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <Card key={m.titre} ombre className="flex flex-col gap-3">
              <Badge ton={m.ton} className="self-start">
                {m.titre}
              </Badge>
              <p>{m.texte}</p>
              <ul
                aria-label={`Aperçu du module ${m.titre}`}
                className="mt-auto space-y-1 rounded-bouton border border-brun bg-fond p-3 text-sm"
              >
                {m.lignes.map((l) => (
                  <li key={l} className="truncate">
                    {l}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </section>

      <section className="pb-16">
        <h2 className="mb-1 text-3xl">Ils en parlent</h2>
        <p className="mb-6 text-sm">Témoignages fictifs, écrits pour la démo.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {temoignages.map((t) => (
            <Card key={t.nom}>
              <p>« {t.texte} »</p>
              <p className="mt-3 text-sm font-semibold">{t.nom}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="rounded-carte bg-brun p-5 text-papier sm:p-8">
        <h2 className="mb-6 text-3xl text-moutarde">Votre parcours</h2>
        <ol className="flex flex-wrap items-center gap-4">
          {parcours.map((p, i) => (
            <li key={p} className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-moutarde font-bold text-brun">
                {i + 1}
              </span>
              <span className="font-semibold">{p}</span>
            </li>
          ))}
        </ol>
        <Link
          href="/connexion"
          className="mt-6 inline-block rounded-bouton border border-brun bg-moutarde px-5 py-3 font-semibold text-brun hover:brightness-105"
        >
          Essayer la démo
        </Link>
      </section>
    </main>
  );
}
