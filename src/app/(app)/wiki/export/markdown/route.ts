import { getCurrentMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { fichesPourExport, versMarkdown } from "../donnees";

/** Téléchargement du wiki de l'asso active en Markdown. */
export async function GET() {
  const asso = await getAssoActive();
  const membre = await getCurrentMember(asso?.id);
  if (!membre?.assoId) return new Response("Connecte-toi et choisis une asso.", { status: 401 });
  const texte = versMarkdown(asso?.nom ?? "asso", await fichesPourExport(membre.assoId));
  const nom = `wiki-${(asso?.slug ?? "asso").replace(/[^a-z0-9-]/gi, "")}.md`;
  return new Response(texte, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": `attachment; filename="${nom}"` },
  });
}
