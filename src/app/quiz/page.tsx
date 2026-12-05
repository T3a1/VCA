import { Cadre } from "@/app/accueil/Cadre";
import { requireMember } from "@/lib/auth";
import { getAssoActive } from "@/lib/espaces";
import { Quiz } from "./Quiz";

export default async function PageQuiz() {
  await requireMember((await getAssoActive())?.id);
  return (
    <Cadre>
      <h1 className="mb-2 text-4xl">Quiz d'intégration</h1>
      <p className="mb-6 text-brun/80">Teste ce que tu sais de ton poste : 5 questions tirées des documents de l'asso.</p>
      <Quiz />
    </Cadre>
  );
}
