"use client";

import { useEffect, useRef, useState } from "react";

/** Entier qui monte de 0 à `valeur` à l'affichage ; direct si l'utilisateur limite les animations. */
export function Compteur({ valeur, duree = 700 }: { valeur: number; duree?: number }) {
  const [affiche, setAffiche] = useState(valeur);
  const premier = useRef(true);

  useEffect(() => {
    if (!premier.current || valeur === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAffiche(valeur);
      return;
    }
    premier.current = false;
    let image = 0;
    const debut = performance.now();
    const pas = (t: number) => {
      const avance = Math.min(1, (t - debut) / duree);
      setAffiche(Math.round(valeur * (1 - (1 - avance) ** 3)));
      if (avance < 1) image = requestAnimationFrame(pas);
    };
    setAffiche(0);
    image = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(image);
  }, [valeur, duree]);

  return <span aria-label={String(valeur)}>{affiche.toLocaleString("fr-FR")}</span>;
}
