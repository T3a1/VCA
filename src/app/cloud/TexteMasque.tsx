/** Texte mémorisé, éléments masqués mis en évidence. */
export function TexteMasque({ texte, tronque = false }: { texte: string; tronque?: boolean }) {
  return (
    <pre className="max-h-[70vh] shrink-0 overflow-auto font-sans text-sm font-normal break-words whitespace-pre-wrap text-brun">
      {/* La capture du split place les marqueurs aux positions impaires. */}
      {texte.split(/(\[[A-ZÀ-Ü ]+MASQUÉE?\])/).map((morceau, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-moutarde px-1 font-semibold text-brun">
            {morceau}
          </mark>
        ) : (
          morceau
        ),
      )}
      {tronque && "…"}
    </pre>
  );
}
