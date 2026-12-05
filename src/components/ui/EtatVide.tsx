import type { ReactNode } from "react";
import { Card } from "./Card";
import { Mascotte } from "./Mascotte";

/** État vide homogène : mascotte, message et action facultative. */
export function EtatVide({ children, action, className = "" }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <Card className={`flex flex-col items-center gap-3 py-8 text-center ${className}`}>
      <Mascotte className="w-20" />
      <p className="font-semibold">{children}</p>
      {action}
    </Card>
  );
}
