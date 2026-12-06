import type { ReactNode } from "react";
import { Mascotte } from "@/components/ui";

const PUCES = [
  { barre: "border-terracotta", texte: "Fiches de poste, décisions et contacts restent dans l'asso." },
  { barre: "border-moutarde", texte: "Ton successeur retrouve le contexte dès son premier jour." },
  { barre: "border-sauge", texte: "L'assistant répond d'après tes documents, avec ses sources." },
] as const;

/** Cadre commun des pages d'entrée : panneau de marque à gauche, contenu à droite (connexion, oubli, invitation). */
export function Coquille({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-[5fr_7fr]">
      <aside className="flex flex-col gap-6 border-b border-trait bg-sable px-6 py-5 text-brun md:border-r md:border-b-0 md:sticky md:top-0 md:h-screen md:justify-between md:overflow-y-auto md:px-10 md:py-10">
        <p className="font-titre text-3xl font-bold leading-none text-terracotta md:text-4xl">AssoHUB</p>
        <div className="flex flex-col gap-8">
          <p className="max-w-md font-titre text-2xl font-bold leading-tight md:text-4xl md:leading-[1.1] lg:text-5xl">
            La mémoire de ton asso, <span className="surligne">transmise</span> d&apos;un bureau à l&apos;autre
          </p>
          <ul className="hidden max-w-sm flex-col gap-4 md:flex">
            {PUCES.map((p) => (
              <li key={p.texte} className={`border-l-[6px] pl-4 leading-snug ${p.barre}`}>
                {p.texte}
              </li>
            ))}
          </ul>
        </div>
        <div aria-hidden="true" className="hidden justify-end md:flex">
          <Mascotte className="w-32 lg:w-40" />
        </div>
      </aside>
      <main id="contenu" className="flex flex-col justify-center px-6 py-8 md:px-12 md:py-10">
        <div className="apparition mx-auto flex w-full max-w-xl flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
