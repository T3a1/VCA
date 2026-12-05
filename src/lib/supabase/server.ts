import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

/** Client Supabase de l'utilisateur connecté (RLS appliquée). Serveur uniquement. */
export async function createClient() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Server Component : cookies en lecture seule, le proxy rafraîchit la session.
          }
        },
      },
    },
  );
}

/** Utilisateur connecté, vérifié une seule fois par rendu (cache React, jamais partagé entre requêtes). */
export const getUtilisateur = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});
