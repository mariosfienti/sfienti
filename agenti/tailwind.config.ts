import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"],
        mono: ['"Geist Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
        // Sito: la notte in cui arrivano i messaggi, il segnale dell'agente, il verde dell'inviato, l'ambra del "sì, fallo".
        notte: { DEFAULT: "#0A1024", 2: "#111A36", 3: "#1A2550" },
        luce: "#F3F5FA",
        segnale: { DEFAULT: "#6B93FF", scuro: "#3D63E0" },
        wa: "#2FD17C",
        ambra: "#FFB547",
        nebbia: "#8C97B8",
        // Il quaderno: carta, quadretti, biro, evidenziatore, penna rossa.
        carta: "#F6F8FA",
        quadretti: "#E3E9F1",
        biro: { DEFAULT: "#1D3FA6", scuro: "#152F7D", chiaro: "#E8EDFA" },
        inchiostro: "#1A2233",
        grafite: "#566074",
        evidenziatore: "#FFE45C",
        rosso: "#C8322B",
        inviato: "#16794C",
      },
    },
  },
  plugins: [],
} satisfies Config;
