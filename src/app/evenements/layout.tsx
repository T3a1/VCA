import { AppLayout, Button } from "@/components/ui";
import { getContexte } from "@/lib/espaces";
import { LIENS } from "../wiki/liens";
import { changerAsso } from "./actions";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { mesAssos, active } = await getContexte();
  return (
    <AppLayout liens={LIENS}>
      {active && (
        <form action={changerAsso} className="mb-8 flex items-center gap-2">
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
      )}
      {children}
    </AppLayout>
  );
}
