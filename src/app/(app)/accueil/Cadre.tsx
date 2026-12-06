import type { ReactNode } from "react";
import { Bulle } from "@/components/bulle/Bulle";
import { Panneau } from "@/app/(app)/notifications/Panneau";
import { Palette } from "@/app/(app)/recherche/Palette";
import { AppLayout } from "@/components/ui";
import { VisiteGuidee } from "@/components/visite/VisiteGuidee";
import { traduire } from "@/i18n";
import { langue } from "@/i18n/serveur";
import { getContexte } from "@/lib/espaces";
import { MODULES, navigation } from "@/lib/modules";
import { modulesInstalles } from "@/lib/modules/installes";
import { Entete } from "./Entete";
import { GardeModule } from "./GardeModule";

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
      // null (table absente) : tout reste visible ; une liste vide est une base vide.
      installes = await modulesInstalles(active.id);
    } catch {
      installes = null;
    }
  }
  const role = active ? roleActif(membres, active) : "membre";
  const lang = await langue();
  const groupes = navigation(role, installes).map((g) => ({
    titre: g.titre ? traduire(g.titre, lang) : g.titre,
    liens: g.liens.map((l) => ({ ...l, label: traduire(l.label, lang) })),
  }));
  // Modules non installés : leurs pages affichent une invitation à les activer.
  const bloques = installes
    ? MODULES.filter((m) => m.categorie !== "socle" && !installes.includes(m.id)).map(({ id, nom, description, icone, routes }) => ({ id, nom, description, icone, routes }))
    : [];
  const masques = groupes.flatMap((g) => g.liens.filter((l) => l.masque).flatMap((l) => [l.href, ...(l.aussi ?? [])]));
  return (
    <AppLayout groupes={groupes} entete={<Entete />} lang={lang}>
      <Palette masques={masques} />
      <Panneau />
      <VisiteGuidee />
      {groupes.some((g) => g.liens.some((l) => l.href === "/assistant")) && <Bulle />}
      <GardeModule bloques={bloques} gere={role === "bureau" || role === "admin_espace"}>
        {children}
      </GardeModule>
    </AppLayout>
  );
}
