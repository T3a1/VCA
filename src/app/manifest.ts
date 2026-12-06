import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AssoHUB",
    short_name: "AssoHUB",
    description: "La mémoire de ton asso, transmise d'un bureau à l'autre.",
    id: "/",
    start_url: "/accueil",
    scope: "/",
    display: "standalone",
    lang: "fr",
    background_color: "#f4eadd",
    theme_color: "#a84826",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
