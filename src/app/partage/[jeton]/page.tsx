import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge, Card, Titre } from "@/components/ui";
import { secretPartage, verifierJeton } from "@/lib/partage";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Document partagé", robots: { index: false, follow: false } };

type Props = { params: Promise<{ jeton: string }> };

/** Lecture seule, sans compte : le jeton signé tient lieu de droit d'accès. Texte masqué uniquement. */
export default async function PagePartage({ params }: Props) {
  const { jeton } = await params;
  let secret: string;
  try {
    secret = secretPartage();
  } catch {
    notFound();
  }
  const lu = verifierJeton(decodeURIComponent(jeton), secret);
  if (!lu) notFound();

  const { data: doc } = await createAdminClient()
    .from("documents")
    .select("titre, contenu, masked_count, assos(nom)")
    .eq("id", lu.docId)
    .is("supprime_le", null)
    .maybeSingle();
  if (!doc) notFound();

  const asso = Array.isArray(doc.assos) ? doc.assos[0]?.nom : (doc.assos as { nom: string } | null)?.nom;
  const expire = new Date(lu.exp * 1000).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-6">
      {asso && <Badge ton="moutarde" className="self-start">{asso}</Badge>}
      <Titre icone="document">{doc.titre}</Titre>
      <p className="text-sm">
        Document partagé en lecture seule, lien valable jusqu&apos;au {expire}.
        {doc.masked_count > 0 && ` ${doc.masked_count} élément(s) sensible(s) masqué(s).`}
      </p>
      <Card ombre>
        {doc.contenu ? (
          <p className="break-words whitespace-pre-wrap">{doc.contenu}</p>
        ) : (
          <p>Aucun texte lisible dans ce fichier.</p>
        )}
      </Card>
    </main>
  );
}
