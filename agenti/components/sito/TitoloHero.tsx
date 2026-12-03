"use client";

import { motion, useReducedMotion } from "motion/react";

/** Il titolo d'apertura entra parola per parola: l'unico momento coreografato al caricamento. */
export default function TitoloHero({ righe }: { righe: string[] }) {
  const ridotto = useReducedMotion();
  let n = 0;
  return (
    <h1 className="text-[2.9rem] font-extrabold leading-[0.95] tracking-[-0.045em] text-white sm:text-[4.6rem] lg:text-[5.4rem]">
      {righe.map((riga, r) => (
        <span key={r} className={`block ${r === righe.length - 1 ? "text-segnale" : ""}`}>
          {riga.split(" ").map((parola) => {
            const i = n++;
            return (
              <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                <motion.span
                  className="inline-block"
                  initial={ridotto ? false : { y: "105%" }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.08 + i * 0.07, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  {parola}&nbsp;
                </motion.span>
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}
