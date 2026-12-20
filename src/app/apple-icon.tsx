import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #141418 0%, #09090b 100%)",
        }}
      >
        <div
          style={{
            width: 112,
            height: 112,
            borderRadius: 28,
            background: "#38bdf8",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            boxShadow: "0 12px 32px rgba(56, 189, 248, 0.35)",
          }}
        >
          <div style={{ width: 9, height: 26, borderRadius: 99, background: "#09090b" }} />
          <div style={{ width: 9, height: 52, borderRadius: 99, background: "#09090b" }} />
          <div style={{ width: 9, height: 68, borderRadius: 99, background: "#09090b" }} />
          <div style={{ width: 9, height: 42, borderRadius: 99, background: "#09090b" }} />
          <div style={{ width: 9, height: 24, borderRadius: 99, background: "#09090b" }} />
        </div>
      </div>
    ),
    { ...size }
  );
}
