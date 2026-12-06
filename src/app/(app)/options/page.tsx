import { Titre } from "@/components/ui";
import { langue } from "@/i18n/serveur";
import { OptionsSite } from "./Options";

export const metadata = { title: "Options" };

export default async function PageOptions() {
  return (
    <>
      <Titre icone="reglage" sousTitre="Affichage, langue et accessibilité.">Options</Titre>
      <OptionsSite lang={await langue()} />
    </>
  );
}
