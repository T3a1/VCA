import type { TextareaHTMLAttributes } from "react";

export function ZoneTexte({
  label,
  className = "",
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  const champ = (
    <textarea
      id={id}
      className={`w-full rounded-bouton border border-trait bg-papier px-3 py-2 placeholder:text-brun/70 focus-visible:outline-3 focus-visible:outline-terracotta ${className}`}
      {...props}
    />
  );
  if (!label) return champ;
  return (
    <label htmlFor={id} className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      {champ}
    </label>
  );
}
