import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { formaterPeriode } from "@/app/(app)/evenements/dates";
import type { FichePublique } from "./public";

export const TAILLE = { width: 1200, height: 630 };

const police = (graisse: 600 | 800) =>
  readFile(join(process.cwd(), "node_modules/@fontsource/open-sauce-one/files", `open-sauce-one-latin-${graisse}-normal.woff`));
const couper = (texte: string, max: number) => (texte.length > max ? `${texte.slice(0, max - 1).trimEnd()}…` : texte);
const propre = (texte: string) => texte.replace(/[\p{Extended_Pictographic}‍️]/gu, "").replace(/\s+/g, " ").trim();

/** Image d'aperçu d'un lien partagé, aux couleurs de la DA. */
export async function imagePartage(e: Omit<FichePublique, "inscriptions" | "description">) {
  const titre = couper(propre(e.titre), 80);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#a84826", color: "#fcf4ed", padding: 64, fontFamily: "Sauce", fontWeight: 600 }}>
        <div style={{ display: "flex", fontSize: 30, textTransform: "uppercase", letterSpacing: 4 }}>{couper(propre(e.asso ?? ""), 45)}</div>
        <div style={{ display: "flex", fontSize: titre.length > 36 ? 68 : 92, fontWeight: 800, textTransform: "uppercase", lineHeight: 1.05, wordBreak: "break-word" }}>{titre}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: 32, background: "#fcf4ed", color: "#3b2a20", border: "4px solid #3b2a20", borderRadius: 28, boxShadow: "8px 8px 0 #3b2a20" }}>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 800 }}>{formaterPeriode(e.debut, e.fin)}</div>
          {e.lieu && <div style={{ display: "flex", fontSize: 30 }}>{couper(propre(e.lieu), 70)}</div>}
        </div>
      </div>
    ),
    {
      ...TAILLE,
      fonts: [
        { name: "Sauce", data: await police(600), weight: 600 },
        { name: "Sauce", data: await police(800), weight: 800 },
      ],
    },
  );
}
