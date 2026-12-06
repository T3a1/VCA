import Link from "next/link";
import { Badge, Card, EtatVide, Titre } from "@/components/ui";
import { lireNotifications } from "../donnees";

export default async function Notifications() {
  const { asso, notifications } = await lireNotifications();
  return (
    <>
      <Titre icone="cloche" sousTitre={`Ce qui demande ton attention${asso ? ` pour ${asso.nom}` : ""}, le plus pressé d'abord.`}>
        Notifications
      </Titre>
      <Link href="/notifications/preferences" className="self-start font-semibold text-terracotta underline">
        Choisir mes notifications
      </Link>
      {notifications.length === 0 && <EtatVide>Rien à signaler pour le moment.</EtatVide>}
      <ul className="flex max-w-2xl flex-col gap-2">
        {notifications.map((n, i) => (
          <li key={`${n.href}-${i}`}>
            <Link href={n.href} className="block">
              <Card className="flex flex-wrap items-center gap-2 hover:bg-sable">
                <Badge ton={n.reste < 0 || n.type === "Conflit" ? "terracotta" : "moutarde"}>{n.type}</Badge>
                <span className="font-semibold break-words">{n.titre}</span>
                <span className="text-sm">{n.detail}</span>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
