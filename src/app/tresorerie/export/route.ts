import { createClient } from "@/lib/supabase/server";
import { contexte } from "../acces";
import { versCsv } from "../csv";
import { somme } from "../montants";

/** Bilan CSV : une ligne par dépense, puis le prévu, le réel et le solde de chaque budget. */
export async function GET() {
  const { asso, lit } = await contexte();
  if (!lit) return new Response("La trésorerie est réservée au bureau et aux anciens.", { status: 403 });

  const supabase = await createClient();
  const [budgets, depenses] = await Promise.all([
    supabase.from("budgets").select("id, titre, montant_prevu").eq("asso_id", asso.id).order("created_at"),
    supabase
      .from("depenses")
      .select("budget_id, libelle, montant, date_depense, justificatif_path")
      .eq("asso_id", asso.id)
      .order("date_depense"),
  ]);
  const error = budgets.error ?? depenses.error;
  if (error) throw new Error(`export tresorerie: ${error.message}`);

  const titres = new Map(budgets.data!.map((b) => [b.id, b.titre as string]));
  const reel = (id: string | null) => somme(depenses.data!.filter((d) => d.budget_id === id).map((d) => d.montant));
  const horsBudget = reel(null);
  const bilan = [
    ...budgets.data!.map((b) => ({ titre: b.titre as string, prevu: Number(b.montant_prevu), reel: reel(b.id) })),
    ...(horsBudget ? [{ titre: "Hors budget", prevu: 0, reel: horsBudget }] : []),
  ];

  const csv = versCsv([
    ["Date", "Budget", "Libellé", "Montant", "Justificatif"],
    ...depenses.data!.map((d) => [
      d.date_depense as string,
      titres.get(d.budget_id) ?? "Hors budget",
      d.libelle as string,
      { montant: d.montant },
      d.justificatif_path ? "oui" : "non",
    ]),
    [],
    ["Bilan par budget", "Prévu", "Réel", "Solde"],
    ...bilan.map((b) => [b.titre, { montant: b.prevu }, { montant: b.reel }, { montant: somme([b.prevu, -b.reel]) }]),
  ]);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="bilan-tresorerie.csv"',
      "Cache-Control": "no-store",
    },
  });
}
