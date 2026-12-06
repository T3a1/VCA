import Link from "next/link";
import { notFound } from "next/navigation";
import { Alerte, Titre } from "@/components/ui";
import { getCurrentMember } from "@/lib/auth";
import { masquerWebhook, webhookAsso } from "@/lib/discord";
import { getContexte } from "@/lib/espaces";
import { createClient } from "@/lib/supabase/server";
import { Parametres } from "./Parametres";

export default async function PageParametres({ params }: { params: Promise<{ espace: string; asso: string }> }) {
  const { espace: espaceSlug, asso: assoSlug } = await params;
  const { espaces, assos } = await getContexte();
  const espace = espaces.find((e) => e.slug === espaceSlug);
  const asso = assos.find((a) => a.espace_id === espace?.id && a.slug === assoSlug);
  if (!espace || !asso) notFound();

  const retour = (
    <Link href={`/espaces/${espace.slug}/${asso.slug}`} className="text-sm underline">
      ← {asso.nom}
    </Link>
  );

  const moi = await getCurrentMember(asso.id);
  if (moi?.role !== "bureau" && moi?.role !== "admin_espace") {
    return (
      <>
        {retour}
        <div className="mt-3">
          <Alerte ton="erreur">Les paramètres sont réservés au bureau de l&apos;asso.</Alerte>
        </div>
      </>
    );
  }

  // Droits vérifiés ci-dessus : la colonne du webhook n'est lisible qu'en service role.
  const webhook = await webhookAsso(asso.id);
  const { data: details } = await (await createClient()).from("assos").select("logo_url").eq("id", asso.id).maybeSingle();

  return (
    <>
      {retour}
      <div className="mt-2">
        <Titre icone="reglage" sousTitre="Ce que tes membres voient, et où partent tes annonces.">
          Paramètres de {asso.nom}
        </Titre>
      </div>
      <Parametres
        assoId={asso.id}
        nom={asso.nom}
        description={asso.description ?? ""}
        logoUrl={details?.logo_url ?? ""}
        webhookMasque={webhook ? masquerWebhook(webhook) : null}
      />
    </>
  );
}
