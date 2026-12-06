"use server";

import { MESSAGE_QUOTA, QuotaError } from "@/lib/ai";
import { genererQuiz } from "@/lib/ai/quiz";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import type { QuestionQuiz } from "@/lib/quiz";
import { createClient } from "@/lib/supabase/server";
import { POSTES } from "../postes";
import { fichesDuPoste } from "./fiches";

/** Génère un quiz de 5 questions pour un poste. Rien n'est enregistré. */
export async function lancerQuiz(poste: string): Promise<{ error: string } | { questions: QuestionQuiz[] }> {
  if (!POSTES[poste]) return { error: "Poste inconnu." };
  const m = await requireMember((await getAssoActive())?.id); // redirige si non connecté : hors du try
  if (!m.assoId || (m.role !== "bureau" && m.role !== "ancien")) return { error: "Le quiz est réservé au bureau et aux anciens." };
  try {
    const fiches = await fichesDuPoste(await createClient(), m.assoId, poste);
    if (fiches.length === 0) return { error: "Ce poste n'a pas encore de fiche : génère d'abord sa fiche de poste dans l'onglet Postes." };
    return { questions: await genererQuiz(POSTES[poste].label, fiches) };
  } catch (e) {
    return { error: e instanceof QuotaError ? MESSAGE_QUOTA : "Le quiz est indisponible, réessaie dans un instant." };
  }
}
