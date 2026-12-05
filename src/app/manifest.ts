import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Passation",
    short_name: "Passation",
    description: "La mémoire de votre asso, transmise d'un bureau à l'autre.",
    start_url: "/accueil",
    display: "standalone",
    lang: "fr",
    background_color: "#f4eadd",
    theme_color: "#a84826",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
