/** Options d'affichage et d'accessibilité, mémorisées dans le navigateur. Calcul pur, utilisable côté client et dans le script de démarrage. */
export type Theme = "clair" | "sombre" | "auto";
export type Texte = "normal" | "grand" | "tres-grand";

export type Options = { theme: Theme; texte: Texte; sansAnimation: boolean; contraste: boolean; interligne: boolean; policeLisible: boolean; liensSoulignes: boolean; raccourcis: boolean };

export const CLE_OPTIONS = "options";
export const DEFAUT: Options = { theme: "clair", texte: "normal", sansAnimation: false, contraste: false, interligne: false, policeLisible: false, liensSoulignes: false, raccourcis: true };

/** Lit les options enregistrées ; toute valeur inconnue retombe sur le défaut. Reprend l'ancien choix « theme » du mode sombre. */
export function lireOptions(brut: string | null | undefined, ancienTheme?: string | null): Options {
  let o: Partial<Record<keyof Options, unknown>> = {};
  try {
    const v = brut ? JSON.parse(brut) : {};
    if (v && typeof v === "object") o = v;
  } catch {
    /* JSON invalide : défaut */
  }
  const theme: Theme = o.theme === "sombre" || o.theme === "auto" || o.theme === "clair" ? o.theme : ancienTheme === "sombre" ? "sombre" : DEFAUT.theme;
  const texte: Texte = o.texte === "grand" || o.texte === "tres-grand" ? o.texte : "normal";
  return {
    theme,
    texte,
    sansAnimation: o.sansAnimation === true,
    contraste: o.contraste === true,
    interligne: o.interligne === true,
    policeLisible: o.policeLisible === true,
    liensSoulignes: o.liensSoulignes === true,
    raccourcis: o.raccourcis !== false,
  };
}

/** Attributs posés sur <html> (absent = valeur par défaut). `systemeSombre` : préférence du système, utilisée par le thème « auto ». */
export function attributs(o: Options, systemeSombre: boolean): Record<"data-theme" | "data-texte" | "data-anim" | "data-contraste" | "data-interligne" | "data-police" | "data-liens", string | null> {
  const sombre = o.theme === "sombre" || (o.theme === "auto" && systemeSombre);
  return {
    "data-theme": sombre ? "sombre" : null,
    "data-texte": o.texte === "normal" ? null : o.texte,
    "data-anim": o.sansAnimation ? "reduit" : null,
    "data-contraste": o.contraste ? "fort" : null,
    "data-interligne": o.interligne ? "large" : null,
    "data-police": o.policeLisible ? "lisible" : null,
    "data-liens": o.liensSoulignes ? "soulignes" : null,
  };
}

/** Script exécuté avant le premier affichage pour éviter un flash : même logique que `lireOptions` + `attributs`, en JavaScript minimal. */
export const SCRIPT_OPTIONS = `try{var r=localStorage.getItem("${CLE_OPTIONS}"),o=r?JSON.parse(r):{},t=o.theme||(localStorage.getItem("theme")==="sombre"?"sombre":"clair"),d=document.documentElement;if(t==="sombre"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches))d.dataset.theme="sombre";if(o.texte==="grand"||o.texte==="tres-grand")d.dataset.texte=o.texte;if(o.sansAnimation===true)d.dataset.anim="reduit";if(o.contraste===true)d.dataset.contraste="fort";if(o.interligne===true)d.dataset.interligne="large";if(o.policeLisible===true)d.dataset.police="lisible";if(o.liensSoulignes===true)d.dataset.liens="soulignes"}catch(e){}`;
