import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";

const name = process.env.NEXT_PUBLIC_APP_NAME ?? "Clarillo";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://clarillo.com"),
  title: { default: `${name}: risponde ai tuoi clienti su WhatsApp mentre lavori`, template: `%s | ${name}` },
  description:
    "Clarillo risponde ai clienti della tua attività su WhatsApp in pochi secondi, fissa gli appuntamenti, segna tutto nei contatti e ti ricorda chi richiamare. Per artigiani, studi, saloni e centri estetici. Prima delle cose importanti chiede a te.",
  openGraph: { type: "website", locale: "it_IT", siteName: name },
  // Aggiunto alla schermata Home dell'iPhone: a tutto schermo, con il nome breve.
  appleWebApp: { capable: true, title: name, statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#1D3FA6",
  // Contenuti fino ai bordi sui telefoni con la tacca; la barra in basso usa safe-area-inset.
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
