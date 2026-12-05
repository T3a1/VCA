import { ImageResponse } from "next/og";

export const alt = "Passation, la mémoire de votre asso";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#f4eadd", color: "#3b2a20", border: "12px solid #3b2a20" }}>
        <div style={{ display: "flex", fontSize: 130, fontWeight: 700, textTransform: "uppercase", background: "#edb052", padding: "0 24px", alignSelf: "flex-start" }}>Passation</div>
        <div style={{ display: "flex", fontSize: 54, marginTop: 40 }}>La mémoire de votre asso, transmise d’un bureau à l’autre.</div>
        <div style={{ display: "flex", fontSize: 36, marginTop: 40, color: "#a84826" }}>Wiki · Tâches · Passation · Assistant</div>
      </div>
    ),
    size,
  );
}
