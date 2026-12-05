"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ASSO, getContexte } from "./index";
import { pageApresChangement } from "./retour";

export async function choisirAsso(formData: FormData) {
  const { mesAssos, espaces } = await getContexte();
  const asso = mesAssos.find((a) => a.id === formData.get("asso"));
  if (!asso) redirect("/accueil");

  (await cookies()).set(COOKIE_ASSO, asso.id, { httpOnly: true, sameSite: "lax", path: "/" });
  const espace = espaces.find((e) => e.id === asso.espace_id)!;
  redirect(pageApresChangement((await headers()).get("referer")) ?? `/espaces/${espace.slug}/${asso.slug}`);
}
