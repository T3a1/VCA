import { Alerte, Badge, Button, Card, EtatVide, Input, Titre } from "@/components/ui";
import { euros } from "@/lib/billetterie";
import { formaterPeriode } from "@/app/(app)/evenements/dates";
import { lireInscriptionPublique } from "../../public";
import { headers } from "next/headers";
import { CODE, lienPointage, qrCode } from "../../billet";
import { sInscrire } from "./actions";

const MESSAGES: Record<string, { ton: "succes" | "erreur" | "info"; texte: string }> = {
  ok: { ton: "succes", texte: "Ton inscription est enregistrée." },
  tarif: { ton: "erreur", texte: "Choisis un tarif." },
  tarif_complet: { ton: "info", texte: "Ce tarif est complet : choisis-en un autre." },
  complet: { ton: "info", texte: "L’événement est complet." },
  fermees: { ton: "info", texte: "Les inscriptions sont fermées." },
  saisie: { ton: "erreur", texte: "Indique ton nom et une adresse email valide." },
  erreur: { ton: "erreur", texte: "L’inscription a échoué, réessaie dans un instant." },
};

export const metadata = { title: "Inscription" };

export default async function PageInscription({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ etat?: string; billet?: string }>;
}) {
  const { id } = await params;
  const { etat, billet } = await searchParams;
  const infos = await lireInscriptionPublique(id);
  let qr: string | null = null;
  if (etat === "ok" && billet && CODE.test(billet)) {
    const h = await headers();
    qr = await qrCode(lienPointage(`${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`, id, billet)).catch(() => null);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-5 px-5 py-10">
      {!infos ? (
        <EtatVide>Les inscriptions ne sont pas ouvertes pour cet événement.</EtatVide>
      ) : (
        <>
          <div className="flex flex-col items-start gap-2">
            {infos.evenement.assos && <Badge ton="moutarde">{infos.evenement.assos.nom}</Badge>}
            <Titre
              sousTitre={
                <>
                  {formaterPeriode(infos.evenement.debut, infos.evenement.fin)}
                  {infos.evenement.lieu && ` · ${infos.evenement.lieu}`}
                </>
              }
            >
              {infos.evenement.titre}
            </Titre>
            {infos.restantes !== null && (
              <Badge ton={infos.restantes ? "sauge" : "terracotta"}>
                {infos.restantes ? `${infos.restantes} place(s) restante(s)` : "Complet"}
              </Badge>
            )}
          </div>
          {infos.evenement.description && <p className="whitespace-pre-line">{infos.evenement.description}</p>}
          {etat && MESSAGES[etat] && <Alerte ton={MESSAGES[etat].ton}>{MESSAGES[etat].texte}</Alerte>}
          {qr && (
            <Card ombre className="flex flex-col items-center gap-2">
              <h2 className="text-2xl">Ton billet</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR code de ton billet" width={240} height={240} />
              <p className="text-center text-sm">Garde cette page ou fais une capture d’écran : le bureau scannera ce code à l’entrée.</p>
            </Card>
          )}
          {etat !== "ok" && infos.restantes !== 0 && (
            <Card ombre>
              <form action={sInscrire.bind(null, id)} className="flex flex-col gap-4">
                <Input id="nom" name="nom" label="Nom et prénom" maxLength={100} required />
                <Input id="email" name="email" label="Email" type="email" maxLength={200} required />
                {infos.tarifs.length > 0 && (
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-1 font-semibold">Tarif</legend>
                    {infos.tarifs.map((t, i) => (
                      <label key={t.id} className={`flex items-center gap-2 rounded-bouton border border-trait p-2 ${t.restantes === 0 ? "opacity-50" : ""}`}>
                        <input type="radio" name="tarif" value={t.id} required defaultChecked={i === 0 && t.restantes !== 0} disabled={t.restantes === 0} />
                        <span className="flex-1">{t.nom}</span>
                        <strong>{t.prix === 0 ? "Gratuit" : euros(t.prix)}</strong>
                        {t.restantes !== null && <span className="text-sm">{t.restantes === 0 ? "complet" : `${t.restantes} place(s)`}</span>}
                      </label>
                    ))}
                    <p className="text-sm">Le règlement se fait avec le bureau, sur place.</p>
                  </fieldset>
                )}
                <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                <p className="text-sm">Ton nom et ton email sont transmis au bureau de l’association pour gérer cet événement.</p>
                <Button type="submit" className="self-start">S’inscrire</Button>
              </form>
            </Card>
          )}
        </>
      )}
    </main>
  );
}
