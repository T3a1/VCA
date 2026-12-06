import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { filtrerParPreferences } from "@/lib/notifications/categories";
import { alertesFinMandat, alertesPassation, dansLePreavis, joursRestants, parUrgence } from "@/lib/notifications/regles";
import { schemaAbsent } from "@/lib/supabase/absent";
import { createClient } from "@/lib/supabase/server";
import { conflitsAVenir } from "../calendrier/avenir";
import { chargerObligations, delai } from "../calendrier/obligations/donnees";
import { listerEvenements } from "../evenements/donnees";
import { POSTES } from "../passation/postes";

export type Notification = { type: string; titre: string; detail: string; href: string; reste: number };

export async function lireNotifications() {
  const asso = await getAssoActive();
  const membre = await requireMember(asso?.id);
  const notifications: Notification[] = [];

  if (asso) {
    const maintenant = new Date();
    const supabase = await createClient();
    // Client de l'utilisateur : la RLS filtre (les contrats ne sont lus que par le bureau et les anciens).
    const [evenements, obligations, contrats, sondages, votes] = await Promise.all([
      listerEvenements(membre.espaceId),
      chargerObligations(membre),
      supabase.from("contrats").select("id, intitule, echeance, preavis_jours").eq("asso_id", asso.id),
      supabase.from("sondages").select("id, question").eq("asso_id", asso.id),
      supabase.from("votes").select("sondage_id").eq("user_id", membre.userId),
    ]);
    const erreur = contrats.error ?? sondages.error ?? votes.error;
    if (erreur) throw new Error(`notifications: ${erreur.message}`);

    for (const o of obligations.find((a) => a.id === asso.id)?.lignes.filter((l) => l.urgente) ?? []) {
      notifications.push({ type: "Échéance", titre: o.titre, detail: delai(o.reste), href: "/calendrier/obligations", reste: o.reste });
    }
    for (const c of contrats.data!.filter((c) => dansLePreavis(c.echeance, c.preavis_jours, maintenant))) {
      const reste = joursRestants(c.echeance, maintenant);
      notifications.push({ type: "Contrat", titre: c.intitule, detail: delai(reste), href: "/contrats", reste });
    }
    for (const e of evenements.filter((e) => e.asso_id === asso.id && Date.parse(e.fin) > maintenant.getTime())) {
      const reste = joursRestants(e.debut.slice(0, 10), maintenant);
      if (reste <= 14) {
        notifications.push({ type: "Événement", titre: e.titre, detail: delai(reste), href: `/evenements/${e.id}`, reste });
      }
    }
    for (const c of conflitsAVenir(evenements).filter((c) => c.a.asso_id === asso.id || c.b.asso_id === asso.id)) {
      const [nous, eux] = c.a.asso_id === asso.id ? [c.a, c.b] : [c.b, c.a];
      notifications.push({
        type: "Conflit",
        titre: `${nous.titre} et « ${eux.titre} »`,
        detail: c.motif === "lieu" ? "même lieu" : "même soir",
        href: `/evenements/${nous.id}`,
        reste: joursRestants(nous.debut.slice(0, 10), maintenant),
      });
    }
    const dejaVote = new Set(votes.data!.map((v) => v.sondage_id));
    for (const s of sondages.data!.filter((s) => !dejaVote.has(s.id))) {
      notifications.push({ type: "Sondage", titre: s.question, detail: "ta réponse manque", href: "/sondages", reste: 30 });
    }

    // Alertes de passation : réservées à ceux que la RLS autorise à lire accès et passations.
    if (membre.role === "bureau" || membre.role === "ancien") {
      const [mandats, passations, acces] = await Promise.all([
        supabase.from("mandats").select("poste, personne, fin").eq("asso_id", asso.id),
        supabase.from("passations").select("poste, statut, fiche_poste").eq("asso_id", asso.id),
        supabase.from("acces").select("poste, transfere_a").eq("asso_id", asso.id),
      ]);
      // Table pas encore migrée : on n'alerte pas plutôt que de casser la page.
      const erreurPassation = [mandats.error, passations.error, acces.error].find((e) => e && !schemaAbsent(e));
      if (erreurPassation) throw new Error(`notifications: ${erreurPassation.message}`);
      const libelle = (poste: string) => POSTES[poste]?.label ?? poste;
      notifications.push(
        ...alertesPassation(
          {
            mandats: mandats.data ?? [],
            passations: (passations.data ?? []).map((p) => ({ ...p, poste: libelle(p.poste) })),
            acces: (acces.data ?? []).map((a) => ({ ...a, poste: a.poste ? libelle(a.poste) : null })),
          },
          maintenant,
        ),
        ...alertesFinMandat(mandats.data ?? [], maintenant),
      );
    }
  }
  // Préférences du membre : table absente avant la migration, on affiche tout.
  const { data: prefs } = await (await createClient()).from("preferences_notification").select("masquees").eq("user_id", membre.userId).maybeSingle();
  return { asso, notifications: parUrgence(filtrerParPreferences(notifications, prefs?.masquees ?? [])) };
}
