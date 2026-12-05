"use server";

import { askMemory, type MemoryAnswer } from "@/lib/ai";
import { requireMember } from "@/lib/auth";

export async function poserQuestion(question: string): Promise<MemoryAnswer | { error: string }> {
  const q = question.trim();
  if (!q) return { error: "Pose une question." };
  if (q.length > 1000) return { error: "Question trop longue." };
  const membre = await requireMember();
  if (!membre.assoId) return { error: "Choisis d'abord une asso." };
  try {
    return await askMemory(membre.assoId, q, membre.role);
  } catch {
    return { error: "L'assistant est indisponible, réessaie dans un instant." };
  }
}
