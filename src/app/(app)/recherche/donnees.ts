import { GUIDES } from "@/app/(app)/aide/guides";
import { chargerObligations, dateFr } from "@/app/(app)/calendrier/obligations/donnees";
import type { CurrentMember } from "@/lib/auth";
import { getContexte } from "@/lib/espaces";
import { contient, extrait } from "@/lib/recherche/texte";
import { createClient } from "@/lib/supabase/server";
import type { Section } from "./types";

type Asso = { id: string; slug: string; espace_id: string };

/** Documents, wiki, événements, membres, obligations et aide contenant `q` (déjà nettoyé, 2 caractères au moins). */
export async function chercher(asso: Asso, q: string, membre?: CurrentMember): Promise<Section[]> {
  // Client de l'utilisateur : la RLS ne renvoie que ce qu'il a le droit de lire.
  const supabase = await createClient();
  const filtre = (a: string, b: string) => `${a}.ilike.%${q}%,${b}.ilike.%${q}%`;
  const [documents, fiches, evenements, membres] = await Promise.all([
    supabase.from("documents").select("id, titre, contenu").eq("asso_id", asso.id).or(filtre("titre", "contenu")).limit(10),
    supabase.from("wiki_fiches").select("id, titre, contenu").eq("asso_id", asso.id).or(filtre("titre", "contenu")).limit(10),
    // Filtrés en JS (accents et casse ignorés) sur les 300 plus récents.
    supabase
      .from("evenements")
      .select("id, titre, lieu, debut, description")
      .eq("espace_id", asso.espace_id)
      .order("debut", { ascending: false })
      .limit(300),
    supabase.from("membres").select("id, role, poste, profiles(nom)").eq("asso_id", asso.id),
  ]);
  const erreur = documents.error ?? fiches.error ?? evenements.error ?? membres.error;
  if (erreur) throw new Error(`recherche: ${erreur.message}`);

  const { espaces } = await getContexte();
  const pageAsso = `/espaces/${espaces.find((e) => e.id === asso.espace_id)?.slug}/${asso.slug}`;
  const obligations = await chercherObligations(membre, q);
  const aide = GUIDES.filter((g) => (!membre || g.roles.includes(membre.role)) && contient(`${g.question} ${g.reponse}`, q)).map((g) => ({
    href: "/aide",
    titre: g.question,
    detail: g.reponse,
  }));
  return [
    {
      titre: "Documents",
      resultats: documents.data!.map((d) => ({ href: `/cloud?doc=${d.id}`, titre: d.titre, detail: extrait(d.contenu ?? "", q) })),
    },
    {
      titre: "Wiki",
      resultats: fiches.data!.map((f) => ({ href: `/wiki/${f.id}`, titre: f.titre, detail: extrait(f.contenu, q) })),
    },
    {
      titre: "Événements de l'espace",
      resultats: evenements
        .data!.filter((e) => contient(`${e.titre} ${e.lieu ?? ""} ${e.description ?? ""}`, q))
        .slice(0, 10)
        .map((e) => ({
          href: `/evenements/${e.id}`,
          titre: e.titre,
          detail: [new Date(e.debut).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" }), e.lieu].filter(Boolean).join(" · "),
        })),
    },
    {
      titre: "Membres",
      resultats: membres.data!
        .map((m) => ({
          nom: (m.profiles as unknown as { nom: string } | null)?.nom ?? "",
          detail: [m.role, m.poste?.replaceAll("_", " ")].filter(Boolean).join(" · "),
        }))
        .filter((m) => contient(`${m.nom} ${m.detail}`, q))
        .map((m) => ({ href: pageAsso, titre: m.nom, detail: m.detail })),
    },
    { titre: "Obligations", resultats: obligations },
    { titre: "Aide", resultats: aide },
  ].filter((s) => s.resultats.length > 0);
}

/** Obligations de l'asso (mêmes droits que la page : bureau et admin d'espace). Tolère un schéma absent. */
async function chercherObligations(membre: CurrentMember | undefined, q: string) {
  if (!membre || (membre.role !== "bureau" && membre.role !== "admin_espace")) return [];
  try {
    const assos = await chargerObligations(membre);
    return assos.flatMap((a) =>
      a.lignes
        .filter((l) => contient(`${l.titre} ${l.description}`, q))
        .map((l) => ({
          href: "/calendrier/obligations",
          titre: l.titre,
          detail: [assos.length > 1 ? a.nom : "", l.fait ? "Fait" : "À faire", dateFr(l.date)].filter(Boolean).join(" · "),
        })),
    );
  } catch {
    // Table absente (schemaAbsent) ou autre erreur : la recherche continue sans cette section.
    return [];
  }
}
