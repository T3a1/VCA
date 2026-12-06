import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { seDeconnecter } from "@/lib/auth/actions";
import { getContexte } from "@/lib/espaces";
import { choisirAsso } from "@/lib/espaces/actions";
import { BoutonNotifications } from "./BoutonNotifications";
import { BoutonRecherche } from "./BoutonRecherche";

/** En-tête commun à toutes les pages connectées : asso active, recherche, notifications, compte et déconnexion. */
export async function Entete() {
  const { mesAssos, active } = await getContexte();
  return (
    <header className="mb-4 flex items-center justify-between gap-2 md:mb-8 md:flex-wrap md:gap-3 print:hidden">
      {active ? (
        <form action={choisirAsso} className="flex min-w-0 items-center gap-2">
          <label htmlFor="asso-active" className="sr-only font-semibold md:not-sr-only">
            Asso
          </label>
          <select
            id="asso-active"
            name="asso"
            key={active.id}
            defaultValue={active.id}
            className="min-w-0 max-w-full rounded-bouton border border-trait bg-papier px-2 py-2 md:px-3"
          >
            {mesAssos.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nom}
              </option>
            ))}
          </select>
          <Button variant="secondaire">Changer</Button>
        </form>
      ) : (
        <span />
      )}
      <div className="flex shrink-0 items-center gap-2 md:flex-wrap md:gap-3">
        <BoutonRecherche />
        <BoutonNotifications />
        <Link href="/compte" className="hidden font-semibold underline md:inline">
          Mon compte
        </Link>
        <form action={seDeconnecter} className="hidden md:block">
          <Button variant="secondaire">Se déconnecter</Button>
        </form>
      </div>
    </header>
  );
}
