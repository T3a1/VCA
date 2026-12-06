/** Tuiles de l'accueil que chaque membre peut masquer et réordonner. Réglage gardé dans un cookie du navigateur. */
export const COOKIE_TUILES = "accueil_tuiles";

export const TUILES = [
  { id: "avenir", titre: "À venir" },
  { id: "activite", titre: "Activité récente" },
  { id: "chiffres", titre: "En chiffres" },
] as const;

export type IdTuile = (typeof TUILES)[number]["id"];
export type EtatTuiles = { ordre: IdTuile[]; masquees: IdTuile[] };

const IDS = TUILES.map((t) => t.id) as IdTuile[];
const connue = (v: string): v is IdTuile => (IDS as string[]).includes(v);

/** Format : « avenir,chiffres|activite » (ordre | masquées). Tout ce qui est inconnu est ignoré ; les tuiles absentes sont ajoutées à la fin. */
export function lireTuiles(brut: string | undefined): EtatTuiles {
  const [o = "", m = ""] = (brut ?? "").slice(0, 200).split("|");
  const ordre = [...new Set(o.split(",").filter(connue))];
  for (const id of IDS) if (!ordre.includes(id)) ordre.push(id);
  return { ordre, masquees: [...new Set(m.split(",").filter(connue))] };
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
