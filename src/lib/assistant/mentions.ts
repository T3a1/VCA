/** Mentions de la zone de question : « # » cible un événement, « @ » propose une action. Calcul pur, côté navigateur. */
export type EvenementMention = { id: string; titre: string; debut: string; lieu: string | null };
export type ActionMention = { id: string; titre: string; href: string };

export type MentionEnCours = { car: "#" | "@"; filtre: string; debut: number };

const sansAccent = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Mention en cours de frappe en fin de texte (« voir #gal »), ou null. Un # ou @ collé à un mot (e-mail) n'en est pas une. */
export function mentionEnCours(texte: string): MentionEnCours | null {
  const m = /(^|\s)([#@])([^#@\n]{0,60})$/.exec(texte);
  if (!m) return null;
  return { car: m[2] as "#" | "@", filtre: m[3], debut: texte.length - m[3].length - 1 };
}

export const correspond = (titre: string, filtre: string) => sansAccent(titre).includes(sansAccent(filtre.trim()));

const jour = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

/** Remplace chaque « #Titre » connu par une description que l'IA comprend (titre, date, lieu). */
export function developper(texte: string, evenements: EvenementMention[]): string {
  let sortie = texte;
  for (const e of [...evenements].sort((a, b) => b.titre.length - a.titre.length)) {
    const detail = `l'événement « ${e.titre} » (${jour(e.debut)}${e.lieu ? `, ${e.lieu}` : ""})`;
    sortie = sortie.split(`#${e.titre}`).join(detail);
  }
  return sortie;
}
