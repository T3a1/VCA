// Données de démo « Campus Lille » (100 % fictives). Relançable : recrée l'espace.
// Réinitialiser la démo : npm run demo:reset (lit .env.local ; efface puis recrée l'espace « campus-lille »).
import { readdir, readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { embedDocuments } from "../../src/lib/ai/embeddings.ts";
import { parseDocument } from "../../src/lib/cloud/parsers.ts";
import { MODELES } from "./modeles.mts";
import { MODULES } from "../../src/lib/modules/index.ts";
import { echeance, obligationsPour, type TypeAsso } from "../../src/app/(app)/calendrier/obligations/referentiel.ts";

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

const documents = new Map<string, string>(); // fichier -> id, pour les sources du wiki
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

    documents.set(`${repertoire}/${fichier}`, doc.id);
    const morceaux = decouper(masque);
    const embeddings = GEMINI_API_KEY ? await embedDocuments(morceaux) : [];
    await inserer("chunks", morceaux.map((contenu, position) => ({
      document_id: doc.id, asso_id: asso.id, position, contenu, embedding: embeddings[position] ?? null,
    })));
    total++;
  }
}

// Dates toujours futures : si le premier événement est à moins de 7 jours, tout est décalé de semaines entières
// (jours de semaine et conflit conservés).
const SEMAINE = 7 * 24 * 3600 * 1000;
const decalage = Math.max(0, Math.ceil((Date.now() + SEMAINE - Date.parse("2026-12-12T10:00:00+01:00")) / SEMAINE)) * SEMAINE;
const decaler = (date: string) => new Date(Date.parse(date) + decalage).toISOString();

// ----- Événements (tournoi foot et soirée BDE : même soir, même lieu) -----
await inserer("evenements", [
  { asso_id: foot.id, titre: "Tournoi inter-promos", lieu: "Gymnase du campus", debut: "2027-01-22T18:00:00+01:00", fin: "2027-01-22T23:00:00+01:00" },
  { asso_id: bde.id, titre: "Soirée d'hiver", lieu: "Gymnase du campus", debut: "2027-01-22T20:00:00+01:00", fin: "2027-01-23T01:00:00+01:00" },
  { asso_id: bde.id, titre: "Gala 2027", lieu: "L'Orangerie", debut: "2027-03-12T19:30:00+01:00", fin: "2027-03-13T02:00:00+01:00" },
  { asso_id: solidaire.id, titre: "Collecte alimentaire", lieu: "Hall principal", debut: "2026-12-12T10:00:00+01:00", fin: "2026-12-12T17:00:00+01:00" },
  { asso_id: bde.id, titre: "Réunion de bureau de janvier", lieu: "Salle B12", debut: "2027-01-07T18:00:00+01:00", fin: "2027-01-07T20:00:00+01:00" },
  { asso_id: bde.id, titre: "Ouverture de la billetterie du gala", lieu: "En ligne", debut: "2027-01-15T12:00:00+01:00", fin: "2027-01-15T13:00:00+01:00" },
  { asso_id: foot.id, titre: "Match de championnat D2", lieu: "Stade municipal", debut: "2026-12-17T19:30:00+01:00", fin: "2026-12-17T21:30:00+01:00" },
  { asso_id: foot.id, titre: "Assemblée générale de mi-saison", lieu: "Salle B12", debut: "2027-02-04T18:30:00+01:00", fin: "2027-02-04T20:00:00+01:00" },
  { asso_id: solidaire.id, titre: "Maraude du vendredi", lieu: "Départ du hall principal", debut: "2026-12-18T19:00:00+01:00", fin: "2026-12-18T22:00:00+01:00" },
  { asso_id: solidaire.id, titre: "Tri des denrées collectées", lieu: "Local solidaire", debut: "2027-01-09T10:00:00+01:00", fin: "2027-01-09T13:00:00+01:00" },
].map((e) => ({ ...e, debut: decaler(e.debut), fin: decaler(e.fin), espace_id: espace.id })));

// ----- Accès à transmettre (jamais de mot de passe) et passation en cours -----
await inserer("acces", [
  { asso_id: bde.id, service: "Banque", description: "Compte courant de l'association", poste: "tresorier", detenteur_id: ids.sarah },
  { asso_id: bde.id, service: "Instagram", description: "Compte officiel du BDE", poste: "communication", detenteur_id: ids.sarah },
  { asso_id: bde.id, service: "HelloAsso", description: "Billetterie du gala", poste: "respo_event", detenteur_id: ids.sarah },
  { asso_id: foot.id, service: "Espace fédération", description: "Licences et affiliation", poste: "president", detenteur_id: ids.foot },
  { asso_id: foot.id, service: "Clés du gymnase", description: "Retrait à la loge avant 19h30", poste: "president", detenteur_id: ids.foot },
  { asso_id: solidaire.id, service: "Banque", description: "Compte courant de l'association", poste: "tresorier", detenteur_id: ids.solidaire },
  { asso_id: solidaire.id, service: "Portail subventions de la mairie", description: "Dépôt et suivi des dossiers", poste: "president", detenteur_id: ids.solidaire },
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
  entretien: [
    { role: "assistant", content: "Quelle est la chose que ton successeur ne doit surtout pas oublier ?" },
    { role: "user", content: "Réserver l'Orangerie dès septembre : la date de mars part vite. Et prévoir assez de bénévoles au vestiaire." },
  ],
  infos_a_transmettre: "- Réserver l'Orangerie dès septembre (caution 800 €).\n- Déposer le dossier FSDIE avant le 15 novembre.\n- Renforcer le vestiaire au gala.",
});
await inserer("passations", [
  {
    asso_id: foot.id, poste: "president", sortant_id: ids.foot,
    checklist: [
      { label: "Demander les créneaux au service des sports avant le 30 juin", fait: false },
      { label: "Transmettre les clés et l'accès à la fédération", fait: false },
      { label: "Faire le point sur les licences", fait: true },
    ],
  },
  {
    asso_id: solidaire.id, poste: "president", sortant_id: ids.solidaire,
    checklist: [
      { label: "Déclarer le nouveau bureau en préfecture", fait: false },
      { label: "Transmettre le suivi de la subvention municipale", fait: true },
      { label: "Présenter les lieux de collecte et de maraude", fait: false },
    ],
  },
]);

// ----- Obligations : échéances de l'année en cours, quelques-unes déjà faites -----
const aujourdhui = new Date().toISOString().slice(0, 10);
const assosTypees: [{ id: string }, TypeAsso][] = [[bde, "etudiante"], [foot, "sportive"], [solidaire, "caritative"]];
// Démo : tous les modules installés (une asso créée ensuite démarre avec le socle seul).
await inserer(
  "asso_modules",
  assosTypees.flatMap(([asso]) =>
    MODULES.filter((m) => m.categorie !== "socle").map((m) => ({ asso_id: asso.id, module_id: m.id })),
  ),
);
await inserer("obligations_asso", assosTypees.flatMap(([asso, type]) =>
  obligationsPour(type).map((o) => {
    const date = echeance(o.mois, aujourdhui);
    return { asso_id: asso.id, titre: o.titre, echeance: date, fait: date < aujourdhui };
  }),
));

// ----- Wiki (écrit à la main : conservé lors d'une régénération IA) -----
const fiche = (asso: { id: string }, categorie: "procedure" | "contact" | "partenaire" | "decision", titre: string, contenu: string, source: string) =>
  ({ asso_id: asso.id, categorie, titre, contenu, sources: [documents.get(source)].filter(Boolean), genere_par_ia: false });
await inserer("wiki_fiches", [
  fiche(bde, "procedure", "Organiser le gala", "1. Septembre : réserver l'Orangerie du Parc.\n2. Avant le 15 novembre : dossier FSDIE.\n3. Janvier : signer le devis traiteur (acompte 30 %).\n4. J-56 : ouvrir la billetterie.\n5. J-30 : débit de boissons et sécurité.\n6. J-10 : confirmer les couverts.\n7. J+15 : bilan et photos.", "bde/procedure_gala.md"),
  fiche(bde, "partenaire", "Maison Delattre (traiteur du gala)", "Cocktail dînatoire du gala. Couverts ajustables jusqu'à J-10, acompte de 30 %.", "bde/2026-01_devis_traiteur_gala.md"),
  fiche(bde, "decision", "AG 2026 : leçons du gala", "- Prévoir 2 bénévoles de plus au vestiaire.\n- Réserver l'Orangerie dès septembre.", "bde/2026-09_CR_AG.md"),
  fiche(foot, "procedure", "Réserver le gymnase", "- Créneaux à demander au service des sports avant le 30 juin.\n- Match exceptionnel : 3 semaines avant, avec l'attestation d'assurance.\n- Clés à retirer à la loge avant 19h30, à rendre avant 9h.", "foot/procedure_creneaux_matchs.md"),
  fiche(foot, "decision", "AG 2026 : montée en division 2", "Montée en division 2 universitaire. Maillots financés par un sponsor local. Éviter le jeudi soir, en concurrence avec les soirées du BDE.", "foot/2026-09_CR_AG.md"),
  fiche(solidaire, "decision", "AG 2026 : collecte élargie", "Collecte étendue aux produits d'hygiène. Subvention municipale acceptée.", "solidaire/2026-10_CR_AG.md"),
]);

// ----- Modèles : complète les dossiers manquants et remplace les checklists par celles du modèle -----
for (const [asso, type] of [[bde, "etudiante"], [foot, "sportive"], [solidaire, "caritative"]] as const) {
  const presents = ok(await db.from("dossiers").select("nom").eq("asso_id", asso.id)) as { nom: string }[];
  const manquants = MODELES[type].dossiers.filter((nom) => !presents.some((d) => d.nom === nom));
  await inserer("dossiers", manquants.map((nom) => ({ asso_id: asso.id, nom })));
  if (asso !== bde) {
    const checklist = MODELES[type].checklist.map((label, i) => ({ label, fait: i === 1 }));
    ok(await db.from("passations").update({ checklist }).eq("asso_id", asso.id).select());
  }
}

console.log(`Événements décalés de ${decalage / SEMAINE} semaine(s) ; conflit de démo le ${decaler("2027-01-22T20:00:00+01:00").slice(0, 10)}`);
console.log(`OK : 3 assos, ${COMPTES.length} comptes (<login>@example.org), ${total} documents${GEMINI_API_KEY ? "" : " SANS embeddings (GEMINI_API_KEY absente)"}`);
