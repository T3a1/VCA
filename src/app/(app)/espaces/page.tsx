import { redirect } from "next/navigation";
import { getContexte } from "@/lib/espaces";

export default async function Espaces() {
  const { espaces, active } = await getContexte();
  const espace = espaces.find((e) => e.id === active?.espace_id) ?? espaces[0];
  if (espace) redirect(`/espaces/${espace.slug}`);
  redirect("/espaces/nouveau");
}
