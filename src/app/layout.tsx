import type { Metadata, Viewport } from "next";
import { Oswald } from "next/font/google";
import "@fontsource/open-sauce-one/400.css";
import "@fontsource/open-sauce-one/600.css";
import "./globals.css";
import { langue } from "@/i18n/serveur";
import { SCRIPT_OPTIONS } from "@/lib/options";
import { EnregistrerServiceWorker } from "./hors-ligne/Enregistrer";

const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" });

const DESCRIPTION = "La mémoire de ton asso, transmise d'un bureau à l'autre.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")),
  title: { default: "AssoHUB", template: "%s · AssoHUB" },
  description: DESCRIPTION,
  applicationName: "AssoHUB",
  openGraph: { title: "AssoHUB", description: DESCRIPTION, siteName: "AssoHUB", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image", title: "AssoHUB", description: DESCRIPTION },
  appleWebApp: { capable: true, title: "Passation", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#a84826", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={await langue()} className={oswald.variable} suppressHydrationWarning>
      <head>
        {/* Applique les options (thème, texte, animations, contraste) avant le premier affichage. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_OPTIONS }} />
      </head>
      <body className="min-h-screen antialiased">
        {children}
        <EnregistrerServiceWorker />
      </body>
    </html>
  );
}
