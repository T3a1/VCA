import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { seDeconnecter } from "@/lib/auth/actions";
import { getContexte } from "@/lib/espaces";
import { choisirAsso } from "@/lib/espaces/actions";
import { traduire } from "@/i18n";
import { langue } from "@/i18n/serveur";
import { BoutonNotifications } from "./BoutonNotifications";
import { BoutonRecherche } from "./BoutonRecherche";
import { createClient } from "@/lib/supabase/server";
import { ChoixAsso } from "./ChoixAsso";
import { SyncOptions } from "./SyncOptions";

/** En-tête commun à toutes les pages connectées : asso active, recherche, notifications, compte et déconnexion. */
export async function Entete() {
  const { mesAssos, active } = await getContexte();
  const lang = await langue();
  const t = (x: string) => traduire(x, lang);
  // Options du profil (colonne absente tant que la migration n'est pas appliquée : on ignore l'erreur).
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  const { data: prof } = u.user ? await supabase.from("profiles").select("options").eq("id", u.user.id).maybeSingle() : { data: null };
  const optionsProfil = prof && "options" in prof && prof.options ? JSON.stringify(prof.options) : null;
  return (
    <header className="mb-4 flex items-center justify-between gap-2 md:mb-8 md:flex-wrap md:gap-3 print:hidden">
      {active ? (
        <form action={choisirAsso} className="flex min-w-0 items-center gap-2">
          <label htmlFor="asso-active" className="sr-only font-semibold md:not-sr-only">
            {t("Asso")}
          </label>
          <ChoixAsso id="asso-active" key={active.id} activeId={active.id}>
            {mesAssos.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nom}
              </option>
            ))}
          </ChoixAsso>
          <Button variant="secondaire" className="hidden">{t("Changer")}</Button>
        </form>
      ) : (
        <span />
      )}
      <div className="flex shrink-0 items-center gap-2 md:flex-wrap md:gap-3">
        <BoutonRecherche label={t("Rechercher")} />
        <BoutonNotifications label={t("Notifications")} />
        <Link href="/compte" className="hidden font-semibold underline md:inline">
          {t("Mon compte")}
        </Link>
        <form action={seDeconnecter} className="hidden md:block">
          <Button variant="secondaire">{t("Se déconnecter")}</Button>
        </form>
      </div>
      <SyncOptions serveur={optionsProfil} />
    </header>
  );
}
