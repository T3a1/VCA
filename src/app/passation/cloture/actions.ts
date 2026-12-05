"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

function retour(assoId: string, params: Record<string, string>): never {
  redirect(`/passation/cloture?${new URLSearchParams({ asso: assoId, ...params })}`);
}

/** Bascule les rôles sortant/entrant, transfère les accès et clôture les passations du sortant. */
export async function cloturerPassation(formData: FormData) {
  const champ = (nom: string) => String(formData.get(nom) ?? "");
  const assoId = champ("asso");
  const sortantId = champ("sortant");
  const entrantId = champ("entrant");

  const { role } = await requireMember(assoId);
  if (role !== "bureau" && role !== "admin_espace") retour(assoId, { erreur: "droits" });
  if (!sortantId || !entrantId || sortantId === entrantId || champ("confirme") !== "on") {
    retour(assoId, { erreur: "champs" });
  }

  // Service role : un sortant qui clôture sa propre passation perd ses droits en cours de route.
  const admin = createAdminClient();
  const { data: membres, error } = await admin
    .from("membres")
    .select("user_id, role, poste")
    .eq("asso_id", assoId)
    .in("user_id", [sortantId, entrantId]);
  if (error) retour(assoId, { erreur: "enregistrement" });
  const sortant = membres!.find((m) => m.user_id === sortantId);
  const entrant = membres!.find((m) => m.user_id === entrantId);
  if (!sortant || sortant.role !== "bureau" || !entrant) retour(assoId, { erreur: "membres" });

  const maintenant = new Date().toISOString();
  const jour = maintenant.slice(0, 10);
  const verifier = <T extends { error: { message: string } | null }>(r: T): T => {
    if (r.error) {
      console.error(r.error.message);
      retour(assoId, { erreur: "enregistrement" });
    }
    return r;
  };

  verifier(
    await admin
      .from("membres")
      .update({ role: "bureau", poste: sortant.poste ?? entrant.poste, mandat_debut: jour, mandat_fin: null })
      .eq("asso_id", assoId)
      .eq("user_id", entrantId),
  );

  // Même convention que /cloud/acces : le détenteur actuel est `transfere_a ?? detenteur_id`.
  const { data: acces } = verifier(
    await admin.from("acces").select("id, detenteur_id, transfere_a").eq("asso_id", assoId),
  );
  const aTransferer = (acces ?? []).filter((a) => (a.transfere_a ?? a.detenteur_id) === sortantId);
  if (aTransferer.length > 0) {
    verifier(
      await admin
        .from("acces")
        .update({ detenteur_id: sortantId, transfere_a: entrantId, transfere_le: maintenant })
        .in("id", aTransferer.map((a) => a.id)),
    );
  }

  verifier(
    await admin
      .from("passations")
      .update({ statut: "terminee", entrant_id: entrantId, cloturee_le: maintenant })
      .eq("asso_id", assoId)
      .eq("sortant_id", sortantId)
      .eq("statut", "en_cours"),
  );

  // En dernier : tant que le sortant est au bureau, une clôture interrompue peut être relancée.
  verifier(
    await admin
      .from("membres")
      .update({ role: "ancien", mandat_fin: jour })
      .eq("asso_id", assoId)
      .eq("user_id", sortantId),
  );

  revalidatePath("/", "layout");
  retour(assoId, { ok: String(aTransferer.length), sortant: sortantId, entrant: entrantId });
}
