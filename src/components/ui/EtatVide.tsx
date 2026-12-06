import type { ReactNode } from "react";
import { langue } from "@/i18n/serveur";
import { traduire } from "@/i18n";
import { Card } from "./Card";
import { Mascotte } from "./Mascotte";

/** État vide homogène : mascotte, message et action facultative. */
export async function EtatVide({ children, action, className = "" }: { children: ReactNode; action?: ReactNode; className?: string }) {
  const lang = await langue();
  return (
    <Card className={`flex flex-col items-center gap-3 py-8 text-center ${className}`}>
      <Mascotte className="w-20" />
      <p className="font-semibold">{typeof children === "string" ? traduire(children, lang) : children}</p>
      {action}
    </Card>
  );
}
