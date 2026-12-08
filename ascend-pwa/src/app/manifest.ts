import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ascend — quests to tiers",
    short_name: "Ascend",
    description:
      "Turn your tasks into XP, climb 25 tiers, keep your streak alive, and stay fueled by endless motivation.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "fullscreen", "minimal-ui"],
    orientation: "portrait",
    background_color: "#06060b",
    theme_color: "#06060b",
    categories: ["productivity", "lifestyle", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today's quests", short_name: "Today", url: "/" },
      { name: "Motivation vault", short_name: "Quotes", url: "/?tab=quotes" },
    ],
  };
}
