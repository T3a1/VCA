/** Limite de débit de l'API IA atteinte (offre gratuite) : à afficher à l'utilisateur, sans détail technique. */
export class QuotaError extends Error {
  constructor() {
    super("Quota IA atteint");
    this.name = "QuotaError";
  }
}

export const MESSAGE_QUOTA = "L'IA a atteint sa limite de requêtes, réessaie dans une minute.";

// File d'attente : au plus 2 appels IA simultanés dans ce processus, les suivants patientent.
const MAX_SIMULTANES = 2;
let actifs = 0;
const attente: (() => void)[] = [];

async function prendreUnePlace() {
  if (actifs >= MAX_SIMULTANES) await new Promise<void>((r) => attente.push(r));
  actifs++;
}
function libererUnePlace() {
  actifs--;
  attente.shift()?.();
}

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Appelle l'API IA avec file d'attente et nouveaux essais sur 429/503 (attente = Retry-After, sinon 2 s, 6 s, 15 s).
 * Lève QuotaError si la limite persiste ; renvoie la réponse (éventuellement en erreur) sinon.
 */
export async function appelerIA(requete: () => Promise<Response>): Promise<Response> {
  await prendreUnePlace();
  try {
    const delais = [2_000, 6_000, 15_000];
    let res = await requete();
    for (const defaut of delais) {
      if (res.status !== 429 && res.status !== 503) return res;
      const retry = Number(res.headers.get("retry-after"));
      await dormir(Number.isFinite(retry) && retry > 0 ? Math.min(retry * 1000, 20_000) : defaut);
      res = await requete();
    }
    if (res.status === 429) throw new QuotaError();
    return res;
  } finally {
    libererUnePlace();
  }
}
