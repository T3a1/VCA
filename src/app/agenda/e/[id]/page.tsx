import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Mascotte, Titre } from "@/components/ui";
import { formaterPeriode } from "@/app/(app)/evenements/dates";
import { lireEvenementPublic } from "../../public";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await lireEvenementPublic((await params).id);
  if (!e) return { title: "Événement introuvable" };
  const description = [formaterPeriode(e.debut, e.fin), e.lieu].filter(Boolean).join(" · ");
  return { title: e.titre, description, openGraph: { title: e.titre, description, type: "website" } };
}

export default async function PagePublique({ params }: Props) {
  const { id } = await params;
  const e = await lireEvenementPublic(id);
  if (!e) notFound();

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      {e.asso && <Badge ton="moutarde" className="self-start">{e.asso}</Badge>}
      <Titre>{e.titre}</Titre>
      <Card ombre className="flex flex-col gap-3">
        <p>
          <strong>Quand :</strong> {formaterPeriode(e.debut, e.fin)}
        </p>
        {e.lieu && (
          <p>
            <strong>Où :</strong> {e.lieu}
          </p>
        )}
        {e.description && <p className="whitespace-pre-line break-words">{e.description}</p>}
      </Card>
      {Date.parse(e.fin) <= Date.now() && <p className="font-semibold">Cet événement est terminé.</p>}
      {e.inscriptions && (
        <Link href={`/inscription/e/${id}`} className="self-start rounded-bouton border border-trait bg-terracotta px-4 py-2 font-semibold text-papier">
          S&apos;inscrire
        </Link>
      )}
      <Mascotte className="h-24 self-center" />
    </main>
  );
}
