import type { HTMLAttributes } from "react";

type Ton = "terracotta" | "moutarde" | "sauge" | "sable";

const tons: Record<Ton, string> = {
  terracotta: "bg-terracotta text-papier",
  moutarde: "bg-moutarde text-brun",
  sauge: "bg-sauge text-papier",
  sable: "bg-sable text-brun",
};

export function Badge({
  ton = "sable",
  className = "",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { ton?: Ton }) {
  return (
    <span
      className={`rebond inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${tons[ton]} ${className}`}
      {...props}
    />
  );
}
