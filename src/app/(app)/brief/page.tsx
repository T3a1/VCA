import { sansMarkdown } from "@/lib/texte";
import Link from "next/link";
import { Alerte, Card, EtatVide, Onglets, Titre } from "@/components/ui";
import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { ONGLETS_PASSATION } from "../passation/onglets";
import { collecterDonnees, synthese } from "./donnees";

export default async function Brief() {
  const asso = await getAssoActive();
  const m = await requireMember(asso?.id);
  if (!m.assoId) {
    return (
      <>
        <Titre icone="fleche">Brief du nouveau bureau</Titre>
        <Onglets onglets={ONGLETS_PASSATION} actif="/brief" label="Passation" />
        <EtatVide action={<Link href="/espaces" className="font-semibold text-terracotta underline">Changer d&apos;asso</Link>}>
          Choisis d&apos;abord une asso.
        </EtatVide>
      </>
    );
  }
  const donnees = await collecterDonnees(m.assoId, asso?.nom ?? "l'asso");
  let texte = "";
  let erreur = "";
  try {
    texte = await synthese(m.assoId, donnees);
  } catch (e) {
    erreur = e instanceof QuotaError ? MESSAGE_QUOTA : "La synthèse IA est indisponible, voici les faits bruts.";
  }
  const blocs = [
    { titre: "Échéances à venir", faits: donnees.echeances },
    { titre: "Événements à venir", faits: donnees.evenements },
    { titre: "Accès à transmettre", faits: donnees.acces },
    { titre: "Passations en cours", faits: donnees.passations },
  ];
  const fr = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

  return (
    <>
      <Titre icone="fleche" sousTitre="L'essentiel à savoir pour bien démarrer le mandat.">
        Brief du nouveau bureau
      </Titre>
      <Onglets onglets={ONGLETS_PASSATION} actif="/brief" label="Passation" />
      <div className="flex max-w-4xl flex-col gap-6">
        {texte && (
          <Card ombre>
            <p className="whitespace-pre-wrap">{sansMarkdown(texte)}</p>
          </Card>
        )}
        {erreur && <Alerte ton="erreur">{erreur}</Alerte>}
        <div className="grid gap-6 md:grid-cols-2">
          {blocs.map((b) => (
            <Card key={b.titre}>
              <h2 className="mb-2 text-xl">{b.titre}</h2>
              {b.faits.length === 0 ? (
                <p className="text-brun/70">Rien pour l'instant.</p>
              ) : (
                <ul className="flex flex-col gap-1 text-sm">
                  {b.faits.map((f, i) => (
                    <li key={i}>{f.date ? `${fr(f.date)} · ` : ""}{f.libelle}</li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
