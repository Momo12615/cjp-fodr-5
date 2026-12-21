import { readFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

// Image d'aperçu quand le lien est partagé (WhatsApp, Facebook, X…).
export const alt = "Certificats du Club des Jeunes Programmeurs (CJP)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(path.join(process.cwd(), "public", "logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          background: "radial-gradient(circle at 30% 50%, #3a2100 0%, #000 60%)",
          color: "#fff",
          padding: "0 80px",
          gap: 64,
        }}
      >
        <img src={logoSrc} width={262} height={300} alt="" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 26, letterSpacing: 10, color: "#ff9800", textTransform: "uppercase" }}>
            Club des Jeunes Programmeurs
          </div>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, marginTop: 18, display: "flex", flexDirection: "column" }}>
            <span>Retrouvez votre</span>
            <span style={{ color: "#ff9800", fontStyle: "italic" }}>certificat</span>
          </div>
          <div style={{ fontSize: 30, color: "rgba(255,255,255,0.6)", marginTop: 26 }}>
            Téléchargement et vérification par QR code
          </div>
        </div>
      </div>
    ),
    size,
  );
}
