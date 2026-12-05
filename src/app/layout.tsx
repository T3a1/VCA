import type { Metadata, Viewport } from "next";
import { Oswald } from "next/font/google";
import "@fontsource/open-sauce-one/300.css";
import "@fontsource/open-sauce-one/400.css";
import "@fontsource/open-sauce-one/600.css";
import "./globals.css";

const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" });

const DESCRIPTION = "La mémoire de votre asso, transmise d'un bureau à l'autre.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")),
  title: { default: "Passation", template: "%s · Passation" },
  description: DESCRIPTION,
  applicationName: "Passation",
  openGraph: { title: "Passation", description: DESCRIPTION, siteName: "Passation", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image", title: "Passation", description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#a84826" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={oswald.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
