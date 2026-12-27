import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "linear-gradient(135deg, #FAF7F2 0%, #EFE2D0 100%)",
          color: "#1C1917",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: 28,
            fontWeight: 700,
            color: "#C2410C",
          }}
        >
          <span>Vibears Gifts</span>
          <span>•</span>
          <span>gifts.vibears.in</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.08 }}>
            Personalized Gifts Crafted in 300 DPI, Delivered Across India
          </div>
          <div style={{ fontSize: 28, color: "#57534E" }}>
            11oz Sublimation Mugs • 100% Cotton DTG Apparel • Laser-Engraved Plaques
          </div>
        </div>
        <div style={{ fontSize: 22, color: "#78716C" }}>
          Live Canvas Preview • Pan-India Courier Quotes • 3-Point Quality Check
        </div>
      </div>
    ),
    { ...size }
  );
}
