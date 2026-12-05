// T86 : isolation entre assos sur la vraie base seedée.
// npm run test:isolation   (.env.local : URL, clés anon et service, SEED_PASSWORD)
// Sans risque pour les données : lectures, mises à jour sans changement de valeur, insertions
// que la RLS doit refuser. La seule suppression tentée vise un dossier créé par ce test.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const {
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: anon,
  SUPABASE_SERVICE_ROLE_KEY: service,
  SEED_PASSWORD,
} = process.env;
if (!url || !anon || !service || !SEED_PASSWORD) throw new Error("Variables manquantes dans .env.local");

const options = { auth: { persistSession: false } };
const admin = createClient(url, service, options);

/** Lisibles par tout l'espace par conception : on n'y teste que l'écriture. */
const PARTAGEES = new Set(["evenements", "membres"]);

const schema = await (await fetch(`${url}/rest/v1/`, { headers: { apikey: service, Authorization: `Bearer ${service}` } })).json();
const colonnes = Object.entries(schema.definitions as Record<string, { properties: Record<string, unknown> }>);
const tables = colonnes.filter(([, d]) => "asso_id" in d.properties).map(([nom]) => nom);
console.log(`Tables avec asso_id : ${tables.join(", ")}`);
console.log(`Sans asso_id (non couvertes ici) : ${colonnes.map(([n]) => n).filter((n) => !tables.includes(n)).join(", ")}`);

const { data: espace } = await admin.from("espaces").select("id").eq("slug", "campus-lille").single();
const { data: assos } = await admin.from("assos").select("id, slug").eq("espace_id", espace!.id).in("slug", ["bde", "foot", "solidaire"]);
if (assos?.length !== 3) throw new Error("Seed absent : il faut les assos bde, foot et solidaire");

const COMPTES = [["mehdi", "bde"], ["membre", "bde"], ["foot", "foot"], ["solidaire", "solidaire"]] as const;
const failles: string[] = [];
let controles = 0;
function verifier(ok: boolean, message: string) {
  controles++;
  if (!ok) failles.push(message);
}

async function connecter(login: string): Promise<{ client: SupabaseClient; userId: string }> {
  const client = createClient(url!, anon!, options);
  const { data, error } = await client.auth.signInWithPassword({ email: `${login}@example.org`, password: SEED_PASSWORD! });
  if (error) throw new Error(`Connexion ${login} impossible : ${error.message}`);
  return { client, userId: data.user.id };
}

// Cible jetable pour la tentative de suppression.
const temoins = new Map<string, string>();
try {
  for (const asso of assos) {
    const { data, error } = await admin.from("dossiers").insert({ asso_id: asso.id, nom: "__test_isolation__" }).select("id").single();
    if (error) throw error;
    temoins.set(asso.id, data.id);
  }

  for (const [login, sienne] of COMPTES) {
    const { client, userId } = await connecter(login);
    for (const autre of assos.filter((a) => a.slug !== sienne)) {
      const qui = `${login} -> ${autre.slug}`;
      for (const table of tables) {
        if (!PARTAGEES.has(table)) {
          const lu = await client.from(table).select("asso_id").eq("asso_id", autre.id).limit(1);
          verifier(!lu.data?.length, `${qui} : lit ${table}`);
        }
        const maj = await client.from(table).update({ asso_id: autre.id }).eq("asso_id", autre.id).select("asso_id");
        verifier(!maj.data?.length, `${qui} : modifie ${table}`);

        // La RLS est évaluée avant les contraintes : toute autre erreur que 42501 signifie qu'elle a laissé passer.
        const ligne: Record<string, unknown> = { asso_id: autre.id };
        if (table === "membres") Object.assign(ligne, { user_id: userId, espace_id: espace!.id, role: "bureau" });
        if (table === "evenements") {
          Object.assign(ligne, { espace_id: espace!.id, titre: "__test_isolation__", debut: "2030-01-01T10:00Z", fin: "2030-01-01T11:00Z" });
        }
        const ajout = await client.from(table).insert(ligne);
        verifier(ajout.error?.code === "42501", `${qui} : insertion dans ${table} (${ajout.error?.code ?? "acceptée"})`);
        if (!ajout.error) console.error(`À nettoyer à la main : ligne ajoutée dans ${table} pour ${autre.slug}`);
      }

      const efface = await client.from("dossiers").delete().eq("id", temoins.get(autre.id)!).select("id");
      verifier(!efface.data?.length, `${qui} : supprime un dossier`);

      const { data: doc } = await admin.from("documents").select("storage_path").eq("asso_id", autre.id).not("storage_path", "is", null).limit(1).maybeSingle();
      if (doc) {
        const fichier = await client.storage.from("docs").download(doc.storage_path);
        verifier(!fichier.data, `${qui} : télécharge un fichier`);
        const lien = await client.storage.from("docs").createSignedUrl(doc.storage_path, 60);
        verifier(!lien.data, `${qui} : signe un lien de fichier`);
      }

      const recherche = await client.rpc("match_chunks", { query_embedding: JSON.stringify(Array(1024).fill(0.1)), p_asso_id: autre.id, p_role: "bureau" });
      verifier(!recherche.data?.length, `${qui} : interroge la mémoire (match_chunks)`);

      const webhook = await client.from("assos").select("discord_webhook_url").eq("id", autre.id);
      verifier(!webhook.data?.length, `${qui} : lit le webhook Discord`);
      const renomme = await client.from("assos").update({ slug: autre.slug }).eq("id", autre.id).select("id");
      verifier(!renomme.data?.length, `${qui} : modifie la fiche de l'asso`);
    }
  }

  const visiteur = createClient(url, anon, options);
  for (const [table] of colonnes) {
    const lu = await visiteur.from(table).select("*").limit(1);
    verifier(!lu.data?.length, `visiteur non connecté : lit ${table}`);
  }
} finally {
  await admin.from("dossiers").delete().in("id", [...temoins.values()]);
}

console.log(`${controles} contrôles, ${failles.length} faille(s)`);
for (const faille of failles) console.log(`FAILLE : ${faille}`);
process.exitCode = failles.length ? 1 : 0;
