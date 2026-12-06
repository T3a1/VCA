import { NextResponse } from "next/server";
import { genererIcs, SLUG_ESPACE, type EvenementPublic } from "@/lib/ics";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX = 500;
const MARGE_MS = 7 * 24 * 3600 * 1000; // garde la dernière semaine, pour les agendas déjà abonnés

type Ligne = { evenements: Omit<EvenementPublic, "asso"> & { assos: { nom: string } | { nom: string }[] | null } | null };

const reponse = (corps: BodyInit, type: string, status = 200) =>
  new Response(corps, {
    status,
    headers: {
      "Content-Type": type,
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
const erreur = (message: string, status: number) =>
  NextResponse.json({ erreur: message }, { status, headers: { "Access-Control-Allow-Origin": "*" } });

/**
 * Événements publiés par le bureau (table evenement_publics) d'un espace : `?espace=<slug>`, JSON par défaut,
 * `&format=ics` pour s'abonner depuis un agenda. Public, sans session : rien d'autre que les événements publics.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const slug = params.get("espace")?.trim().toLowerCase() ?? "";
  if (!SLUG_ESPACE.test(slug)) return erreur("Paramètre « espace » manquant ou invalide : ajoute ?espace=<slug de ton espace>.", 400);
  const format = params.get("format") ?? "json";
  if (format !== "json" && format !== "ics") return erreur("Format inconnu : utilise json ou ics.", 400);

  let evenements: EvenementPublic[] = [];
  let nomEspace = "AssoHUB";
  try {
    const admin = createAdminClient();
    const { data: espace, error: errEspace } = await admin.from("espaces").select("id, nom").eq("slug", slug).maybeSingle();
    if (errEspace) throw errEspace;
    if (!espace) return erreur("Espace introuvable.", 404);
    nomEspace = espace.nom ?? nomEspace;

    const depuis = new Date(Date.now() - MARGE_MS).toISOString();
    const { data, error } = await admin
      .from("evenement_publics")
      .select("evenements!inner(id, titre, description, lieu, debut, fin, espace_id, assos!evenements_asso_id_fkey(nom))")
      .eq("evenements.espace_id", espace.id)
      .gte("evenements.fin", depuis)
      .order("debut", { referencedTable: "evenements", ascending: true })
      .limit(MAX);
    if (error && !schemaAbsent(error)) throw error;
    evenements = ((data ?? []) as unknown as Ligne[]).flatMap((l) => {
      const e = l.evenements;
      if (!e) return [];
      const asso = [e.assos].flat()[0]?.nom ?? null;
      return [{ id: e.id, titre: e.titre, description: e.description, lieu: e.lieu, debut: e.debut, fin: e.fin, asso }];
    });
  } catch (e) {
    console.error(`api/public/evenements: ${e instanceof Error ? e.message : JSON.stringify(e)}`);
    return erreur("Service indisponible, réessaie dans un instant.", 503);
  }

  evenements.sort((a, b) => a.debut.localeCompare(b.debut));
  if (format === "ics") return reponse(genererIcs(evenements, nomEspace), "text/calendar; charset=utf-8");
  return reponse(JSON.stringify({ espace: slug, evenements }), "application/json; charset=utf-8");
}
