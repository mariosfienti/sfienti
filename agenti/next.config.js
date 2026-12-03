/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Il repo contiene anche il sito personale con un suo package-lock: senza questa riga
  // Next potrebbe considerare la cartella superiore come radice e spostare server.js.
  outputFileTracingRoot: __dirname,
  // Import dei contatti da CSV (fino a 5 MB) passa da una Server Action.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  // Il service worker delle notifiche: sempre la versione nuova, mai da cache.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
