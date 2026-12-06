import { requireMember } from "@/lib/auth";
import { versCsv, type Cellule } from "@/lib/csv";
import { getAssoActive, getContexte } from "@/lib/espaces";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { GET as bilanTresorerie } from "@/app/(app)/tresorerie/export/route";

export const dynamic = "force-dynamic";

const refus = (statut: number, message: string) => new Response(message, { status: statut });

/** Exports CSV du bureau. Les droits sont ceux des pages (la RLS reste la vraie barrière). */
export async function GET(_req: Request, { params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const asso = await getAssoActive();
  if (!asso) return refus(401, "Aucune association active.");
  const { role } = await requireMember(asso.id);
  const bureau = role === "bureau";
  const lecteur = bureau || role === "ancien";
  const supabase = await createClient();

  let nom: string;
  let lignes: Cellule[][];
  let erreur: { code?: string; message: string } | null | undefined;

  if (type === "tresorerie") {
    return bilanTresorerie();
  } else if (type === "membres") {
    if (!bureau) return refus(403, "Réservé au bureau.");
    const r = await supabase.from("membres").select("poste, role, profiles(nom)").eq("asso_id", asso.id);
    erreur = r.error;
    nom = "membres";
    lignes = [
      ["Nom", "Rôle", "Poste"],
      ...(r.data ?? []).map((m) => {
        const p = m.profiles as unknown as { nom: string } | { nom: string }[] | null;
        return [(Array.isArray(p) ? p[0]?.nom : p?.nom) ?? "", m.role, m.poste];
      }),
    ];
  } else if (type === "adhesions") {
    if (!bureau) return refus(403, "Réservé au bureau.");
    const r = await supabase.from("adherents").select("nom, email, cotisation, payee").eq("asso_id", asso.id).order("nom");
    erreur = r.error;
    nom = "adhesions";
    lignes = [["Nom", "Email", "Cotisation", "Payée"], ...(r.data ?? []).map((a) => [a.nom, a.email, Number(a.cotisation), a.payee])];
  } else if (type === "contrats") {
    if (!lecteur) return refus(403, "Réservé au bureau et aux anciens.");
    const r = await supabase
      .from("contrats")
      .select("intitule, fournisseur, echeance, preavis_jours")
      .eq("asso_id", asso.id)
      .order("echeance");
    erreur = r.error;
    nom = "contrats";
    lignes = [
      ["Intitulé", "Fournisseur", "Échéance", "Préavis (jours)"],
      ...(r.data ?? []).map((c) => [c.intitule, c.fournisseur, c.echeance, c.preavis_jours]),
    ];
  } else if (type === "materiel") {
    if (!bureau) return refus(403, "Réservé au bureau.");
    const { assos } = await getContexte();
    const voisines = assos.filter((a) => a.espace_id === asso.espace_id);
    const r = await supabase.from("materiels").select("asso_id, nom, quantite").in("asso_id", voisines.map((a) => a.id)).order("nom");
    erreur = r.error;
    nom = "materiel";
    lignes = [
      ["Matériel", "Quantité", "Association"],
      ...(r.data ?? []).map((m) => [m.nom, m.quantite, voisines.find((a) => a.id === m.asso_id)?.nom ?? ""]),
    ];
  } else {
    return refus(404, "Export inconnu.");
  }

  if (schemaAbsent(erreur)) return refus(404, "Module pas encore activé.");
  if (erreur) throw new Error(`export ${type}: ${erreur.message}`);

  return new Response(versCsv(lignes), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nom}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
