/** Une ligne JSON par erreur serveur. Ni paramètres d'URL, ni en-têtes : ils peuvent contenir des jetons. */
export function ligneErreur(erreur: unknown, requete: { path: string; method: string }, route: string): string {
  const e = erreur as { digest?: string; message?: string; stack?: string };
  return JSON.stringify({
    date: new Date().toISOString(),
    reference: e?.digest ?? null,
    methode: requete.method,
    chemin: requete.path.split("?")[0],
    route,
    message: e?.message ?? String(erreur),
    pile: e?.stack?.split("\n").slice(0, 6).join("\n"),
  });
}
