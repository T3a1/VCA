import type { HTMLAttributes } from "react";

export function Card({
  ombre = false,
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & { ombre?: boolean }) {
  return (
    <div
      className={`entree rounded-carte border border-trait bg-papier p-4 sm:p-5 ${ombre ? "shadow-carte" : ""} ${className}`}
      {...props}
    />
  );
}
