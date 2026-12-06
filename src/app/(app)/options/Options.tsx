"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { BoutonLangue } from "@/components/ui/BoutonLangue";
import { traduire, type Lang } from "@/i18n";
import { attributs, CLE_OPTIONS, DEFAUT, lireOptions, type Options as Opts, type Texte, type Theme } from "@/lib/options";

const NOMS = ["data-theme", "data-texte", "data-anim", "data-contraste"] as const;

/** Applique les options sur <html> et les mémorise dans le navigateur. */
function appliquer(o: Opts) {
  const a = attributs(o, matchMedia("(prefers-color-scheme: dark)").matches);
  for (const n of NOMS) {
    const v = a[n];
    if (v) document.documentElement.setAttribute(n, v);
    else document.documentElement.removeAttribute(n);
  }
  try {
    localStorage.setItem(CLE_OPTIONS, JSON.stringify(o));
  } catch {
    /* stockage indisponible : le choix vaut pour cette page seulement */
  }
}

function Choix<T extends string>({ nom, valeur, options, onChange }: { nom: string; valeur: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={nom} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={valeur === o.v}
          onClick={() => onChange(o.v)}
          className={`rounded-bouton border px-3 py-1.5 font-semibold transition motion-safe:active:scale-95 ${valeur === o.v ? "border-trait bg-moutarde" : "border-trait hover:bg-sable"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Interrupteur({ nom, aide, actif, onChange }: { nom: string; aide: string; actif: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" role="switch" checked={actif} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5 accent-terracotta" />
      <span>
        <span className="block font-semibold">{nom}</span>
        <span className="block text-sm text-brun/70">{aide}</span>
      </span>
    </label>
  );
}

export function OptionsSite({ lang }: { lang: Lang }) {
  const t = (s: string) => traduire(s, lang);
  const [o, setO] = useState<Opts>(DEFAUT);
  useEffect(() => {
    try {
      setO(lireOptions(localStorage.getItem(CLE_OPTIONS), localStorage.getItem("theme")));
    } catch {
      /* stockage indisponible : défaut */
    }
  }, []);
  const maj = (suite: Partial<Opts>) => {
    const n = { ...o, ...suite };
    setO(n);
    appliquer(n);
  };
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <Card ombre className="flex flex-col gap-3">
        <h2 className="text-2xl">{t("Affichage")}</h2>
        <p className="text-sm text-brun/70">{t("Thème de l'interface")}</p>
        <Choix<Theme> nom={t("Thème de l'interface")} valeur={o.theme} onChange={(theme) => maj({ theme })} options={[{ v: "clair", label: t("Clair") }, { v: "sombre", label: t("Sombre") }, { v: "auto", label: t("Automatique") }]} />
      </Card>
      <Card ombre className="flex flex-col gap-3">
        <h2 className="text-2xl">{t("Langue")}</h2>
        <BoutonLangue lang={lang} className="self-start" />
      </Card>
      <Card ombre className="flex flex-col gap-4">
        <h2 className="text-2xl">{t("Accessibilité")}</h2>
        <div className="flex flex-col gap-2">
          <p className="font-semibold">{t("Taille du texte")}</p>
          <Choix<Texte> nom={t("Taille du texte")} valeur={o.texte} onChange={(texte) => maj({ texte })} options={[{ v: "normal", label: t("Normale") }, { v: "grand", label: t("Grande") }, { v: "tres-grand", label: t("Très grande") }]} />
        </div>
        <Interrupteur nom={t("Réduire les animations")} aide={t("Supprime les mouvements et transitions.")} actif={o.sansAnimation} onChange={(sansAnimation) => maj({ sansAnimation })} />
        <Interrupteur nom={t("Contraste renforcé")} aide={t("Bordures et textes plus marqués.")} actif={o.contraste} onChange={(contraste) => maj({ contraste })} />
      </Card>
      <p className="text-sm text-brun/70">{t("Ces choix sont enregistrés dans ce navigateur uniquement.")}</p>
    </div>
  );
}
