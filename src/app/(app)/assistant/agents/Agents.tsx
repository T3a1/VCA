"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, Select, ZoneTexte } from "@/components/ui";
import { AGENTS, LIBELLE_ACTION, textePost, texteMail, texteResume, validerLivrable, type ActionAgentId, type AgentId, type Livrable } from "@/lib/agents";
import { annulerBrouillon, confirmerLivrable, preparerLivrable } from "./actions";

type Etat = { etat: "attente" | "pret" | "enCours" | "fini"; id?: string | null; livrable?: Livrable; erreur?: string; message?: string; href?: string };
export type LigneJournal = { id: string; evenement_id: string | null; source: "agent" | "assistant"; action: string; statut: "brouillon" | "confirme"; contenu: Record<string, unknown>; resultat: string | null; href: string | null; created_at: string };

/** Reprend, pour un événement, le dernier brouillon de chaque action : à confirmer ou déjà fait. */
function etatsPour(lignes: LigneJournal[], evenement: string): Partial<Record<ActionAgentId, Etat>> {
  const sortie: Partial<Record<ActionAgentId, Etat>> = {};
  for (const l of lignes) {
    // Actions liées à un événement : celles de l'événement choisi ; les autres (asso, poste) : sans événement.
    const lie = AGENTS.flatMap((a) => a.actions).find((x) => x.id === l.action)?.portee ?? "evenement";
    if (l.source !== "agent" || (lie === "evenement" ? l.evenement_id !== evenement : l.evenement_id !== null) || sortie[l.action as ActionAgentId]) continue;
    const livrable = validerLivrable(l.action, l.contenu);
    if (!livrable) continue;
    sortie[l.action as ActionAgentId] = l.statut === "brouillon" ? { etat: "pret", livrable, id: l.id } : { etat: "fini", livrable, id: l.id, message: l.resultat ?? "Fait.", href: l.href ?? undefined };
  }
  return sortie;
}

const PACK: ActionAgentId[] = ["retroplanning", "billetterie", "post"];

const jour = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });

export function Agents({ evenements, lignes, visibles, initial, postes }: { evenements: { id: string; titre: string; debut: string }[]; lignes: LigneJournal[]; visibles: AgentId[] | null; initial?: string; postes: string[] }) {
  const depart = evenements.some((e) => e.id === initial) ? (initial as string) : (evenements[0]?.id ?? "");
  const [cibles, setCibles] = useState<Partial<Record<ActionAgentId, string>>>({});
  const [evenement, setEvenement] = useState(depart);
  const [consignes, setConsignes] = useState<Partial<Record<ActionAgentId, string>>>({});
  const [etats, setEtats] = useState<Partial<Record<ActionAgentId, Etat>>>(() => etatsPour(lignes, depart));
  const [copie, setCopie] = useState<string | null>(null);
  const copier = (cle: string, texte: string) => navigator.clipboard.writeText(texte).then(() => { setCopie(cle); setTimeout(() => setCopie(null), 2000); }).catch(() => {});
  const maj = (a: ActionAgentId, e: Etat | undefined) => setEtats((p) => ({ ...p, [a]: e }));

  async function preparer(a: ActionAgentId) {
    maj(a, { etat: "attente" });
    const r = await preparerLivrable(a, evenement, consignes[a] ?? "", cibles[a] ?? "").catch(() => ({ error: "Connexion interrompue." }));
    maj(a, "error" in r ? { etat: "pret", erreur: r.error } : { etat: "pret", livrable: r.livrable, id: r.id });
  }
  async function confirmer(a: ActionAgentId, l: Livrable) {
    const id = etats[a]?.id ?? undefined;
    maj(a, { etat: "enCours", livrable: l, id });
    const r = await confirmerLivrable(l, evenement, id).catch(() => ({ error: "Connexion interrompue." }));
    maj(a, "error" in r ? { etat: "pret", livrable: l, id, erreur: r.error } : { etat: "fini", livrable: l, message: r.message, href: r.href });
  }

  // Pack de lancement : rétroplanning, billetterie et post préparés d'un coup, puis validés d'un clic.
  const enPack = PACK.some((a) => etats[a]?.etat === "attente" || etats[a]?.etat === "enCours");
  const aConfirmer = PACK.filter((a) => a !== "post" && etats[a]?.etat === "pret" && etats[a]?.livrable);
  async function preparerPack() {
    await Promise.all(PACK.map((a) => preparer(a)));
  }
  async function confirmerPack() {
    for (const a of aConfirmer) await confirmer(a, etats[a]!.livrable!);
  }

  return (
    <div className="flex flex-col gap-4">
      <Card ombre className="flex max-w-xl flex-col gap-3">
        <h2 className="text-2xl">Lancer l&apos;événement</h2>
        <p className="text-sm">Prépare d&apos;un coup le rétroplanning, la billetterie et le post Instagram, relis, puis valide en un clic.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={enPack} onClick={preparerPack}>{enPack ? "Les agents préparent…" : "Préparer le pack"}</Button>
          {aConfirmer.length > 0 && (
            <Button type="button" variant="secondaire" disabled={enPack} onClick={confirmerPack}>Tout confirmer ({aConfirmer.length})</Button>
          )}
        </div>
        <ul className="text-sm" aria-live="polite">
          {PACK.map((a) => (
            <li key={a}>
              {LIBELLE_ACTION[a]} : {etats[a]?.etat === "attente" ? "en préparation…" : etats[a]?.etat === "enCours" ? "création…" : etats[a]?.etat === "fini" ? (etats[a]?.message ?? "fait") : etats[a]?.erreur ? `échec (${etats[a]?.erreur})` : etats[a]?.livrable ? (a === "post" ? "prêt à copier" : "prêt à confirmer") : "pas préparé"}
            </li>
          ))}
        </ul>
      </Card>
      <Card className="max-w-xl">
        <Select id="evenement-agent" label="Événement concerné (pour les agents d'événement)" value={evenement} onChange={(e) => { setEvenement(e.target.value); setEtats(etatsPour(lignes, e.target.value)); }}>
          {evenements.map((e) => (
            <option key={e.id} value={e.id}>{e.titre} · {jour(e.debut)}</option>
          ))}
        </Select>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        {AGENTS.filter((a) => !visibles || visibles.includes(a.id)).map((agent) => (
          <Card key={agent.id} ombre className="flex flex-col gap-4">
            <div>
              <h2 className="text-2xl">{agent.nom}</h2>
              <p className="text-sm text-brun/70">{agent.description}</p>
            </div>
            {agent.actions.map((action) => {
              const s = etats[action.id];
              const l = s?.livrable;
              return (
                <section key={action.id} aria-label={action.libelle} className="flex flex-col gap-2 border-t border-trait/20 pt-3">
                  <h3 className="text-xl">{action.libelle}</h3>
                  <p className="text-sm">{action.description}</p>
                  {action.portee === "poste" && (
                    <Select id={`poste-${action.id}`} label="Poste concerné" value={cibles[action.id] ?? ""} onChange={(e) => setCibles((p) => ({ ...p, [action.id]: e.target.value }))}>
                      <option value="">Choisir un poste…</option>
                      {postes.map((p) => <option key={p} value={p}>{p}</option>)}
                    </Select>
                  )}
                  <ZoneTexte id={`consigne-${action.id}`} label="Consignes (facultatif)" placeholder={action.aide} maxLength={800} rows={2}
                    value={consignes[action.id] ?? ""} onChange={(e) => setConsignes((p) => ({ ...p, [action.id]: e.target.value }))} />
                  <Button type="button" className="self-start" disabled={s?.etat === "attente" || s?.etat === "enCours"} onClick={() => preparer(action.id)}>
                    {s?.etat === "attente" ? "L'agent prépare…" : l ? "Refaire" : "Préparer"}
                  </Button>
                  <div aria-live="polite">
                    {s?.erreur && <p role="alert" className="text-terracotta">{s.erreur}</p>}
                    {l?.action === "subvention" && (
                      <div className="flex flex-col gap-1 break-words">
                        <p><strong>{l.titre}</strong> {l.organisme && <Badge>{l.organisme}</Badge>}</p>
                        <p>Montant demandé : {l.montant.toLocaleString("fr-FR")} €</p>
                        <p className="whitespace-pre-wrap rounded-bouton bg-sable/50 p-3 text-sm">{l.dossier}</p>
                      </div>
                    )}
                    {l?.action === "resume" && (
                      <div className="flex flex-col gap-2 break-words">
                        <p className="font-semibold">{l.titre}</p>
                        <p className="whitespace-pre-wrap rounded-bouton bg-sable/50 p-3 text-sm">{l.bilan}</p>
                        {l.vigilance.length > 0 && <div><p className="font-semibold">Points de vigilance</p><ul className="list-disc pl-5 text-sm">{l.vigilance.map((v, i) => <li key={i}>{v}</li>)}</ul></div>}
                        {l.priorites.length > 0 && <div><p className="font-semibold">Priorités</p><ul className="list-disc pl-5 text-sm">{l.priorites.map((v, i) => <li key={i}>{v}</li>)}</ul></div>}
                        <Button type="button" variant="secondaire" className="self-start" onClick={() => copier("resume", texteResume(l))}>
                          {copie === "resume" ? "Copié" : "Copier le résumé"}
                        </Button>
                      </div>
                    )}
                    {l?.action === "passation" && (
                      <div className="flex flex-col gap-2 break-words">
                        <p className="font-semibold">{l.poste}</p>
                        <p className="whitespace-pre-wrap rounded-bouton bg-sable/50 p-3 text-sm">{l.resume}</p>
                        <ul className="list-disc pl-5 text-sm">{l.taches.map((t, i) => <li key={i}>{t.echeance ? `${t.echeance.split("-").reverse().join("/")} : ` : ""}{t.titre}</li>)}</ul>
                        {l.contacts.length > 0 && <p className="text-sm"><strong>À transmettre :</strong> {l.contacts.join(" · ")}</p>}
                      </div>
                    )}
                    {l?.action === "tarifs" && (
                      <div className="flex flex-col gap-1">
                        <ul className="text-sm">{l.tarifs.map((t, i) => <li key={i}><strong>{t.nom}</strong> · {t.prix === 0 ? "Gratuit" : `${t.prix.toLocaleString("fr-FR")} €`}{t.places ? ` · ${t.places} places` : ""}</li>)}</ul>
                        {l.explication && <p className="text-sm">{l.explication}</p>}
                      </div>
                    )}
                    {l?.action === "billetterie" && <p>Ouvrir les inscriptions avec <strong>{l.capacite} places</strong>. {l.explication}</p>}
                    {l?.action === "post" && (
                      <div className="flex flex-col gap-2 break-words">
                        <p className="whitespace-pre-wrap rounded-bouton bg-sable/50 p-3">{l.legende}</p>
                        <p className="text-sm font-semibold">{l.hashtags.join(" ")}</p>
                        {l.visuel && <p className="text-sm"><strong>Visuel :</strong> {l.visuel}</p>}
                        <Button type="button" variant="secondaire" className="self-start" onClick={() => copier("post", textePost(l))}>
                          {copie === "post" ? "Copié" : "Copier la légende et les hashtags"}
                        </Button>
                      </div>
                    )}
                    {l?.action === "reunion" && (
                      <div className="flex flex-col gap-1 break-words">
                        <p><strong>{l.titre}</strong> · {l.debut.split("T")[0].split("-").reverse().join("/")} à {l.debut.split("T")[1].replace(":", " h ")}{l.lieu && ` · ${l.lieu}`}</p>
                        <ol className="list-decimal pl-5 text-sm">{l.points.map((p, i) => <li key={i}>{p.titre}{p.minutes && ` (${p.minutes} min)`}</li>)}</ol>
                      </div>
                    )}
                    {l?.action === "retroplanning" && (
                      <ul className="flex flex-col gap-1 text-sm">
                        {l.taches.map((t, i) => <li key={i} className="break-words">{t.echeance ? `${t.echeance.split("-").reverse().join("/")} : ` : ""}{t.titre}</li>)}
                      </ul>
                    )}
                    {l?.action === "sponsoring" && (
                      <div className="flex flex-col gap-2 break-words">
                        <p><strong>Objet :</strong> {l.objet}</p>
                        <p className="whitespace-pre-wrap rounded-bouton bg-sable/50 p-3 text-sm">{l.corps}</p>
                        <Button type="button" variant="secondaire" className="self-start" onClick={() => copier("mail", texteMail(l))}>
                          {copie === "mail" ? "Copié" : "Copier le mail"}
                        </Button>
                      </div>
                    )}
                    {l && l.action !== "post" && l.action !== "sponsoring" && l.action !== "resume" && s?.etat !== "fini" && (
                      <div className="mt-2 flex gap-2">
                        <Button type="button" disabled={s?.etat === "enCours"} onClick={() => confirmer(action.id, l)}>
                          {s?.etat === "enCours" ? "Création…" : "Confirmer"}
                        </Button>
                        <Button type="button" variant="secondaire" disabled={s?.etat === "enCours"} onClick={() => { void annulerBrouillon(s?.id ?? "").catch(() => {}); maj(action.id, undefined); }}>Annuler</Button>
                      </div>
                    )}
                    {s?.etat === "fini" && <p>{s.message} <Link href={s.href ?? "/"} className="font-semibold underline">Ouvrir</Link></p>}
                  </div>
                </section>
              );
            })}
          </Card>
        ))}
      </div>
      <Historique lignes={lignes} />
    </div>
  );
}

const jourHeure = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** Ce que les agents et l'assistant ont déjà fait pour ce membre. */
function Historique({ lignes }: { lignes: LigneJournal[] }) {
  const faites = lignes.filter((l) => l.statut === "confirme").slice(0, 15);
  if (faites.length === 0) return null;
  return (
    <Card className="flex max-w-3xl flex-col gap-2">
      <h2 className="text-2xl">Historique</h2>
      <ul className="flex flex-col gap-2">
        {faites.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center gap-2 text-sm">
            <Badge ton={l.source === "agent" ? "sauge" : "sable"}>{LIBELLE_ACTION[l.action] ?? l.action}</Badge>
            <span className="break-words">{l.resultat ?? "Fait."}</span>
            {l.href && <Link href={l.href} className="font-semibold underline">Ouvrir</Link>}
            <span className="ml-auto text-brun/60">{jourHeure(l.created_at)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
