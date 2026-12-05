import { createClient } from "@/lib/supabase/server";

export const CATEGORIES = [
  { cle: "procedure", label: "Procédures" },
  { cle: "contact", label: "Contacts" },
  { cle: "partenaire", label: "Partenaires" },
  { cle: "decision", label: "Décisions" },
] as const;

export type FicheExport = { id: string; categorie: string; titre: string; contenu: string; sources: string[] };

/** Fiches du wiki de l'asso lisibles par le membre (RLS), avec le titre des documents sources. */
export async function fichesPourExport(assoId: string): Promise<FicheExport[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wiki_fiches")
    .select("id, categorie, titre, contenu, sources")
    .eq("asso_id", assoId)
    .order("titre");
  if (error) throw new Error(`wiki_fiches: ${error.message}`);
  const ids = [...new Set((data ?? []).flatMap((f) => (f.sources ?? []) as string[]))];
  const { data: docs } = ids.length ? await supabase.from("documents").select("id, titre").in("id", ids) : { data: [] };
  const titres = new Map((docs ?? []).map((d) => [d.id, d.titre]));
  return (data ?? []).map((f) => ({
    id: f.id,
    categorie: f.categorie,
    titre: f.titre,
    contenu: f.contenu,
    sources: ((f.sources ?? []) as string[]).flatMap((s) => (titres.has(s) ? [titres.get(s)!] : [])),
  }));
}

/** Le wiki complet en Markdown : un titre par catégorie, une fiche par sous-titre, sources en fin de fiche. */
export function versMarkdown(nomAsso: string, fiches: FicheExport[]): string {
  const sections = CATEGORIES.map(({ cle, label }) => {
    const liste = fiches.filter((f) => f.categorie === cle);
    if (!liste.length) return "";
    const corps = liste
      .map((f) => `### ${f.titre}\n\n${f.contenu.trim()}${f.sources.length ? `\n\n*Sources : ${f.sources.join(", ")}*` : ""}`)
      .join("\n\n");
    return `## ${label}\n\n${corps}`;
  }).filter(Boolean);
  return `# Wiki — ${nomAsso}\n\n*Exporté le ${new Date().toLocaleDateString("fr-FR")}*\n\n${sections.join("\n\n")}\n`;
}
