"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { POSTES } from "@/app/(app)/passation/postes";
import { COOKIE_ASSO, getContexte } from "@/lib/espaces";
import { slugLibre, TYPES_ASSO, TYPES_ESPACE } from "@/lib/espaces/demarrage";
import { packPour } from "@/lib/modules/packs";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const DOSSIERS = [
  { nom: "Commun", poste: null, roles_lecture: ["bureau", "ancien", "membre"] },
  { nom: "Trésorerie", poste: "tresorier", roles_lecture: ["bureau", "ancien"] },
  { nom: "Secrétariat", poste: "secretaire", roles_lecture: ["bureau", "ancien"] },
  { nom: "Événements", poste: "respo_event", roles_lecture: ["bureau", "ancien", "membre"] },
];

export async function demarrer(formData: FormData) {
  const champ = (nom: string, max = 80) => String(formData.get(nom) ?? "").trim().slice(0, max);
  const echec = (erreur: string): never => redirect(`/espaces/nouveau?erreur=${erreur}`);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const { espaces, membres } = await getContexte();

  const espaceId = champ("espace_id", 40);
  const nomEspace = champ("espace_nom");
  const typeEspace = champ("espace_type", 20);
  const nomAsso = champ("asso_nom");
  const typeAsso = champ("asso_type", 20);
  const poste = champ("poste", 20);
  if (!nomAsso || !Object.hasOwn(TYPES_ASSO, typeAsso) || !Object.hasOwn(POSTES, poste)) echec("champs");

  // Ajouter une asso à un espace existant est réservé à son admin.
  const existant = espaces.find((e) => e.id === espaceId);
  if (espaceId) {
    if (!existant || !membres.some((m) => m.role === "admin_espace" && m.espace_id === espaceId)) echec("droits");
  } else if (!nomEspace || !Object.hasOwn(TYPES_ESPACE, typeEspace)) {
    echec("champs");
  }

  // Service role : la RLS n'autorise pas à créer son premier espace. Droits vérifiés ci-dessus.
  const admin = createAdminClient();
  let espace: { id: string; slug: string } | null = existant ?? null;
  let assoId: string | null = null;
  let slugAsso = "";
  let reussi = false;
  try {
    if (!espace) {
      const { data: pris, error: e1 } = await admin.from("espaces").select("slug");
      if (e1) throw e1;
      const slug = slugLibre(nomEspace, pris.map((p) => p.slug), "espace");
      const { data, error } = await admin
        .from("espaces")
        .insert({ nom: nomEspace, slug, type: typeEspace })
        .select("id, slug")
        .single();
      if (error) throw error;
      espace = data as { id: string; slug: string };
    }
    const { data: prises, error: e2 } = await admin.from("assos").select("slug").eq("espace_id", espace.id);
    if (e2) throw e2;
    slugAsso = slugLibre(nomAsso, prises.map((p) => p.slug), "asso");
    const { data: asso, error: e3 } = await admin
      .from("assos")
      .insert({
        espace_id: espace.id,
        nom: nomAsso,
        slug: slugAsso,
        type: typeAsso,
        description: champ("asso_description", 300) || null,
      })
      .select("id")
      .single();
    if (e3) throw e3;
    assoId = asso.id as string;

    const moi = { user_id: user.id, espace_id: espace.id };
    const appartenances = [{ ...moi, asso_id: assoId as string | null, role: "bureau", poste: poste as string | null }];
    if (!existant) appartenances.push({ ...moi, asso_id: null, role: "admin_espace", poste: null });
    const { error: e4 } = await admin.from("membres").insert(appartenances);
    if (e4) throw e4;
    const { error: e5 } = await admin.from("dossiers").insert(DOSSIERS.map((d) => ({ ...d, asso_id: assoId })));
    if (e5) throw e5;
    // Pack de modules du type d'asso ; table absente (migration non appliquée) = tout reste visible, on ignore.
    const { error: e6 } = await admin
      .from("asso_modules")
      .insert(packPour(typeAsso).map((module_id) => ({ asso_id: assoId, module_id })));
    if (e6 && e6.code !== "PGRST205" && e6.code !== "42P01") throw e6;
    reussi = true;
  } catch (cause) {
    console.error("demarrage", cause);
    // Annule ce qui vient d'être créé (les suppressions descendent en cascade).
    if (!existant && espace) await admin.from("espaces").delete().eq("id", espace.id);
    else if (assoId) await admin.from("assos").delete().eq("id", assoId);
  }
  if (!reussi || !espace || !assoId) echec("enregistrement");

  (await cookies()).set(COOKIE_ASSO, assoId!, { httpOnly: true, sameSite: "lax", path: "/" });
  redirect(`/espaces/${espace!.slug}/${slugAsso}?demarrage=1`);
}
