import Link from "next/link";
import { redirect } from "next/navigation";
import { Cadre } from "@/app/accueil/Cadre";
import { Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getContexte } from "@/lib/espaces";

const MODULES = [
  { href: "/cloud", titre: "Cloud", texte: "Importer et retrouver les documents de l'asso." },
  { href: "/assistant", titre: "Assistant", texte: "Poser une question, obtenir la réponse avec ses sources." },
  { href: "/wiki", titre: "Wiki", texte: "Lire les fiches sur les procédures, contacts et partenaires." },
  { href: "/evenements", titre: "Événements", texte: "Préparer le planning et publier les annonces." },
  { href: "/calendrier", titre: "Calendrier", texte: "Voir les conflits et les échéances à venir." },
  { href: "/calendrier/obligations", titre: "Obligations", texte: "Suivre les démarches à ne pas oublier." },
  { href: "/cloud/acces", titre: "Accès", texte: "Savoir qui détient quels comptes et clés." },
  { href: "/passation", titre: "Passation", texte: "Transmettre le poste au prochain bureau." },
  { href: "/espaces", titre: "Espace", texte: "Découvrir les autres associations de l'espace." },
];

export default async function Accueil() {
  const { active, membres } = await getContexte();
  if (membres.length === 0) redirect("/espaces/nouveau");
  await requireMember(active?.id);
  return (
    <Cadre>
      <h1 className="mb-6 text-4xl">{active ? active.nom : "Accueil"}</h1>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => (
          <li key={m.href}>
            <Link href={m.href} className="block h-full rounded-carte">
              <Card ombre className="h-full hover:bg-sable">
                <h2 className="mb-2 text-2xl">{m.titre}</h2>
                <p>{m.texte}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </Cadre>
  );
}
