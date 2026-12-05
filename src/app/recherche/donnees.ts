import { getContexte } from "@/lib/espaces";
import { contient, extrait } from "@/lib/recherche/texte";
import { createClient } from "@/lib/supabase/server";
import type { Section } from "./types";

type Asso = { id: string; slug: string; espace_id: string };

/** Documents, wiki, événements et membres contenant `q` (déjà nettoyé, 2 caractères au moins). */
export async function chercher(asso: Asso, q: string): Promise<Section[]> {
  // Client de l'utilisateur : la RLS ne renvoie que ce qu'il a le droit de lire.
  const supabase = await createClient();
  const filtre = (a: string, b: string) => `${a}.ilike.%${q}%,${b}.ilike.%${q}%`;
  const [documents, fiches, evenements, membres] = await Promise.all([
    supabase.from("documents").select("id, titre, contenu").eq("asso_id", asso.id).or(filtre("titre", "contenu")).limit(10),
    supabase.from("wiki_fiches").select("id, titre, contenu").eq("asso_id", asso.id).or(filtre("titre", "contenu")).limit(10),
    supabase
      .from("evenements")
      .select("id, titre, lieu, debut, description")
      .eq("espace_id", asso.espace_id)
      .or(`${filtre("titre", "lieu")},description.ilike.%${q}%`)
      .order("debut", { ascending: false })
      .limit(10),
    supabase.from("membres").select("id, role, poste, profiles(nom)").eq("asso_id", asso.id),
  ]);
  const erreur = documents.error ?? fiches.error ?? evenements.error ?? membres.error;
  if (erreur) throw new Error(`recherche: ${erreur.message}`);

  const { espaces } = await getContexte();
  const pageAsso = `/espaces/${espaces.find((e) => e.id === asso.espace_id)?.slug}/${asso.slug}`;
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
      resultats: evenements.data!.map((e) => ({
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
  ].filter((s) => s.resultats.length > 0);
}
