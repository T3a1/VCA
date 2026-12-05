import Link from "next/link";
import { AppLayout, Badge, Button, Card } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { regenererWiki } from "./actions";
import { LIENS } from "./liens";

const CATEGORIES = [
  { cle: "procedure", label: "Procédures" },
  { cle: "contact", label: "Contacts" },
  { cle: "partenaire", label: "Partenaires" },
  { cle: "decision", label: "Décisions" },
] as const;

export default async function Wiki() {
  const membre = await requireMember();
  const supabase = await createClient();
  let requete = supabase.from("wiki_fiches").select("id, categorie, titre, genere_par_ia").order("titre");
  if (membre.assoId) requete = requete.eq("asso_id", membre.assoId);
  const { data: fiches } = await requete;

  return (
    <AppLayout liens={LIENS}>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-4xl">Wiki</h1>
        {membre.role === "bureau" && (
          <form action={regenererWiki}>
            <Button variant="doux">Générer depuis les documents</Button>
          </form>
        )}
      </div>
      {!fiches?.length && (
        <p className="text-brun/70">Aucune fiche pour l'instant. Le bureau peut les générer depuis les documents.</p>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        {CATEGORIES.map(({ cle, label }) => {
          const liste = fiches?.filter((f) => f.categorie === cle) ?? [];
          if (!liste.length) return null;
          return (
            <Card key={cle} ombre>
              <h2 className="mb-3 text-2xl">{label}</h2>
              <ul className="flex flex-col gap-2">
                {liste.map((f) => (
                  <li key={f.id} className="flex items-center gap-2">
                    <Link href={`/wiki/${f.id}`} className="font-semibold underline decoration-moutarde decoration-2">
                      {f.titre}
                    </Link>
                    {f.genere_par_ia && <Badge ton="sauge">IA</Badge>}
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </AppLayout>
  );
}
