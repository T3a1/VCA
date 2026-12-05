import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC = ["/", "/connexion", "/connexion/oubli", "/connexion/confirmer"];

/** Rafraîchit la session Supabase et protège les pages privées. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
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

  // Les inscriptions publiques se font sans compte.
  if (!connecte && !PUBLIC.includes(pathname) && !pathname.startsWith("/inscription/e/")) {
    return NextResponse.redirect(new URL("/connexion", request.url));
  }
  return response;
}

// Les routes /api vérifient elles-mêmes leurs droits (cron, webhooks).
export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
