import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"],
        mano: ['"Kalam"', "cursive"],
      },
      colors: {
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
