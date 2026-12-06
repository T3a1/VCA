import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { attente, categorie } from "@/lib/debit";

const PUBLIC = ["/connexion", "/connexion/oubli", "/connexion/confirmer", "/invitation", "/opengraph-image", "/confidentialite", "/fonctionnalites", "/hors-ligne"];
const PUBLIC_PREFIXES = ["/inscription/e/", "/agenda/e/", "/partage/", "/asso/", "/api/public/"];

/** Rafraîchit la session Supabase et protège les pages privées. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const limite = request.headers.has("next-router-prefetch") ? null : categorie(request.method, pathname);
  if (limite) {
    // Sur Vercel, x-forwarded-for est posé par la plateforme.
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "inconnue";
    const secondes = attente(`${limite.nom}:${ip}`, limite.max);
    if (secondes) {
      return new NextResponse(`Trop de requêtes, réessayez dans ${secondes} s.`, {
        status: 429,
        headers: { "Retry-After": String(secondes), "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  }
  // Les routes /api vérifient elles-mêmes leurs droits.
  if (pathname.startsWith("/api/")) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let response = NextResponse.next({ request });
  let connecte = false;

  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    const {
      data: { user },
    } = await supabase.auth.getUser();
    connecte = !!user;
  }

  // Le site s'ouvre directement sur la connexion (ou sur l'accueil si la session est active).
  if (pathname === "/") return NextResponse.redirect(new URL(connecte ? "/accueil" : "/connexion", request.url));

  // Les inscriptions et pages d'événement publiques se consultent sans compte.
  if (!connecte && !PUBLIC.includes(pathname) && !PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.redirect(new URL("/connexion", request.url));
  }
  return response;
}

// Les routes /api vérifient elles-mêmes leurs droits (cron, webhooks) : seul /api/assistant passe ici, pour sa limite.
export const config = { matcher: ["/((?!api|_next|.*\\..*).*)", "/api/assistant"] };
