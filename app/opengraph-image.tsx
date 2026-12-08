import { ImageResponse } from "next/og";

export const alt = "C Suite Collision — Your shop's C-suite, on demand.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#FFFFFF",
          padding: 80,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="56" height="56" viewBox="0 0 32 32">
            <path d="M24.5 9.2A11 11 0 1 0 24.5 22.8" fill="none" stroke="#101110" strokeWidth="5" />
            <rect x="23" y="13" width="6" height="6" rx="1.25" fill="#A3F550" />
          </svg>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 600, letterSpacing: -2, color: "#101110" }}>
            csuite<span style={{ color: "#306B20" }}>.</span>
          </div>
          <div style={{ fontSize: 18, letterSpacing: 4, color: "#5C625B", marginLeft: 4 }}>COLLISION</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 92, lineHeight: 1, letterSpacing: -4, color: "#101110", fontWeight: 500 }}>
            Your shop.
          </div>
          <div style={{ fontSize: 92, lineHeight: 1.05, letterSpacing: -4, color: "#101110", fontWeight: 500 }}>
            Your unfair advantage.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 26, color: "#5C625B" }}>Business intelligence for collision repair shops.</div>
          <div style={{ display: "flex", width: 120, height: 12, background: "#A3F550", borderRadius: 3 }} />
        </div>
      </div>
    ),
    size,
  );
}
