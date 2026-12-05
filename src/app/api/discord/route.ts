import { after, NextResponse } from "next/server";
import {
  COMMANDES_LISTE,
  envoyerReponse,
  repondreDepuisMemoire,
  repondreListe,
  signatureValide,
  type CommandeListe,
} from "@/lib/discord";

type Interaction = {
  type: number;
  token: string;
  application_id: string;
  guild_id?: string;
  data?: { name?: string; options?: { name: string; value: string }[] };
};

/** Point d'entrée des interactions Discord (Interactions Endpoint URL du bot). */
export async function POST(request: Request) {
  const corps = await request.text();
  const ok = signatureValide(
    corps,
    request.headers.get("x-signature-ed25519"),
    request.headers.get("x-signature-timestamp"),
  );
  if (!ok) return new NextResponse("signature invalide", { status: 401 });

  const interaction = JSON.parse(corps) as Interaction;

  if (interaction.type === 1) return NextResponse.json({ type: 1 }); // PING

  if (interaction.type === 2 && interaction.data?.name === "question") {
    const question = interaction.data.options?.find((o) => o.name === "texte")?.value ?? "";
    // Réponse différée (Discord impose 3 s) puis complétée en arrière-plan.
    after(async () => {
      const texte = await repondreDepuisMemoire(interaction.guild_id, question);
      await envoyerReponse(interaction.application_id, interaction.token, texte).catch(console.error);
    });
    return NextResponse.json({ type: 5 });
  }

  const liste = interaction.data?.name as CommandeListe;
  if (interaction.type === 2 && COMMANDES_LISTE.includes(liste)) {
    after(async () => {
      const texte = await repondreListe(interaction.guild_id, liste);
      await envoyerReponse(interaction.application_id, interaction.token, texte).catch(console.error);
    });
    // flags 64 : réponse visible seulement par la personne qui demande.
    return NextResponse.json({ type: 5, data: { flags: 64 } });
  }

  return NextResponse.json({ type: 4, data: { content: "Commande inconnue." } });
}
