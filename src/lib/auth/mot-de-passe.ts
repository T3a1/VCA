/** Code d'erreur d'un nouveau mot de passe, ou null s'il convient. */
export function verifierNouveau(nouveau: string, confirmation: string): "court" | "different" | null {
  if (nouveau.length < 8) return "court";
  return nouveau === confirmation ? null : "different";
}
