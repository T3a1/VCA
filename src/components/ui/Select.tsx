import type { SelectHTMLAttributes } from "react";

export function Select({
  label,
  className = "",
  id,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const champ = (
    <select
      id={id}
      className={`w-full rounded-bouton border border-trait bg-papier px-3 py-2 focus-visible:outline-3 focus-visible:outline-terracotta ${className}`}
      {...props}
    >
      {children}
    </select>
  );
  if (!label) return champ;
  return (
    <label htmlFor={id} className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      {champ}
    </label>
  );
}
