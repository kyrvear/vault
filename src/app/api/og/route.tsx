import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";


export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = searchParams.get("title") || "Vault.";
  const subtitle = searchParams.get("subtitle") || "Independent Music & Creator Vault";
  const kind = searchParams.get("kind") || "VAULT.";
  const cover = searchParams.get("cover") || "";
  const hue = searchParams.get("hue") || "200";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "64px 76px",
          background: "#09090b",
          position: "relative",
          fontFamily: "sans-serif",
          color: "#fafafa",
        }}
      >
        {/* Ambient Glow */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(circle at 75% 50%, hsla(${hue}, 85%, 45%, 0.35), transparent 65%)`,
          }}
        />

        {/* Left Info Column */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%", maxWidth: "620px", zIndex: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: "#38bdf8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
              }}
            >
              <div style={{ width: 4, height: 14, borderRadius: 99, background: "#09090b" }} />
              <div style={{ width: 4, height: 24, borderRadius: 99, background: "#09090b" }} />
              <div style={{ width: 4, height: 18, borderRadius: 99, background: "#09090b" }} />
            </div>
            <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.03em" }}>Vault.</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <span
              style={{
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.18em",
                color: "#38bdf8",
                textTransform: "uppercase",
              }}
            >
              {kind}
            </span>
            <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.03em" }}>
              {title.length > 28 ? title.slice(0, 28) + "…" : title}
            </div>
            <div style={{ fontSize: 30, fontWeight: 500, color: "rgba(255,255,255,0.65)" }}>
              {subtitle}
            </div>
          </div>

          <div style={{ fontSize: 20, color: "rgba(255,255,255,0.45)", fontWeight: 600 }}>
            vaultkyrve.vercel.app
          </div>
        </div>

        {/* Right Artwork Card */}
        <div
          style={{
            width: 420,
            height: 420,
            borderRadius: 36,
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `linear-gradient(135deg, hsl(${hue}, 80%, 50%), #18181b)`,
            boxShadow: "0 30px 80px rgba(0,0,0,0.8)",
            border: "2px solid rgba(255,255,255,0.16)",
            zIndex: 10,
          }}
        >
          {cover ? (
            <img src={cover} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <div style={{ fontSize: 96, fontWeight: 800, color: "rgba(255,255,255,0.85)" }}>
              {title[0]?.toUpperCase() || "V"}
            </div>
          )}
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
