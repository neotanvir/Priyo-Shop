import { ImageResponse } from "next/og";

export const alt = "Priyo Shop — affordable shawls for women and men";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The default OG font has no Bengali glyphs, so this share image uses Latin text only.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #fdf8f1 0%, #fdf0f4 100%)",
        }}
      >
        <div style={{ display: "flex", fontSize: 112, fontWeight: 800, color: "#a61e4d" }}>PRIYO SHOP</div>
        <div style={{ marginTop: 20, fontSize: 36, color: "#2b2b30", display: "flex" }}>
          Affordable shawls for women and men
        </div>
        <div
          style={{
            marginTop: 44,
            padding: "14px 36px",
            borderRadius: 999,
            background: "#a61e4d",
            color: "#ffffff",
            fontSize: 28,
            fontWeight: 600,
            display: "flex",
          }}
        >
          priyo-shop.xyz
        </div>
      </div>
    ),
    { ...size },
  );
}
