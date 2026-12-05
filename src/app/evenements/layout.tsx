import { Cadre } from "@/app/accueil/Cadre";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Cadre>{children}</Cadre>;
}
