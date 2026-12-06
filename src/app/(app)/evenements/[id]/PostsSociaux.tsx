"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Alerte, Button, Card, ZoneTexte } from "@/components/ui";
import { genererPosts, type Posts } from "../posts";

const reseaux = [
  { cle: "instagram", nom: "Instagram", url: () => "https://www.instagram.com/" },
  {
    cle: "linkedin",
    nom: "LinkedIn",
    url: (texte: string) =>
      `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(texte)}`,
  },
] as const;

function Post({ nom, initial, url }: { nom: string; initial: string; url: (t: string) => string }) {
  const [texte, setTexte] = useState(initial);
  const [copie, setCopie] = useState(false);
  const [echec, setEchec] = useState(false);

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      setEchec(true); // presse-papiers refusé : le texte reste sélectionnable à la main
    }
  }

  // Rien n'est publié automatiquement : l'humain colle et valide sur le réseau.
  function partager() {
    window.open(url(texte), "_blank", "noopener,noreferrer");
    void copier();
  }

  return (
    <Card className="flex flex-col gap-3">
      <h3 className="text-xl">{nom}</h3>
      <ZoneTexte aria-label={`Post ${nom}`} value={texte} onChange={(ev) => setTexte(ev.target.value)} rows={8} />
      {echec && <Alerte ton="erreur">Copie impossible : sélectionne le texte à la main.</Alerte>}
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="secondaire" onClick={copier}>
          {copie ? "Copié !" : "Copier"}
        </Button>
        <Button type="button" variant="doux" onClick={partager}>
          Partager sur {nom}
        </Button>
      </div>
    </Card>
  );
}

/** `services` : extensions actives de l'asso ; seuls Instagram et LinkedIn branchés reçoivent leur texte. */
export function PostsSociaux({ evenementId, services }: { evenementId: string; services: string[] }) {
  const choisis = reseaux.filter((r) => services.includes(r.cle));
  const [posts, generer, enCours] = useActionState<Posts>(
    () => genererPosts(evenementId).catch(() => ({ erreur: "Connexion impossible, réessaie." })),
    {},
  );

  if (choisis.length === 0) {
    return (
      <p className="text-sm">
        Pour préparer des posts Instagram ou LinkedIn, branche-les dans{" "}
        <Link href="/modules/extensions" className="font-semibold text-terracotta underline">Modules &gt; Extensions</Link>.
      </p>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl text-terracotta">Posts réseaux sociaux</h2>
      <form action={generer}>
        <Button type="submit" variant="doux" disabled={enCours}>
          {enCours ? "Rédaction en cours…" : posts.instagram ? "Régénérer" : "Générer avec l'IA"}
        </Button>
      </form>
      {posts.erreur && <Alerte ton="erreur">{posts.erreur}</Alerte>}
      {choisis.map((r) => {
        const texte = posts[r.cle];
        return texte ? <Post key={r.cle + texte} nom={r.nom} initial={texte} url={r.url} /> : null;
      })}
    </section>
  );
}
