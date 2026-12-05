// Résolution des imports du projet (alias @/ et extensions .ts) pour lancer le code TypeScript directement avec node.
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = fileURLToPath(new URL("../../src/", import.meta.url));

export async function resolve(spec, ctx, next) {
  const base = spec.startsWith("@/") ? SRC + spec.slice(2) : spec.startsWith(".") && ctx.parentURL ? fileURLToPath(new URL(spec, ctx.parentURL)) : null;
  if (base) for (const c of [base, `${base}.ts`, `${base}/index.ts`]) if (c.endsWith(".ts") && existsSync(c)) return next(pathToFileURL(c).href, ctx);
  if (/^next\/[a-z]+$/.test(spec)) return next(`${spec}.js`, ctx);
  return next(spec, ctx);
}
