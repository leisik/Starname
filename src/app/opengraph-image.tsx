import { ImageResponse } from "next/og";

export const alt = "Starname – guess the actor from a photo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The picture shown when a link to the site is shared.
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#0a0a0a", color: "#ededed" }}>
        <svg width="150" height="150" viewBox="0 0 64 64">
          <path fill="#fbbf24" d="M32 10l6.2 14.1 15.3 1.5-11.5 10.2 3.3 15L32 43l-13.3 7.8 3.3-15-11.5-10.2 15.3-1.5z" />
        </svg>
        <div style={{ display: "flex", fontSize: 130, marginTop: 16 }}>
          Star<span style={{ color: "#fbbf24" }}>name</span>
        </div>
        <div style={{ fontSize: 44, color: "#a3a3a3" }}>Guess the actor from a photo</div>
      </div>
    ),
    size,
  );
}
