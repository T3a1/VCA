"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { reinitialiserAccueil } from "@/app/(app)/accueil/actions";
import { Button, Card } from "@/components/ui";
import { BoutonLangue } from "@/components/ui/BoutonLangue";
import { traduire, type Lang } from "@/i18n";
import { attributs, CLE_OPTIONS, DEFAUT, lireOptions, type Options as Opts, type Texte, type Theme } from "@/lib/options";

const NOMS = ["data-theme", "data-texte", "data-anim", "data-contraste", "data-interligne", "data-police", "data-liens"] as const;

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
        <Interrupteur nom={t("Interligne large")} aide={t("Aère les paragraphes pour faciliter la lecture.")} actif={o.interligne} onChange={(interligne) => maj({ interligne })} />
        <Interrupteur nom={t("Police lisible")} aide={t("Police à larges formes et espacement des lettres, utile en cas de dyslexie.")} actif={o.policeLisible} onChange={(policeLisible) => maj({ policeLisible })} />
        <Interrupteur nom={t("Liens toujours soulignés")} aide={t("Les liens se repèrent sans dépendre de la couleur.")} actif={o.liensSoulignes} onChange={(liensSoulignes) => maj({ liensSoulignes })} />
      </Card>
      <Card ombre className="flex flex-col gap-3">
        <h2 className="text-2xl">{t("Raccourcis clavier")}</h2>
        <ul className="text-sm">
          <li><kbd className="rounded border border-trait px-1">Ctrl</kbd> + <kbd className="rounded border border-trait px-1">K</kbd> : {t("ouvrir la recherche")}</li>
          <li><kbd className="rounded border border-trait px-1">Alt</kbd> + <kbd className="rounded border border-trait px-1">↑</kbd> / <kbd className="rounded border border-trait px-1">↓</kbd> : {t("déplacer une tuile de l'accueil (en mode personnalisation)")}</li>
        </ul>
        <Interrupteur nom={t("Activer les raccourcis clavier")} aide={t("Désactive Ctrl+K ; le bouton Rechercher reste disponible.")} actif={o.raccourcis} onChange={(raccourcis) => maj({ raccourcis })} />
      </Card>
      <Card ombre className="flex flex-col gap-3">
        <h2 className="text-2xl">{t("Accueil")}</h2>
        <p className="text-sm">{t("Remet les tuiles de l'accueil dans leur disposition d'origine.")}</p>
        <form action={reinitialiserAccueil}>
          <Button type="submit" variant="secondaire">{t("Réinitialiser l'accueil")}</Button>
        </form>
      </Card>
      <Card ombre className="flex flex-col gap-3">
        <h2 className="text-2xl">{t("Notifications")}</h2>
        <Link href="/notifications/preferences" className="font-semibold text-terracotta underline">{t("Choisir les catégories de notifications")}</Link>
      </Card>
      <Card ombre className="flex flex-col gap-3">
        <h2 className="text-2xl">{t("Compte et données")}</h2>
        <ul className="flex flex-col gap-2">
          <li><Link href="/compte" className="font-semibold text-terracotta underline">{t("Nom, mot de passe et suppression du compte")}</Link></li>
          <li><a href="/api/compte/export" className="font-semibold text-terracotta underline">{t("Exporter mes données")}</a></li>
        </ul>
      </Card>
      <p className="text-sm text-brun/70">{t("Ces choix sont enregistrés dans ce navigateur uniquement.")}</p>
    </div>
  );
}
