import Link from "next/link";
import { Card } from "@/components/ui";

export const metadata = { title: "Confidentialité et sécurité" };

const sections = [
  {
    titre: "Masquage des données sensibles",
    points: [
      "À l'import, les mots de passe, clés, emails, IBAN, cartes bancaires et téléphones sont détectés puis remplacés par une étiquette (« [IBAN MASQUÉ] »).",
      "Seul le texte masqué est indexé et transmis à l'assistant. Chaque document affiche un rapport de ce qui a été masqué, sans jamais en montrer les valeurs.",
      "Un passage peut aussi être masqué à la main. Le fichier original reste téléchargeable tel quel par les personnes autorisées.",
    ],
  },
  {
    titre: "Droits d'accès",
    points: [
      "Chaque asso a son espace : rien n'est lisible depuis une autre asso, ce que la base de données impose elle-même (RLS), pas seulement l'interface.",
      "Trois rôles : bureau (gère les membres et les contenus), ancien (consulte et transmet), membre (consulte et participe).",
      "Un compte est créé uniquement sur invitation du bureau. Il y a toujours au moins un membre du bureau par asso.",
    ],
  },
  {
    titre: "Usage de l'IA",
    points: [
      "L'assistant répond uniquement à partir des documents et fiches de votre asso, en citant ses sources. Il peut se tromper : vérifiez les sources.",
      "Les extraits envoyés au modèle d'IA et à l'outil de recherche sémantique (Google Gemini) sont déjà masqués. Les originaux ne lui sont jamais transmis.",
      "Vos contenus ne servent pas à entraîner un modèle de notre part.",
    ],
  },
  {
    titre: "Sécurité technique",
    points: [
      "Connexion par session sécurisée, en-têtes de sécurité (CSP, HSTS, anti-clickjacking), aucun secret côté navigateur.",
      "Exports CSV protégés contre l'injection de formules. Audit des dépendances sans vulnérabilité connue.",
    ],
  },
  {
    titre: "Vos droits",
    points: [
      "Accès, rectification et suppression de vos données : demandez-le au bureau de votre asso, ou depuis votre compte pour votre nom et votre mot de passe.",
      "Nous ne vendons aucune donnée et n'utilisons aucun traceur publicitaire.",
    ],
  },
];

export default function Confidentialite() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-6 py-10">
      <Link href="/" className="font-semibold underline">
        ← Retour à l’accueil
      </Link>
      <h1 className="text-4xl">
        <span className="surligne">Confidentialité et sécurité</span>
      </h1>
      <p>Passation conserve la mémoire de votre asso : voici comment elle est protégée.</p>
      {sections.map((s) => (
        <Card key={s.titre}>
          <h2 className="mb-2 text-2xl">{s.titre}</h2>
          <ul className="list-disc space-y-1 pl-5">
            {s.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Card>
      ))}
      <section>
        <h2 className="mb-2 text-2xl">Mentions</h2>
        <p>
          Projet réalisé pendant le hackathon VCA par une équipe d’étudiants Epitech. Les témoignages de la page d’accueil sont fictifs.
          Hébergement et base de données : Vercel et Supabase.
        </p>
      </section>
    </main>
  );
}
