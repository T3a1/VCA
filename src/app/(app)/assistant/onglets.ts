/** Onglets de l'assistant. Les questions sans réponse ne s'adressent qu'au bureau et aux anciens ; l'historique n'apparaît que si la base le gère. */
export function ongletsAssistant(role: string, historique = false) {
  const onglets = [{ href: "/assistant", label: "Discuter" }];
  if (historique) onglets.push({ href: "/assistant/historique", label: "Mes conversations" });
  if (role === "bureau" || role === "ancien") onglets.push({ href: "/assistant/questions", label: "Questions sans réponse" });
  if (role === "bureau" || role === "admin_espace") onglets.push({ href: "/assistant/agents", label: "Agents" });
  onglets.push({ href: "/assistant/modeles", label: "Modèles" });
  return onglets;
}
