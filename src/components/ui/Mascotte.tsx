const couleurs = ["terracotta", "moutarde", "sauge"] as const;
const fills = { terracotta: "#B9532F", moutarde: "#EDB052", sauge: "#7C8455" };

/** Trois gélules de hauteurs croissantes avec deux yeux, comme dans le pitch. */
export function Mascotte({ className = "" }: { className?: string }) {
  const hauteurs = [60, 85, 110];
  return (
    <svg
      viewBox="0 0 150 120"
      className={className}
      role="img"
      aria-label="Mascottes Passation"
    >
      {hauteurs.map((h, i) => {
        const x = 5 + i * 48;
        const y = 120 - h;
        return (
          <g key={i}>
            <path
              d={`M${x} 120 V${y + 20} A20 20 0 0 1 ${x + 40} ${y + 20} V120 Z`}
              fill={fills[couleurs[i]]}
            />
            {[12, 28].map((dx) => (
              <g key={dx}>
                <circle cx={x + dx} cy={y + 28} r="6" fill="#FCF4ED" />
                <circle cx={x + dx + 1} cy={y + 29} r="3" fill="#3B2A20" />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
