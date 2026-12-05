import { notFound } from "next/navigation";
import { imagePartage, TAILLE } from "../../partage";
import { lireEvenementPublic } from "../../public";

export const size = TAILLE;
export const contentType = "image/png";
export const alt = "Affiche de l'événement";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const e = await lireEvenementPublic((await params).id);
  if (!e) notFound();
  return imagePartage(e);
}
