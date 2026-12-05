import { NextResponse } from "next/server";
import { askMemory, searchChunks } from "@/lib/ai";
import { askClaude, CLAUDE_MODEL } from "@/lib/ai/claude";
import { embedQuery } from "@/lib/ai/embeddings";
import { getCurrentMember } from "@/lib/auth";
import { getContexte } from "@/lib/espaces";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Controle = { ok: boolean; ms: number; detail?: string };

/** Message d'erreur sans rien qui ressemble à une clé ou un jeton. */
const masquer = (e: unknown) =>
  (e instanceof Error ? e.message : String(e))
    .replace(/AIza[\w-]+|eyJ[\w.-]+|sk-[\w-]+|https:\/\/discord\.com\/api\/webhooks\/\S+/g, "***")
    .slice(0, 300);

async function controler(test: () => Promise<string | void>): Promise<Controle> {
  const debut = Date.now();
  try {
    const detail = await test();
    return { ok: true, ms: Date.now() - debut, ...(detail ? { detail } : {}) };
  } catch (e) {
    console.error("sante", e);
    return { ok: false, ms: Date.now() - debut, detail: masquer(e) };
  }
}

const base = () =>
  controler(async () => {
    const { error } = await createAdminClient().from("espaces").select("id", { head: true, count: "exact" });
    if (error) throw new Error(error.message);
  });

async function discord(url: string | undefined, jeton?: string) {
  if (!url) return "non configuré";
  const res = await fetch(url, { headers: jeton ? { Authorization: `Bot ${jeton}` } : {}, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Discord ${res.status}`);
  return "joignable";
}

/**
 * Public : la base répond-elle ? Admin d'espace connecté : diagnostic détaillé
 * (variables, génération, embeddings, recherche, assistant sur l'asso active, Discord).
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: admin } = user
    ? await supabase.from("membres").select("espace_id").eq("user_id", user.id).eq("role", "admin_espace").limit(1)
    : { data: null };

  const etatBase = await base();
  if (!admin?.length) {
    return NextResponse.json({ ok: etatBase.ok }, { status: etatBase.ok ? 200 : 503 });
  }

  const { active } = await getContexte();
  const membre = active ? await getCurrentMember(active.id) : null;
  const question = `Quel traiteur pour le gala ? (contrôle ${Date.now()})`;
  const surAsso = (test: (assoId: string, role: NonNullable<typeof membre>["role"]) => Promise<string>) =>
    controler(async () => {
      if (!active || !membre) return "aucune asso active";
      return test(active.id, membre.role);
    });

  const controles = {
    base: etatBase,
    generation: await controler(async () => {
      await askClaude({ messages: [{ role: "user", content: "Réponds seulement : ok" }], maxTokens: 10 });
      return CLAUDE_MODEL;
    }),
    embeddings: await controler(async () => `${(await embedQuery(question)).length} dimensions`),
    recherche: await surAsso(async (id, role) => `${(await searchChunks(id, question, role)).length} extraits`),
    assistant: await surAsso(async (id, role) => `${(await askMemory(id, question, role)).answer.length} caractères`),
    discordWebhook: await controler(() => discord(process.env.DISCORD_WEBHOOK_URL)),
    discordBot: await controler(() =>
      discord(
        process.env.DISCORD_BOT_TOKEN ? "https://discord.com/api/v10/users/@me" : undefined,
        process.env.DISCORD_BOT_TOKEN,
      ),
    ),
  };
  // Présence seulement, jamais les valeurs.
  const variables = Object.fromEntries(
    ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "GEMINI_API_KEY", "CRON_SECRET"].map(
      (nom) => [nom, Boolean(process.env[nom])],
    ),
  );
  const ok = Object.values(controles).every((c) => c.ok);
  return NextResponse.json({ ok, asso: active?.nom ?? null, variables, controles }, { status: ok ? 200 : 503 });
}
