import Link from "next/link";
import { Card, EtatVide } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { Imprimer } from "./Imprimer";

const jour = (date: string | Date) => new Date(date).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });

export default async function AttestationPage({ searchParams }: { searchParams: Promise<{ asso?: string }> }) {
  const { asso: demandee } = await searchParams;
  const active = await getAssoActive();
  const { assoId, role } = await requireMember(demandee ?? active?.id);

  if (!assoId || (role !== "bureau" && role !== "ancien")) {
    return (
      <EtatVide>L’attestation est réservée au bureau et aux anciens de l’association.</EtatVide>
    );
  }

  const supabase = await createClient();
  const [asso, acces, membres] = await Promise.all([
    supabase.from("assos").select("nom").eq("id", assoId).single(),
    supabase
      .from("acces")
      .select("id, service, detenteur_id, transfere_a, transfere_le")
      .eq("asso_id", assoId)
      .not("transfere_le", "is", null)
      .order("service"),
    supabase.from("membres").select("user_id, profiles(nom)").eq("asso_id", assoId),
  ]);
  const erreur = asso.error ?? acces.error ?? membres.error;
  if (erreur) throw new Error(`attestation: ${erreur.message}`);

  const nom = (id: string | null) => {
    const membre = membres.data!.find((m) => m.user_id === id);
    return [membre?.profiles].flat()[0]?.nom ?? "ancien membre";
  };

  return (
    <>
      <Link href={`/cloud/acces?asso=${assoId}`} className="font-semibold underline print:hidden">
        Retour aux accès
      </Link>
      {/* <h1> et non <Titre> : la feuille d'impression masque les <header>, et le titre doit figurer sur le papier. */}
      <h1 className="mt-2 text-3xl md:text-4xl">Attestation de transfert des accès</h1>
      <p className="mt-2">
        {asso.data!.nom} · établie le {jour(new Date())}
      </p>

      {acces.data!.length === 0 ? (
        <EtatVide>Aucun accès transféré pour le moment.</EtatVide>
      ) : (
        <>
          <Card className="mt-6 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className="p-2">Service</th>
                  <th className="p-2">Transmis par</th>
                  <th className="p-2">Reçu par</th>
                  <th className="p-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {acces.data!.map((a) => (
                  <tr key={a.id} className="border-t border-sable">
                    <td className="p-2 font-semibold break-words">{a.service}</td>
                    <td className="p-2">{nom(a.detenteur_id)}</td>
                    <td className="p-2">{nom(a.transfere_a)}</td>
                    <td className="p-2">{jour(a.transfere_le!)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <p className="mt-4 text-sm">Aucun mot de passe ne figure dans ce document.</p>
          <div className="mt-10 grid grid-cols-2 gap-8">
            <p className="border-t border-trait pt-2">Signature du bureau sortant</p>
            <p className="border-t border-trait pt-2">Signature du bureau entrant</p>
          </div>
          <div className="mt-6 print:hidden">
            <Imprimer />
          </div>
        </>
      )}
    </>
  );
}
