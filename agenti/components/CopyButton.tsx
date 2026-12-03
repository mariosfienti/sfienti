"use client";

import { useState } from "react";

/** Copia un testo negli appunti (per i record DNS, lunghi e facili da sbagliare a mano). */
export default function CopyButton({ text, label = "Copia" }: { text: string; label?: string }) {
  const [fatto, setFatto] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setFatto(true);
          setTimeout(() => setFatto(false), 1800);
        } catch {
          /* appunti non disponibili: il testo resta selezionabile a mano */
        }
      }}
      className="shrink-0 rounded-md border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
    >
      {fatto ? "Copiato" : label}
    </button>
  );
}
