"use client";

import { useActionState, useState } from "react";
import { Button, Card } from "@/components/ui";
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
      <textarea
        aria-label={`Post ${nom}`}
        value={texte}
        onChange={(ev) => setTexte(ev.target.value)}
        rows={8}
        className="w-full rounded-bouton border border-brun bg-papier px-3 py-2"
      />
      {echec && <p className="text-sm text-terracotta">Copie impossible : sélectionnez le texte à la main.</p>}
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

export function PostsSociaux({ evenementId }: { evenementId: string }) {
  const [posts, generer, enCours] = useActionState<Posts>(
    () => genererPosts(evenementId).catch(() => ({ erreur: "Connexion impossible, réessayez." })),
    {},
  );

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl text-terracotta">Posts réseaux sociaux</h2>
      <form action={generer}>
        <Button type="submit" variant="doux" disabled={enCours}>
          {enCours ? "Rédaction en cours…" : posts.instagram ? "Régénérer" : "Générer avec l'IA"}
        </Button>
      </form>
      {posts.erreur && <p className="font-semibold text-terracotta">{posts.erreur}</p>}
      {reseaux.map((r) => {
        const texte = posts[r.cle];
        return texte ? <Post key={r.cle + texte} nom={r.nom} initial={texte} url={r.url} /> : null;
      })}
    </section>
  );
}
