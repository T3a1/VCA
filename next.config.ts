import type { NextConfig } from "next";

const ENTETES = [
  // Pas de « form-action » : le téléchargement redirige un formulaire vers Supabase Storage.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; frame-src 'self' https://meet.jit.si; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: 'camera=(self "https://meet.jit.si"), microphone=(self "https://meet.jit.si"), display-capture=(self "https://meet.jit.si"), geolocation=()' },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Dépôt de fichiers par Server Action (4 Mo + enveloppe du formulaire).
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: ENTETES }],
};

export default nextConfig;
