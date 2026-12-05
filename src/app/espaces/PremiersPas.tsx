import Link from "next/link";
import { Card } from "@/components/ui";

const PAS = [
  { href: "/cloud", titre: "Importer les premiers documents", texte: "l'assistant et le wiki s'appuient dessus." },
  { href: "/calendrier/obligations", titre: "Noter les échéances", texte: "assurance, subventions, assemblée générale." },
  { href: "/evenements/nouveau", titre: "Créer un premier événement", texte: "les conflits de salle sont signalés." },
  { href: "/assistant", titre: "Poser une question", texte: "une fois les documents importés." },
];

export function PremiersPas() {
  return (
    <Card ombre className="mt-6">
      <h2 className="text-2xl">Ton asso est créée. Et maintenant ?</h2>
      <ol className="mt-3 list-decimal pl-5">
        {PAS.map((p) => (
          <li key={p.href} className="mb-1">
            <Link href={p.href} className="font-semibold underline">
              {p.titre}
            </Link>{" "}
            : {p.texte}
          </li>
        ))}
      </ol>
    </Card>
  );
}
