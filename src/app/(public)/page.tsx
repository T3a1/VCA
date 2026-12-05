import Link from "next/link";
import { Badge, Card, Mascotte } from "@/components/ui";

const modules = [
  { ton: "terracotta", titre: "Cloud", texte: "Tous vos documents au même endroit, importés et indexés." },
  { ton: "moutarde", titre: "Assistant", texte: "Posez une question, obtenez la réponse avec ses sources." },
  { ton: "sauge", titre: "Wiki", texte: "Des fiches vivantes sur chaque poste et chaque procédure." },
  { ton: "terracotta", titre: "Événements", texte: "Planning, salles et conflits détectés avant qu'ils arrivent." },
  { ton: "moutarde", titre: "Passation", texte: "Un parcours guidé pour que le nouveau bureau prenne la main." },
] as const;

const parcours = ["Découvrir", "Comprendre", "Agir", "Transmettre"];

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
            Connexion à la démo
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

      <section id="modules" className="pb-16">
        <h2 className="mb-6 text-3xl">Tout votre BDE, au même endroit</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <Card key={m.titre} ombre className="flex flex-col gap-2">
              <Badge ton={m.ton} className="self-start">
                {m.titre}
              </Badge>
              <p>{m.texte}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="rounded-carte bg-brun p-5 sm:p-8 text-papier">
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
      </section>
    </main>
  );
}
