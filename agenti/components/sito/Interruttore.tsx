"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

/** "L'ultima parola è tua": l'interruttore della risposta automatica, da provare. */
export default function Interruttore() {
  const [auto, setAuto] = useState(false);
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <div>
        <button
          type="button"
          role="switch"
          aria-checked={auto}
          onClick={() => setAuto((a) => !a)}
          className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-left hover:border-white/25"
        >
          <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300 ${auto ? "bg-wa" : "bg-white/15"}`}>
            <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 32 }}
              className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow ${auto ? "right-1" : "left-1"}`} />
          </span>
          <span>
            <span className="block text-lg font-semibold text-white">Risposta automatica</span>
            <span className="block text-sm text-nebbia">{auto ? "Accesa: risponde subito" : "Spenta: approvi tu ogni risposta"}</span>
          </span>
        </button>
        <AnimatePresence mode="wait">
          <motion.p key={String(auto)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="mt-6 max-w-md text-[1.1rem] leading-relaxed text-white/75">
            {auto
              ? "Quando ti fidi, Clarillo risponde da solo in pochi secondi. Tu rileggi le conversazioni quando vuoi e lo spegni con un tocco."
              : "Clarillo prepara la risposta e te la mostra. La leggi, tocchi Sì, fallo e parte. È l'impostazione dei primi giorni."}
          </motion.p>
        </AnimatePresence>
        <p className="mt-6 max-w-md border-t border-white/10 pt-5 text-white/60">
          In entrambi i casi, niente che costi soldi parte senza il tuo ok.
        </p>
      </div>

      <div className="relative h-[17rem] overflow-hidden rounded-[2rem] border border-white/10 bg-notte-2 p-5">
        <div className="rounded-2xl rounded-tl-md bg-notte-3 px-3.5 py-2.5 text-[14px] text-white sm:max-w-[80%]">
          <p className="text-[11px] font-semibold text-ambra">Sara Bini</p>
          Che tempi avete per una porta blindata?
        </div>
        <AnimatePresence mode="wait">
          {auto ? (
            <motion.div key="auto" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}
              className="ml-auto mt-3 rounded-2xl rounded-tr-md bg-[#0F3B2A] px-3.5 py-2.5 text-[14px] text-white sm:max-w-[80%]">
              Di solito 3 settimane dall&apos;ordine, posa compresa. Vuole che le mandiamo un tecnico per le misure?
              <span className="mt-1 block text-right text-[10px] text-wa">inviato subito</span>
            </motion.div>
          ) : (
            <motion.div key="manuale" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}
              className="absolute inset-x-5 bottom-5 rounded-2xl border border-ambra/50 bg-notte p-4">
              <p className="text-sm font-medium text-ambra">Risposta pronta per Sara</p>
              <p className="mt-1 line-clamp-2 text-sm text-white/80">Di solito 3 settimane dall&apos;ordine, posa compresa. Vuole che le mandiamo un tecnico per le misure?</p>
              <div className="mt-3 flex gap-2">
                <span className="rounded-lg bg-ambra px-3 py-1.5 text-sm font-semibold text-notte">Sì, fallo</span>
                <span className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-semibold text-white">Modifica</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
