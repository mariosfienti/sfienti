/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Il repo contiene anche il sito personale con un suo package-lock: senza questa riga
  // Next potrebbe considerare la cartella superiore come radice e spostare server.js.
  outputFileTracingRoot: __dirname,
};

module.exports = nextConfig;
