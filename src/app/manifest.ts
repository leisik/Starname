import type { MetadataRoute } from "next";

// Lets phones add the game to the home screen and open it full screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Starname",
    short_name: "Starname",
    description: "See a famous actor's photo and type their full name.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
