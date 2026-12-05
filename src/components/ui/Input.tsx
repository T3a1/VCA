import type { InputHTMLAttributes } from "react";

export function Input({
  label,
  className = "",
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const champ = (
    <input
      id={id}
      className={`w-full rounded-bouton border border-brun bg-papier px-3 py-2 placeholder:text-brun/50 focus:outline-2 focus:outline-moutarde ${className}`}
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
