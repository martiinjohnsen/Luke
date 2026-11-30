import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Luke · Adventskalender",
    short_name: "Luke",
    description:
      "Små luker, store gleder. Personlige adventskalendere til noen du er glad i.",
    start_url: "/calendars",
    scope: "/",
    display: "standalone",
    background_color: "#f8f7f2",
    theme_color: "#655078",
    lang: "nb",
    icons: [
      {
        src: "/icons/luke-192-v4.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/luke-512-v4.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/luke-maskable-512-v4.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
