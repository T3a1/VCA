import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Titre } from "@/components/ui";
import { getCurrentMember } from "@/lib/auth";
import { getContexte } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { Membres } from "../../Membres";
import { PremiersPas } from "../../PremiersPas";
import { TableauDeBord } from "../../TableauDeBord";

export default async function PageAsso({
  params,
  searchParams,
}: {
  params: Promise<{ espace: string; asso: string }>;
  searchParams: Promise<{ demarrage?: string }>;
}) {
  const { demarrage } = await searchParams;
  const { espace: espaceSlug, asso: assoSlug } = await params;
  const { espaces, assos } = await getContexte();
  const espace = espaces.find((e) => e.slug === espaceSlug);
  const asso = assos.find((a) => a.espace_id === espace?.id && a.slug === assoSlug);
  if (!espace || !asso) notFound();

  const moi = await getCurrentMember(asso.id);
  const supabase = await createClient();
  const { data: membres, error } = await supabase
    .from("membres")
    .select("id, role, poste, profiles(nom)")
    .eq("asso_id", asso.id)
    .order("created_at");
  if (error) throw new Error(`membres: ${error.message}`);

  return (
    <>
      <Link href={`/espaces/${espace.slug}`} className="text-sm underline">
        ← {espace.nom}
      </Link>
      {(moi?.role === "bureau" || moi?.role === "admin_espace") && (
        <Link href={`/espaces/${espace.slug}/${asso.slug}/parametres`} className="ml-3 text-sm underline">
          Paramètres
        </Link>
      )}
      <Link href={`/espaces/${espace.slug}/${asso.slug}/bureau`} className="ml-3 text-sm underline">
        Annuaire du bureau
      </Link>
      <Link href={`/asso/${asso.id}`} className="ml-3 text-sm underline">
        Voir la vitrine publique
      </Link>
      <Titre>{asso.nom}</Titre>
      <p className="mt-3">
        <Badge>{asso.type}</Badge> {asso.description}
      </p>
      {demarrage && <PremiersPas />}
      <TableauDeBord assoId={asso.id} />
      <h2 className="mt-8 text-2xl">Membres</h2>
      <Membres
        assoId={asso.id}
        gere={moi?.role === "bureau" || moi?.role === "admin_espace"}
        membres={membres.map((m) => ({
          id: m.id,
          role: m.role,
          poste: m.poste,
          nom: (m.profiles as unknown as { nom: string } | null)?.nom ?? "",
        }))}
      />
    </>
  );
}
