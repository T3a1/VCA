"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { masquer } from "@/lib/cloud/masking";
import { createClient } from "@/lib/supabase/server";

function retour(assoId: string, erreur?: string): never {
  const params = new URLSearchParams({ asso: assoId });
  if (erreur) params.set("erreur", erreur);
  revalidatePath("/cloud/acces");
  redirect(`/cloud/acces?${params}`);
}

async function requireBureau(assoId: string) {
  const membre = await requireMember(assoId);
  if (membre.role !== "bureau") retour(assoId, "droits");
}

export async function ajouterAcces(formData: FormData) {
  const assoId = String(formData.get("asso"));
  await requireBureau(assoId);

  const champ = (nom: string) => String(formData.get(nom) ?? "").trim() || null;
  const service = champ("service");
  if (!service) retour(assoId);

  // Un accès décrit QUI détient quoi : tout ce qui ressemble à un secret est refusé.
  const { rapport } = masquer([service, champ("description"), champ("url")].join("\n"));
  if (rapport.secret || rapport.mot_de_passe) retour(assoId, "secret");

  const supabase = await createClient();
  const { error } = await supabase.from("acces").insert({
    asso_id: assoId,
    service,
    description: champ("description"),
    url: champ("url"),
    poste: champ("poste"),
    detenteur_id: champ("detenteur"),
  });
  if (error) retour(assoId, "enregistrement");
  retour(assoId);
}

export async function transfererAcces(formData: FormData) {
  const assoId = String(formData.get("asso"));
  await requireBureau(assoId);
  const accesId = String(formData.get("acces"));
  const nouveau = String(formData.get("nouveau") ?? "");

  const supabase = await createClient();
  const [{ data: destinataire }, { data: acces }] = await Promise.all([
    supabase
      .from("membres")
      .select("user_id")
      .eq("asso_id", assoId)
      .eq("user_id", nouveau)
      .eq("role", "bureau")
      .maybeSingle(),
    supabase.from("acces").select("detenteur_id, transfere_a").eq("id", accesId).eq("asso_id", assoId).maybeSingle(),
  ]);
  if (!destinataire || !acces) retour(assoId, "droits");

  const actuel = acces.transfere_a ?? acces.detenteur_id;
  if (actuel === nouveau) retour(assoId);

  // `detenteur_id` garde le sortant, `transfere_a` devient le détenteur actuel.
  const { error } = await supabase
    .from("acces")
    .update({ detenteur_id: actuel, transfere_a: nouveau, transfere_le: new Date().toISOString() })
    .eq("id", accesId)
    .eq("asso_id", assoId);
  if (error) retour(assoId, "enregistrement");
  retour(assoId);
}
