import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Leia Speed Coach",
    short_name: "Speed Coach",
    description: "Private training, PT and clip review for Leia.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b1b2b",
    theme_color: "#0b1b2b",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
