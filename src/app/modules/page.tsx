import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, Card, Envoyer, Icone, Titre } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { CATEGORIES, type Categorie, MODULES } from "@/lib/modules";
import { modulesInstalles } from "@/lib/modules/installes";
import { installer, retirer } from "./actions";

const ERREURS: Record<string, string> = {
  droits: "Seul le bureau peut installer ou retirer un module.",
  inconnu: "Module inconnu.",
  enregistrement: "L’enregistrement a échoué, réessayez.",
};

export default async function Store({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const asso = await getAssoActive();
  if (!asso) redirect("/espaces");
  const { role } = await requireMember(asso.id);
  const installes = await modulesInstalles(asso.id);
  if (installes === null) return <Card>Le store n’est pas encore activé.</Card>;

  const gere = role === "bureau" || role === "admin_espace";
  const optionnels = MODULES.filter((m) => m.categorie !== "socle");
  const actifs = optionnels.filter((m) => installes.includes(m.id)).length;

  return (
    <div className="flex flex-col gap-6">
      <Titre icone="plus" sousTitre={`Composez l’outil de ${asso.nom} : ${actifs} module(s) installé(s) sur ${optionnels.length}.`}>
        Modules
      </Titre>
      {erreur && ERREURS[erreur] && (
        <p role="alert" className="font-semibold text-terracotta">
          {ERREURS[erreur]}
        </p>
      )}
      <p className="text-sm">
        Retirer un module le masque sans supprimer ses données. Le socle (
        {MODULES.filter((m) => m.categorie === "socle")
          .map((m) => m.nom)
          .join(", ")}
        ) est toujours actif.
      </p>

      {(Object.keys(CATEGORIES) as Categorie[])
        .filter((c) => c !== "socle")
        .map((categorie) => (
          <section key={categorie}>
            <h2 className="mb-3 text-2xl">{CATEGORIES[categorie]}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {optionnels
                .filter((m) => m.categorie === categorie)
                .map((m) => {
                  const installe = installes.includes(m.id);
                  return (
                    <li key={m.id}>
                      <Card ombre={installe} className="flex h-full flex-col gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex size-12 shrink-0 items-center justify-center rounded-carte border border-brun ${installe ? "bg-moutarde" : "bg-sable"}`}
                          >
                            <Icone nom={m.icone} className="size-6" />
                          </span>
                          <h3 className="min-w-0 flex-1 text-xl break-words">{m.nom}</h3>
                          {installe && <Badge ton="sauge">Installé</Badge>}
                        </div>
                        <p className="flex-1">{m.description}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {installe ? (
                            <Link href={m.routes[0]} className="font-semibold underline">
                              Ouvrir
                            </Link>
                          ) : (
                            <span />
                          )}
                          {gere && (
                            <form action={installe ? retirer : installer}>
                              <input type="hidden" name="module" value={m.id} />
                              <Envoyer enCours={installe ? "Retrait…" : "Installation…"}>
                                {installe ? "Retirer" : "Installer"}
                              </Envoyer>
                            </form>
                          )}
                        </div>
                      </Card>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
    </div>
  );
}
