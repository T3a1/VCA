import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Icone } from "@/components/ui/Icone";
import { seDeconnecter } from "@/lib/auth/actions";
import { getContexte } from "@/lib/espaces";
import { choisirAsso } from "@/lib/espaces/actions";
import { BoutonRecherche } from "./BoutonRecherche";

/** En-tête commun à toutes les pages connectées : asso active, recherche, notifications, compte et déconnexion. */
export async function Entete() {
  const { mesAssos, active } = await getContexte();
  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-3 print:hidden">
      {active ? (
        <form action={choisirAsso} className="flex flex-wrap items-center gap-2">
          <label htmlFor="asso-active" className="font-semibold">
            Asso
          </label>
          <select
            id="asso-active"
            name="asso"
            key={active.id}
            defaultValue={active.id}
            className="max-w-full rounded-bouton border border-trait bg-papier px-3 py-2"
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
      <div className="flex flex-wrap items-center gap-3">
        <BoutonRecherche />
        <Link
          href="/notifications/centre"
          className="flex items-center gap-1 rounded-bouton px-2 py-2 font-semibold hover:bg-sable"
        >
          <Icone nom="cloche" />
          <span className="sr-only sm:not-sr-only">Notifications</span>
        </Link>
        <Link href="/compte" className="font-semibold underline">
          Mon compte
        </Link>
        <form action={seDeconnecter}>
          <Button variant="secondaire">Se déconnecter</Button>
        </form>
      </div>
    </header>
  );
}
