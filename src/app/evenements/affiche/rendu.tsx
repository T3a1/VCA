import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { formaterPeriode } from "../dates";

// Couleurs de la DA (globals.css) : le moteur d'image ne lit pas les variables CSS.
const C = { fond: "#f4eadd", papier: "#fcf4ed", brun: "#3b2a20", terracotta: "#a84826", moutarde: "#edb052", sauge: "#646b41" };
export const TONS = { terracotta: "Terracotta", moutarde: "Moutarde", sauge: "Sauge" } as const;
export type Ton = keyof typeof TONS;

const police = (graisse: 600 | 800) =>
  readFile(join(process.cwd(), "node_modules/@fontsource/open-sauce-one/files", `open-sauce-one-latin-${graisse}-normal.woff`));

type Fiche = { titre: string; description: string | null; lieu: string | null; debut: string; fin: string; asso: string | null };

const couper = (texte: string, max: number) => (texte.length > max ? `${texte.slice(0, max - 1).trimEnd()}…` : texte);
// Les polices latines n'ont pas d'émojis : on les retire plutôt que d'afficher des carrés.
const propre = (texte: string) => texte.replace(/[\p{Extended_Pictographic}‍️]/gu, "").replace(/\s+/g, " ").trim();

export async function affiche(e: Fiche, ton: Ton, entetes?: Record<string, string>) {
  const titre = couper(propre(e.titre), 90);
  const taille = titre.length > 50 ? 76 : titre.length > 24 ? 100 : 130;
  const fondBandeau = C[ton];
  const encre = ton === "moutarde" ? C.brun : C.papier;
  const description = e.description && couper(propre(e.description), 220);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.fond, color: C.brun, fontFamily: "Sauce", fontWeight: 600 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 28, padding: "72px 72px 64px", background: fondBandeau, color: encre, minHeight: 640, justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 34, textTransform: "uppercase", letterSpacing: 4 }}>{couper(propre(e.asso ?? ""), 45)}</div>
          <div style={{ display: "flex", fontSize: taille, fontWeight: 800, textTransform: "uppercase", lineHeight: 1.05, wordBreak: "break-word" }}>{titre}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", padding: "56px 72px 0" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20, padding: 40, background: C.papier, border: `4px solid ${C.brun}`, borderRadius: 32, boxShadow: `10px 10px 0 ${C.brun}` }}>
            <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>{formaterPeriode(e.debut, e.fin)}</div>
            {e.lieu && <div style={{ display: "flex", fontSize: 36 }}>{couper(propre(e.lieu), 80)}</div>}
          </div>
          {description ? <div style={{ display: "flex", fontSize: 30, lineHeight: 1.4, marginTop: 32 }}>{description}</div> : <div style={{ display: "flex" }} />}
          <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", marginTop: 24 }}>
            <Mascottes />
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      headers: entetes,
      fonts: [
        { name: "Sauce", data: await police(600), weight: 600 },
        { name: "Sauce", data: await police(800), weight: 800 },
      ],
    },
  );
}

/** Les trois mascottes de la DA (voir components/ui/Mascotte). */
function Mascottes() {
  return (
    <svg viewBox="0 0 150 120" width="250" height="200">
      {(
        [
          [5, 60, "#B9532F"],
          [53, 85, "#EDB052"],
          [101, 110, "#7C8455"],
        ] as const
      ).map(([x, h, couleur]) => (
        <g key={x}>
          <path d={`M${x} 120 V${140 - h} A20 20 0 0 1 ${x + 40} ${140 - h} V120 Z`} fill={couleur} />
          {[12, 28].map((dx) => (
            <g key={dx}>
              <circle cx={x + dx} cy={148 - h} r="6" fill="#FCF4ED" />
              <circle cx={x + dx + 1} cy={149 - h} r="3" fill="#3B2A20" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
