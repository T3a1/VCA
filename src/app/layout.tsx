import type { Metadata } from "next";
import { Oswald } from "next/font/google";
import "@fontsource/open-sauce-one/300.css";
import "@fontsource/open-sauce-one/400.css";
import "@fontsource/open-sauce-one/600.css";
import "./globals.css";

const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" });

export const metadata: Metadata = {
  title: "Passation",
  description: "La mémoire de votre asso, transmise d'un bureau à l'autre.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={oswald.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
