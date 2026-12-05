/** Extensions acceptées et valeur `source_type` correspondante. */
export const SOURCES: Record<string, "pdf" | "docx" | "md" | "txt" | "discord"> = {
  pdf: "pdf",
  docx: "docx",
  md: "md",
  txt: "txt",
  json: "discord",
};

export const TAILLE_MAX = 4 * 1024 * 1024; // limite de corps de requête Vercel

/** Pourquoi un fichier ne peut pas être déposé, ou null. Utilisable côté client et serveur. */
export function verifierFichier(nom: string, taille: number): "fichier" | "taille" | "format" | null {
  if (taille === 0) return "fichier";
  if (taille > TAILLE_MAX) return "taille";
  const extension = nom.includes(".") ? nom.split(".").pop()!.toLowerCase() : "";
  return Object.hasOwn(SOURCES, extension) ? null : "format";
}
