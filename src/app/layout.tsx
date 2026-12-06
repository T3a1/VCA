import type { Metadata, Viewport } from "next";
import { Oswald } from "next/font/google";
import "@fontsource/open-sauce-one/400.css";
import "@fontsource/open-sauce-one/600.css";
import "./globals.css";
import { langue } from "@/i18n/serveur";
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

export const viewport: Viewport = { themeColor: "#a84826" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={await langue()} className={oswald.variable} suppressHydrationWarning>
      <head>
        {/* Applique le thème choisi avant le premier affichage (évite un flash clair). */}
        <script dangerouslySetInnerHTML={{ __html: 'try{if(localStorage.getItem("theme")==="sombre")document.documentElement.dataset.theme="sombre"}catch(e){}' }} />
      </head>
      <body className="min-h-screen antialiased">
        {children}
        <EnregistrerServiceWorker />
      </body>
    </html>
  );
}
