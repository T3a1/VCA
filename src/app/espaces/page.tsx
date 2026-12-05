import { redirect } from "next/navigation";
import { Card } from "@/components/ui";
import { getContexte } from "@/lib/espaces";

export default async function Espaces() {
  const { espaces, active } = await getContexte();
  const espace = espaces.find((e) => e.id === active?.espace_id) ?? espaces[0];
  if (espace) redirect(`/espaces/${espace.slug}`);
  return <Card>Ce compte n&apos;est rattaché à aucun espace.</Card>;
}
