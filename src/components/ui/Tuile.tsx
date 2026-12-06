import Link from "next/link";
import type { ReactNode } from "react";
import { Compteur } from "./Compteur";
import { Icone, type NomIcone } from "./Icone";

/** Chiffre clé, cliquable si `href` est donné. */
export function Tuile({
  libelle,
  valeur,
  detail,
  icone,
  href,
  alerte = false,
}: {
  libelle: string;
  valeur: ReactNode;
  detail?: ReactNode;
  icone?: NomIcone;
  href?: string;
  alerte?: boolean;
}) {
  const contenu = (
    <>
      <span className="flex items-center justify-between gap-2 text-sm font-semibold">
        {libelle}
        {icone && <Icone nom={icone} />}
      </span>
      <strong className={`font-titre text-4xl break-words ${alerte ? "text-terracotta" : ""}`}>{typeof valeur === "number" ? <Compteur valeur={valeur} /> : valeur}</strong>
      {detail && <span className="text-sm">{detail}</span>}
    </>
  );
  const classes = "entree flex h-full flex-col gap-1 rounded-carte border border-trait bg-papier p-4 shadow-carte";
  return href ? (
    <Link href={href} className={`${classes} soulevee hover:bg-sable`}>
      {contenu}
    </Link>
  ) : (
    <div className={classes}>{contenu}</div>
  );
}
