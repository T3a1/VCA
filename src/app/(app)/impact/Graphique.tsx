import type { Indicateur, Mois } from "@/lib/impact";

const H = 120;

/** Barres mensuelles en SVG : texte alternatif et table équivalente masquée visuellement. */
export function Graphique({ indicateur, mois }: { indicateur: Indicateur; mois: Mois[] }) {
  const serie = indicateur.serie!;
  const max = Math.max(...serie, 1);
  const largeur = 24;
  const resume = `${indicateur.titre} par mois, de ${mois[0].label} à ${mois[mois.length - 1].label} : ${serie.map((v, i) => `${mois[i].label} ${v}`).join(", ")}.`;
  return (
    <div>
      <svg viewBox={`0 0 ${mois.length * largeur} ${H + 18}`} role="img" aria-label={resume} className="h-40 w-full">
        <line x1="0" x2={mois.length * largeur} y1={H} y2={H} stroke="currentColor" strokeWidth="1" />
        {serie.map((v, i) => {
          const h = (v / max) * (H - 6);
          return (
            <g key={mois[i].cle}>
              <rect x={i * largeur + 4} y={H - h} width={largeur - 8} height={h} className={i === serie.length - 1 ? "fill-terracotta" : "fill-sauge"} stroke="currentColor" strokeWidth="0.5" />
              <text x={i * largeur + largeur / 2} y={H + 11} textAnchor="middle" fontSize="6" fill="currentColor">
                {mois[i].label.replace(".", "")}
              </text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{indicateur.titre} par mois</caption>
        <thead>
          <tr>
            <th scope="col">Mois</th>
            <th scope="col">{indicateur.titre}</th>
          </tr>
        </thead>
        <tbody>
          {serie.map((v, i) => (
            <tr key={mois[i].cle}>
              <th scope="row">{mois[i].cle}</th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
