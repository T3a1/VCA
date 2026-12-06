import Link from "next/link";
import { Badge, Card, Titre } from "@/components/ui";
import { contexte } from "./commun";
import { GUIDES } from "./guides";

const ROLES: Record<string, string> = { admin_espace: "admin d’espace", bureau: "membre du bureau", ancien: "ancien", membre: "membre" };

export default async function PageAide() {
  const { role } = await contexte();
  return (
    <div className="flex flex-col gap-4">
      <Titre
        icone="livre"
        sousTitre={
          <>
            Guide pour ton rôle : <Badge ton="sauge">{ROLES[role]}</Badge>
          </>
        }
      >
        Comment faire
      </Titre>
      {GUIDES.filter((g) => g.roles.includes(role)).map((g) => (
        <Card key={g.question} className="flex flex-col gap-2">
          <h2 className="text-xl">{g.question}</h2>
          <p>{g.reponse}</p>
          <Link href={g.href} className="font-semibold underline">
            Ouvrir : {g.question.toLowerCase()}
          </Link>
        </Card>
      ))}
    </div>
  );
}
