import type { ButtonHTMLAttributes } from "react";

type Variant = "primaire" | "secondaire" | "doux";

const variants: Record<Variant, string> = {
  primaire: "bg-terracotta text-papier border-brun shadow-carte hover:brightness-110",
  secondaire: "bg-papier text-brun border-brun hover:bg-sable",
  doux: "bg-moutarde text-brun border-brun hover:brightness-105",
};

export function Button({
  variant = "primaire",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-bouton border min-h-10 px-4 py-2 font-semibold transition disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
