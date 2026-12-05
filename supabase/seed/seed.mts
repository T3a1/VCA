// Données de démo « Campus Lille » (100 % fictives). Relançable : recrée l'espace.
// SEED_PASSWORD=... node --env-file=.env.local supabase/seed/seed.mts
import { readdir, readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { embedDocuments } from "../../src/lib/ai/embeddings.ts";
import { parseDocument } from "../../src/lib/cloud/parsers.ts";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, SEED_PASSWORD, GEMINI_API_KEY } = process.env;
if (!url || !key || !SEED_PASSWORD) {
  throw new Error("Il faut NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY et SEED_PASSWORD");
}
const db = createClient(url, key, { auth: { persistSession: false } });

function ok<R extends { data: unknown; error: { message: string } | null }>({ data, error }: R) {
  if (error) throw new Error(error.message);
  return data as NonNullable<R["data"]>;
}
async function inserer(table: string, lignes: object | object[]) {
  return ok(await db.from(table).insert(lignes).select()) as { id: string }[];
}

// ----- Espace et assos -----
ok(await db.from("espaces").delete().eq("slug", "campus-lille").select());
const [espace] = await inserer("espaces", {
  nom: "Campus Lille",
  slug: "campus-lille",
  type: "ecole",
  description: "Les associations étudiantes du campus de Lille.",
});
const [bde, foot, solidaire] = await inserer("assos", [
  { espace_id: espace.id, nom: "BDE Les Beffrois", slug: "bde", type: "etudiante", description: "Intégration, gala et vie du campus." },
  { espace_id: espace.id, nom: "AS Campus Lille Foot", slug: "foot", type: "sportive", description: "Entraînements, matchs et tournois." },
  { espace_id: espace.id, nom: "Mains Tendues Lille", slug: "solidaire", type: "caritative", description: "Collectes alimentaires et maraudes." },
]);

// ----- Comptes -----
const existants = ok(await db.auth.admin.listUsers({ perPage: 200 })).users;
async function compte(email: string, nom: string): Promise<string> {
  const deja = existants.find((u) => u.email === email);
  const attributs = { password: SEED_PASSWORD, email_confirm: true, user_metadata: { nom } };
  const { user } = ok(
    deja
      ? await db.auth.admin.updateUserById(deja.id, attributs)
      : await db.auth.admin.createUser({ email, ...attributs }),
  );
  return user!.id;
}

const COMPTES = [
  ["admin", "Claire Dubois", null, "admin_espace", null],
  ["sarah", "Sarah Lemaire", bde, "ancien", "president"],
  ["mehdi", "Mehdi Carpentier", bde, "bureau", "president"],
  ["louise", "Louise Vandamme", bde, "bureau", "tresorier"],
  ["hugo", "Hugo Pruvost", bde, "bureau", "secretaire"],
  ["tom", "Tom Leroy", bde, "bureau", "respo_event"],
  ["membre", "Inès Martin", bde, "membre", null],
  ["foot", "Karim Benali", foot, "bureau", "president"],
  ["solidaire", "Julie Caron", solidaire, "bureau", "president"],
] as const;

const ids: Record<string, string> = {};
for (const [login, nom, asso, role, poste] of COMPTES) {
  ids[login] = await compte(`${login}@example.org`, nom);
  await inserer("membres", { user_id: ids[login], espace_id: espace.id, asso_id: asso?.id ?? null, role, poste });
}

// ----- Documents -----
// À remplacer par le masquage de src/lib/cloud (T11) quand il sera mergé.
function masquer(texte: string) {
  let n = 0;
  const masque = texte.replace(
    /\bFR\d{2}(?: ?[A-Z0-9]{4}){5} ?[A-Z0-9]{3}\b|(?:\+33 ?|\b0)[1-9](?:[ .-]?\d{2}){4}\b|[\w.+-]+@[\w-]+\.[\w.]+/g,
    () => (n++, "[masqué]"),
  );
  return { masque, n };
}

function decouper(texte: string, max = 1200): string[] {
  const morceaux: string[] = [];
  let courant = "";
  for (const ligne of texte.split("\n")) {
    if (courant && courant.length + ligne.length > max) {
      morceaux.push(courant.trim());
      courant = "";
    }
    courant += ligne + "\n";
  }
  if (courant.trim()) morceaux.push(courant.trim());
  return morceaux;
}

const DOSSIERS = { commun: [null, "Commun"], tresorier: ["tresorier", "Trésorerie"], secretaire: ["secretaire", "Secrétariat"], respo_event: ["respo_event", "Événements"] } as const;
const dossiers = new Map<string, string>();
// Procédures lisibles par les membres (base du wiki) ; trésorerie, secrétariat et exports de discussions du BDE restent réservés.
const lisibleParTous = (assoId: string, cle: string) => cle === "respo_event" || (cle === "commun" && assoId !== bde.id);
async function dossier(assoId: string, cle: keyof typeof DOSSIERS) {
  const [poste, nom] = DOSSIERS[cle];
  const k = `${assoId}/${cle}`;
  if (!dossiers.has(k)) dossiers.set(k, (await inserer("dossiers", { asso_id: assoId, nom, poste, ...(lisibleParTous(assoId, cle) ? { roles_lecture: ["bureau", "ancien", "membre"] } : {}) }))[0].id);
  return dossiers.get(k)!;
}

const racine = new URL("../../seed/docs/", import.meta.url);
const LOTS = [
  ["bde", bde], ["exports", bde], ["foot", foot], ["solidaire", solidaire],
] as const;
let total = 0;
for (const [repertoire, asso] of LOTS) {
  for (const fichier of (await readdir(new URL(`${repertoire}/`, racine))).sort()) {
    const octets = await readFile(new URL(`${repertoire}/${fichier}`, racine));
    const { source, texte, dateDoc } = await parseDocument(fichier, octets);
    const { masque, n } = masquer(texte);
    const cle = /CR_AG/.test(fichier) ? "secretaire" : /tresorerie/.test(fichier) ? "tresorier" : /gala|devis/.test(fichier) && repertoire === "bde" ? "respo_event" : "commun";
    const mois = fichier.match(/^\d{4}-\d{2}/)?.[0];

    // On stocke le texte masqué, jamais l'original.
    const chemin = `${asso.id}/seed/${fichier}.txt`;
    ok(await db.storage.from("docs").upload(chemin, masque, { contentType: "text/plain; charset=utf-8", upsert: true }));
    const [doc] = await inserer("documents", {
      asso_id: asso.id,
      dossier_id: await dossier(asso.id, cle),
      titre: fichier,
      source,
      storage_path: chemin,
      contenu: masque,
      masked_count: n,
      date_doc: dateDoc ?? (mois ? `${mois}-01` : null),
    });

    const morceaux = decouper(masque);
    const embeddings = GEMINI_API_KEY ? await embedDocuments(morceaux) : [];
    await inserer("chunks", morceaux.map((contenu, position) => ({
      document_id: doc.id, asso_id: asso.id, position, contenu, embedding: embeddings[position] ?? null,
    })));
    total++;
  }
}

// ----- Événements (tournoi foot et soirée BDE : même soir, même lieu) -----
await inserer("evenements", [
  { asso_id: foot.id, titre: "Tournoi inter-promos", lieu: "Gymnase du campus", debut: "2027-01-22T18:00:00+01:00", fin: "2027-01-22T23:00:00+01:00" },
  { asso_id: bde.id, titre: "Soirée d'hiver", lieu: "Gymnase du campus", debut: "2027-01-22T20:00:00+01:00", fin: "2027-01-23T01:00:00+01:00" },
  { asso_id: bde.id, titre: "Gala 2027", lieu: "L'Orangerie", debut: "2027-03-12T19:30:00+01:00", fin: "2027-03-13T02:00:00+01:00" },
  { asso_id: solidaire.id, titre: "Collecte alimentaire", lieu: "Hall principal", debut: "2026-12-12T10:00:00+01:00", fin: "2026-12-12T17:00:00+01:00" },
].map((e) => ({ ...e, espace_id: espace.id })));

// ----- Accès à transmettre (jamais de mot de passe) et passation en cours -----
await inserer("acces", [
  { asso_id: bde.id, service: "Banque", description: "Compte courant de l'association", poste: "tresorier", detenteur_id: ids.sarah },
  { asso_id: bde.id, service: "Instagram", description: "Compte officiel du BDE", poste: "communication", detenteur_id: ids.sarah },
  { asso_id: bde.id, service: "HelloAsso", description: "Billetterie du gala", poste: "respo_event", detenteur_id: ids.sarah },
]);
await inserer("passations", {
  asso_id: bde.id,
  poste: "president",
  sortant_id: ids.sarah,
  entrant_id: ids.mehdi,
  checklist: [
    { label: "Déclarer le nouveau bureau en préfecture", fait: false },
    { label: "Transmettre la signature bancaire", fait: false },
    { label: "Remettre les contacts partenaires", fait: true },
  ],
});

console.log(`OK : 3 assos, ${COMPTES.length} comptes (<login>@example.org), ${total} documents${GEMINI_API_KEY ? "" : " SANS embeddings (GEMINI_API_KEY absente)"}`);
