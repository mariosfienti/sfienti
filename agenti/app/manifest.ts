import type { MetadataRoute } from "next";

/** Clarillo aggiunto alla schermata Home: si apre a tutto schermo sulla Dashboard. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Clarillo",
    short_name: "Clarillo",
    description: "Il tuo team di agenti: clienti, agenda, preventivi e cose da approvare.",
    id: "/dashboard",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "it",
    background_color: "#F3F5FA",
    theme_color: "#1D3FA6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Da approvare", url: "/approvare", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Manager", url: "/manager", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Agenda", url: "/agenda", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
