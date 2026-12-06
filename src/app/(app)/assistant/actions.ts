"use server";

import { askMemory, MESSAGE_QUOTA, QuotaError, type EchangePrecedent, type MemoryAnswer } from "@/lib/ai";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";

export async function poserQuestion(question: string, historique: EchangePrecedent[] = []): Promise<MemoryAnswer | { error: string }> {
  const q = question.trim();
  if (!q) return { error: "Pose une question." };
  if (q.length > 1000) return { error: "Question trop longue." };
  const membre = await requireMember((await getAssoActive())?.id);
  if (!membre.assoId) return { error: "Choisis d'abord une asso." };
  try {
    return await askMemory(
      membre.assoId,
      q,
      membre.role,
      historique.slice(-3).map((e) => ({ question: String(e.question).slice(0, 500), answer: String(e.answer).slice(0, 1500) })),
    );
  } catch (e) {
    console.error("assistant", e);
    if (e instanceof QuotaError) return { error: MESSAGE_QUOTA };
    return { error: "L'assistant est indisponible, réessaie dans un instant." };
  }
}
