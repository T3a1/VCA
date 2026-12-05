export type LigneDiff = { type: "=" | "+" | "-"; texte: string };

/** Différence ligne à ligne (plus longue sous-suite commune) entre l'ancienne et la nouvelle version. */
export function diffLignes(ancien: string, nouveau: string): LigneDiff[] {
  const a = ancien.split("\n");
  const b = nouveau.split("\n");
  const lcs: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const out: LigneDiff[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) out.push({ type: "=", texte: a[i++] }), j++;
    else if (lcs[i + 1][j] >= lcs[i][j + 1]) out.push({ type: "-", texte: a[i++] });
    else out.push({ type: "+", texte: b[j++] });
  }
  while (i < a.length) out.push({ type: "-", texte: a[i++] });
  while (j < b.length) out.push({ type: "+", texte: b[j++] });
  return out;
}
