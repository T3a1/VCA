/**
 * Limite de fréquence par adresse IP, en mémoire : chaque instance serveur compte de son côté.
 * Suffisant contre les boucles et le clic répété ; un vrai quota global demanderait un stockage partagé.
 */
type Categorie = { nom: string; max: number };

const FENETRE_MS = 60_000;
const CONNEXION: Categorie = { nom: "connexion", max: 20 };
const IA: Categorie = { nom: "ia", max: 20 };
const ENVOI: Categorie = { nom: "envoi", max: 90 }; // un dépôt relu = 2 requêtes par fichier

const sous = (chemin: string, racine: string) => chemin === racine || chemin.startsWith(`${racine}/`);

/** Pages dont le simple affichage appelle l'IA. */
const PAGES_IA = ["/brief", "/wiki/coherence", "/wiki/decisions", "/passation/manques"];
/** Sections dont les envois peuvent appeler l'IA. */
const ACTIONS_IA = ["/assistant", "/api/assistant", "/brief", "/wiki", "/passation", "/evenements"];

export function categorie(methode: string, chemin: string): Categorie | null {
  if (methode === "GET") return PAGES_IA.includes(chemin) ? IA : null;
  if (methode !== "POST") return null;
  if (sous(chemin, "/connexion") || sous(chemin, "/invitation")) return CONNEXION;
  return ACTIONS_IA.some((racine) => sous(chemin, racine)) ? IA : ENVOI;
}

const compteurs = new Map<string, { debut: number; total: number }>();

/** Secondes à attendre si la limite est dépassée, sinon 0. */
export function attente(cle: string, max: number, maintenant = Date.now()): number {
  if (compteurs.size > 5000) {
    for (const [k, c] of compteurs) if (maintenant - c.debut >= FENETRE_MS) compteurs.delete(k);
  }
  const compteur = compteurs.get(cle);
  if (!compteur || maintenant - compteur.debut >= FENETRE_MS) {
    compteurs.set(cle, { debut: maintenant, total: 1 });
    return 0;
  }
  compteur.total++;
  return compteur.total > max ? Math.ceil((compteur.debut + FENETRE_MS - maintenant) / 1000) : 0;
}
