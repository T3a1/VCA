import { createHmac } from "node:crypto";

/** Serveur Jitsi public utilisé pour la visio des réunions (sans compte ni clé). */
export const JITSI = "https://meet.jit.si";

/**
 * Nom de salle non devinable : `assohub-` + 20 caractères hex d'un HMAC-SHA256 de l'id de réunion.
 * Seul quelqu'un qui ouvre la fiche (membre de l'asso) le connaît. Serveur uniquement (secret).
 */
export function nomSalle(reunionId: string, secret: string): string {
  if (!reunionId) throw new Error("Identifiant de réunion vide.");
  if (!secret) throw new Error("Secret de visio vide.");
  const empreinte = createHmac("sha256", secret).update(`visio:${reunionId.toLowerCase()}`).digest("hex");
  return `assohub-${empreinte.slice(0, 20)}`;
}

/** URL de la salle avec sa configuration en fragment (non transmis au serveur Jitsi dans les journaux HTTP). */
export function urlSalle(salle: string, { nom, camera = false }: { nom: string; camera?: boolean }): string {
  const config: [string, unknown][] = [
    ["config.startWithVideoMuted", !camera],
    ["config.startWithAudioMuted", false],
    ["config.prejoinConfig.enabled", true],
    ["config.disableDeepLinking", true],
    ["interfaceConfig.SHOW_JITSI_WATERMARK", false],
    ["userInfo.displayName", nom.trim().slice(0, 80)],
  ];
  const fragment = config.map(([cle, valeur]) => `${cle}=${encodeURIComponent(JSON.stringify(valeur))}`).join("&");
  return `${JITSI}/${encodeURIComponent(salle)}#${fragment}`;
}
