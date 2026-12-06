import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Badge, Card, EtatVide, Titre } from "@/components/ui";
import { getCurrentMember } from "@/lib/auth";
import { getContexte } from "@/lib/espaces";
import { annuaireBureau, lienDossier, type MandatBureau } from "@/lib/espaces/bureau";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";

const dateFr = (jour: string) => new Date(jour).toLocaleDateString("fr-FR", { timeZone: "UTC" });
const aujourdhui = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

export default async function PageBureau({ params }: { params: Promise<{ espace: string; asso: string }> }) {
  const { espace: espaceSlug, asso: assoSlug } = await params;
  const { espaces, assos } = await getContexte();
  const espace = espaces.find((e) => e.slug === espaceSlug);
  const asso = assos.find((a) => a.espace_id === espace?.id && a.slug === assoSlug);
  if (!espace || !asso) notFound();
  if (!(await getCurrentMember(asso.id))) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mandats")
    .select("id, poste, personne, debut, fin")
    .eq("asso_id", asso.id)
    .order("debut", { ascending: false })
    .limit(500);
  if (error && !schemaAbsent(error)) throw new Error(`mandats: ${error.message}`);
  const postes = annuaireBureau(error ? [] : (data as MandatBureau[]), aujourdhui());

  return (
    <>
      <Link href={`/espaces/${espace.slug}/${asso.slug}`} className="text-sm underline">
        ← {asso.nom}
      </Link>
      <div className="mt-3" />
      <Titre icone="personnes" sousTitre="Qui tient quel poste aujourd’hui, depuis quand, et qui l’a tenu avant.">
        Annuaire du bureau
      </Titre>
      {postes.length === 0 ? (
        <EtatVide>Aucun mandat enregistré pour l’instant. Le bureau les renseigne dans Passation, onglet Mandats.</EtatVide>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {postes.map((p) => (
            <li key={p.poste}>
              <Card className="flex h-full flex-col gap-3">
                <h2 className="text-xl break-words">{p.poste}</h2>
                {p.titulaires.length ? (
                  <ul className="flex flex-col gap-2">
                    {p.titulaires.map((m) => (
                      <li key={m.id} className="flex items-center gap-3">
                        <Avatar nom={m.personne} />
                        <div className="min-w-0">
                          <p className="font-semibold break-words">{m.personne}</p>
                          <p className="text-sm">depuis le {dateFr(m.debut)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-brun/70">
                    <Badge>Vacant</Badge> Personne n’est en poste.
                  </p>
                )}
                {p.anciens.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold">Anciens titulaires</p>
                    <ul className="mt-1 flex flex-col gap-1 text-sm">
                      {p.anciens.map((m) => (
                        <li key={m.id} className="flex items-center gap-2">
                          <Avatar nom={m.personne} className="size-6 text-xs" />
                          <span className="break-words">
                            {m.personne}, {dateFr(m.debut)} → {dateFr(m.fin as string)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <Link href={lienDossier(p.poste)} className="mt-auto text-sm font-semibold underline">
                  Ouvrir le dossier de passation
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
