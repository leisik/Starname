import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// The home screen icon on phones; iOS rounds the corners itself.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a0a0a" }}>
        <svg width="140" height="140" viewBox="0 0 64 64">
          <path fill="#fbbf24" d="M32 10l6.2 14.1 15.3 1.5-11.5 10.2 3.3 15L32 43l-13.3 7.8 3.3-15-11.5-10.2 15.3-1.5z" />
        </svg>
      </div>
    ),
    size,
  );
}
