/** Tuiles de l'accueil que chaque membre peut masquer et réordonner. Réglage gardé dans un cookie du navigateur. */
export const COOKIE_TUILES = "accueil_tuiles";

export const TUILES = [
  { id: "avenir", titre: "À venir", description: "Échéances, obligations et prochains événements.", large: true },
  { id: "activite", titre: "Activité récente", description: "Les derniers dépôts et changements du journal.", large: true },
  { id: "chiffres", titre: "En chiffres", description: "Obligations, accès, événements, documents et budget.", large: false },
  { id: "taches", titre: "Mes tâches", description: "Tes tâches ouvertes, les plus proches en premier.", large: false },
  { id: "reunions", titre: "Prochaines réunions", description: "Les réunions à venir, avec accès à la visio.", large: false },
] as const;

/** Tuiles proposées dans la bibliothèque mais absentes de l'accueil tant que le membre ne les ajoute pas. */
const MASQUEES_PAR_DEFAUT: IdTuile[] = ["taches", "reunions"];

export type IdTuile = (typeof TUILES)[number]["id"];
export type EtatTuiles = { ordre: IdTuile[]; masquees: IdTuile[] };

const IDS = TUILES.map((t) => t.id) as IdTuile[];
const connue = (v: string): v is IdTuile => (IDS as string[]).includes(v);

/** Format : « avenir,chiffres|activite » (ordre | masquées). Tout ce qui est inconnu est ignoré ; les tuiles absentes sont ajoutées à la fin. */
export function lireTuiles(brut: string | undefined): EtatTuiles {
  const [o = "", m = ""] = (brut ?? "").slice(0, 200).split("|");
  const ordre = [...new Set(o.split(",").filter(connue))];
  const masquees = new Set(m.split(",").filter(connue));
  // Tuile inconnue du réglage enregistré (nouvelle ou premier passage) : ajoutée à la fin, masquée si elle est optionnelle.
  for (const id of IDS) {
    if (ordre.includes(id)) continue;
    ordre.push(id);
    if (MASQUEES_PAR_DEFAUT.includes(id)) masquees.add(id);
  }
  return { ordre, masquees: [...masquees] };
}

export const ecrireTuiles = (e: EtatTuiles) => `${e.ordre.join(",")}|${e.masquees.join(",")}`;

export function deplacer(e: EtatTuiles, id: IdTuile, sens: -1 | 1): EtatTuiles {
  const i = e.ordre.indexOf(id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= e.ordre.length) return e;
  const ordre = [...e.ordre];
  [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
  return { ...e, ordre };
}

export function basculer(e: EtatTuiles, id: IdTuile): EtatTuiles {
  return { ...e, masquees: e.masquees.includes(id) ? e.masquees.filter((x) => x !== id) : [...e.masquees, id] };
}

/** Place `id` juste avant `cible` (glisser-déposer). */
export function reordonner(e: EtatTuiles, id: IdTuile, cible: IdTuile): EtatTuiles {
  if (id === cible || !e.ordre.includes(id) || !e.ordre.includes(cible)) return e;
  const ordre = e.ordre.filter((x) => x !== id);
  ordre.splice(ordre.indexOf(cible), 0, id);
  return { ...e, ordre };
}

/** Ajoute (ou réaffiche) une tuile, en fin d'accueil. */
export function ajouter(e: EtatTuiles, id: IdTuile): EtatTuiles {
  return { ordre: [...e.ordre.filter((x) => x !== id), id], masquees: e.masquees.filter((x) => x !== id) };
}
