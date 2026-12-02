import type { Metadata } from "next";
import "./globals.css";

const name = process.env.NEXT_PUBLIC_APP_NAME ?? "Agenti";

export const metadata: Metadata = {
  title: name,
  description: "Un team di agenti IA che risponde ai tuoi clienti e ti porta nuovi contatti.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
