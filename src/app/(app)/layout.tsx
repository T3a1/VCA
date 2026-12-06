import { Cadre } from "@/app/(app)/accueil/Cadre";

/** Un seul cadre (menu, en-tête, palette) pour tous les modules connectés : passer de l'un à l'autre ne le remonte pas. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Cadre>{children}</Cadre>;
}
