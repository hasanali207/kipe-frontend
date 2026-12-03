import type { MetadataRoute } from "next";

// Install COTEX as an app (phone home screen / desktop). Works with the service worker in public/sw.js.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "COTEX Cameroun",
    short_name: "COTEX",
    description:
      "COTEX Cameroun : suivi des expéditions, cotations et gestion logistique, même hors ligne.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f3f8fc",
    theme_color: "#2384c6",
    lang: "fr",
    categories: ["business", "productivity", "logistics"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Scan",
        short_name: "Scan",
        url: "/dashboard/scan",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Expéditions",
        short_name: "Expéditions",
        url: "/dashboard/shipments",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Suivi",
        short_name: "Suivi",
        url: "/tracking",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
