import { AppLayout, Button } from "@/components/ui";
import { seDeconnecter } from "@/lib/auth/actions";
import { getContexte } from "@/lib/espaces";
import { choisirAsso } from "@/lib/espaces/actions";

const LIENS = [
  { href: "/espaces", label: "Espace" },
  { href: "/cloud", label: "Cloud" },
  { href: "/wiki", label: "Wiki" },
  { href: "/assistant", label: "Assistant" },
  { href: "/evenements", label: "Événements" },
  { href: "/calendrier", label: "Calendrier" },
];

export default async function EspacesLayout({ children }: { children: React.ReactNode }) {
  const { mesAssos, active } = await getContexte();
  return (
    <AppLayout liens={LIENS}>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        {active ? (
          <form action={choisirAsso} className="flex items-center gap-2">
            <label htmlFor="asso" className="font-semibold">
              Asso
            </label>
            <select
              id="asso"
              name="asso"
              key={active.id}
              defaultValue={active.id}
              className="rounded-bouton border border-brun bg-papier px-3 py-2"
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
        <form action={seDeconnecter}>
          <Button variant="secondaire">Se déconnecter</Button>
        </form>
      </header>
      {children}
    </AppLayout>
  );
}
