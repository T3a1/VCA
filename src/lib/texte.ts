/** Réponse de l'IA en texte lisible : retire les marques markdown affichées telles quelles. */
export const sansMarkdown = (t: string) =>
  t.replace(/^#{1,6} +/gm, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/^(\s*)\* +/gm, "$1- ");
