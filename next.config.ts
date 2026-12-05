import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dépôt de fichiers par Server Action (4 Mo + enveloppe du formulaire).
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
};

export default nextConfig;
