import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Mascotte, Titre } from "@/components/ui";
import { formaterPeriode } from "@/app/(app)/evenements/dates";
import { urlAbonnement } from "@/lib/ics";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX = 20;

type Ligne = { evenements: { id: string; titre: string; lieu: string | null; debut: string; fin: string; asso_id: string } | null };

/** Vitrine publique : nom, description, événements publiés par le bureau. Rien d'autre (service role, filtré par asso). */
const lireVitrine = cache(async (id: string) => {
  if (!UUID.test(id)) return null;
  const admin = createAdminClient();
  const { data: asso, error: e1 } = await admin.from("assos").select("id, nom, description, espaces(slug)").eq("id", id).maybeSingle();
  if (e1) console.error(`asso: ${e1.message}`);
  if (!asso) return null;
  const { data, error } = await admin
    .from("evenement_publics")
    .select("evenements!inner(id, titre, lieu, debut, fin, asso_id)")
    .eq("evenements.asso_id", asso.id)
    .gte("evenements.fin", new Date().toISOString())
    .order("debut", { referencedTable: "evenements", ascending: true })
    .limit(MAX);
  if (error && !schemaAbsent(error)) console.error(`asso: ${error.message}`);
  const evenements = ((data ?? []) as unknown as Ligne[]).flatMap((l) => (l.evenements ? [l.evenements] : []));
  if (evenements.length === 0) return null;
  const espace = [asso.espaces].flat()[0] as { slug: string } | null | undefined;
  return { nom: asso.nom as string, description: (asso.description as string | null) ?? null, espace: espace?.slug ?? null, evenements };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = await lireVitrine((await params).id);
  if (!v) return { title: "Asso introuvable" };
  const description = v.description?.slice(0, 160) || `Les prochains événements de ${v.nom}.`;
  return { title: v.nom, description, openGraph: { title: v.nom, description, type: "website" } };
}

export default async function VitrineAsso({ params }: Props) {
  const v = await lireVitrine((await params).id);
  if (!v) notFound();

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <Badge ton="moutarde" className="self-start">Vitrine</Badge>
      <Titre>{v.nom}</Titre>
      {v.description && <p className="whitespace-pre-line break-words">{v.description}</p>}
      <h2 className="text-2xl">Prochains événements</h2>
      <ul className="flex flex-col gap-3">
        {v.evenements.map((e) => (
          <li key={e.id}>
            <Link href={`/agenda/e/${e.id}`} className="block">
              <Card className="flex flex-col gap-1">
                <strong className="break-words">{e.titre}</strong>
                <span className="text-sm">{formaterPeriode(e.debut, e.fin)}</span>
                {e.lieu && <span className="text-sm break-words">{e.lieu}</span>}
              </Card>
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Link href="/connexion" className="rounded-bouton border border-trait bg-terracotta px-4 py-2 font-semibold text-papier">
          Rejoindre
        </Link>
        {v.espace && (
          <a href={urlAbonnement(v.espace)} className="rounded-bouton border border-trait bg-papier px-4 py-2 font-semibold">
            S&apos;abonner à l&apos;agenda (ICS)
          </a>
        )}
      </div>
      <Mascotte className="h-24 self-center" />
    </main>
  );
}
