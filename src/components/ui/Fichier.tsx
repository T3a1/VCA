import type { InputHTMLAttributes } from "react";

/** Champ fichier stylé (même allure qu'Input), avec libellé optionnel. */
export function Fichier({
  label,
  className = "",
  id,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label?: string }) {
  const champ = (
    <input
      id={id}
      type="file"
      className={`w-full rounded-bouton border border-trait bg-papier px-3 py-2 text-sm file:mr-3 file:cursor-pointer file:rounded-bouton file:border-0 file:bg-terracotta file:px-3 file:py-1 file:font-semibold file:text-papier focus-visible:outline-3 focus-visible:outline-terracotta ${className}`}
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
