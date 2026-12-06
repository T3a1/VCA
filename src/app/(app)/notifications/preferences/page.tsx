import Link from "next/link";
import { Alerte, Button, Card, Case, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { CATEGORIES } from "@/lib/notifications/categories";
import { createClient } from "@/lib/supabase/server";
import { enregistrerPreferences } from "./actions";

export default async function PagePreferences({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const membre = await requireMember();
  const { ok, erreur } = await searchParams;
  const { data, error } = await (await createClient())
    .from("preferences_notification")
    .select("masquees")
    .eq("user_id", membre.userId)
    .maybeSingle();
  if (error) console.error(`preferences: ${error.message}`);
  const masquees = data?.masquees ?? [];

  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <Link href="/notifications/centre" className="font-semibold text-terracotta">
        ← Notifications
      </Link>
      <Titre icone="cloche" sousTitre="Choisis ce qui apparaît dans ton centre et dans la cloche.">
        Préférences
      </Titre>
      {ok && <Alerte ton="succes">Tes préférences sont enregistrées.</Alerte>}
      {erreur && <Alerte ton="erreur">Les préférences n’ont pas pu être enregistrées, réessaie.</Alerte>}
      <Card ombre>
        <form action={enregistrerPreferences} className="flex flex-col items-start gap-3">
          {CATEGORIES.map((c) => (
            <Case key={c.id} name="categorie" value={c.id} defaultChecked={!masquees.includes(c.id)} className="font-semibold">
              {c.libelle}
            </Case>
          ))}
          <Button type="submit">Enregistrer</Button>
        </form>
      </Card>
    </div>
  );
}
