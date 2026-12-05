import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Retour du lien « mot de passe oublié » : ouvre la session puis mène au compte. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const reponse = NextResponse.redirect(new URL("/compte?etat=recuperation", request.url));
      reponse.cookies.set("recuperation", data.user.id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 900, path: "/" });
      return reponse;
    }
  }
  return NextResponse.redirect(new URL("/connexion/oubli?etat=expire", request.url));
}
