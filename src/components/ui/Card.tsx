import type { HTMLAttributes } from "react";

export function Card({
  ombre = false,
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & { ombre?: boolean }) {
  return (
    <div
      className={`rounded-carte border border-trait bg-papier p-5 ${ombre ? "shadow-carte" : ""} ${className}`}
      {...props}
    />
  );
}
