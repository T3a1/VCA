import type { ReactNode } from "react";
import { Bulle } from "@/components/bulle/Bulle";
import { Palette } from "@/app/recherche/Palette";
import { AppLayout } from "@/components/ui";
import { VisiteGuidee } from "@/components/visite/VisiteGuidee";
import { getContexte } from "@/lib/espaces";
import { navigation } from "@/lib/modules";
import { modulesInstalles } from "@/lib/modules/installes";
import { Entete } from "./Entete";

/** Rôle effectif dans l'asso active : admin d'espace s'il l'est pour son espace, sinon son rôle dans l'asso. */
function roleActif(
  membres: { asso_id: string | null; espace_id: string | null; role: string }[],
  active: { id: string; espace_id: string },
) {
  if (membres.some((m) => m.role === "admin_espace" && m.espace_id === active.espace_id)) return "admin_espace";
  return membres.find((m) => m.asso_id === active.id)?.role ?? "membre";
}

/** Cadre des pages connectées : navigation filtrée par rôle et modules installés, et en-tête. Serveur seulement. */
export async function Cadre({ children }: { children: ReactNode }) {
  const { active, membres } = await getContexte();
  let installes: string[] | null = null;
  if (active) {
    try {
      // Aucun module enregistré (démo, table absente) : tout reste visible.
      const choisis = await modulesInstalles(active.id);
      installes = choisis && choisis.length > 0 ? choisis : null;
    } catch {
      installes = null;
    }
  }
  const groupes = navigation(active ? roleActif(membres, active) : "membre", installes);
  return (
    <AppLayout groupes={groupes} entete={<Entete />}>
      <Palette />
      <VisiteGuidee />
      {groupes.some((g) => g.liens.some((l) => l.href === "/assistant")) && <Bulle />}
      {children}
    </AppLayout>
  );
}
