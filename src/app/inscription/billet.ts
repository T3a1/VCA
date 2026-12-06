import QRCode from "qrcode";

export const CODE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Adresse que lit le bureau en scannant le billet. */
export const lienPointage = (origine: string, evenementId: string, code: string) =>
  `${origine}/inscription/gestion/${evenementId}/pointage?code=${code}`;

/** QR code en image (data URL), généré côté serveur. */
export const qrCode = (contenu: string) => QRCode.toDataURL(contenu, { margin: 1, width: 320, errorCorrectionLevel: "M" });
