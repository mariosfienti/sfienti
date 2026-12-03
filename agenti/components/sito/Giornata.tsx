"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, useState } from "react";

type Momento = {
  ora: string;
  minuti: number; // dall'inizio della giornata, per la riga del tempo
  titolo: string;
  testo: string;
  scena: React.ReactNode;
};

const Bolla = ({ da, children, tono = "in" }: { da?: string; children: React.ReactNode; tono?: "in" | "out" }) => (
  <div
    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-snug text-white ${
      tono === "in" ? "self-start rounded-tl-md bg-notte-3" : "self-end rounded-tr-md bg-[#0F3B2A]"
    }`}
  >
    {da && <p className="text-[11px] font-semibold text-ambra">{da}</p>}
    {children}
  </div>
);

const Riga = ({ nome, testo, stato }: { nome: string; testo: string; stato: string }) => (
  <div className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-2.5">
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-white">{nome}</p>
      <p className="truncate text-xs text-nebbia">{testo}</p>
    </div>
    <span className="shrink-0 rounded-full bg-wa/15 px-2 py-0.5 text-[11px] font-medium text-wa">{stato}</span>
  </div>
);

const MOMENTI: Momento[] = [
  {
    ora: "07:40",
    minuti: 7 * 60 + 40,
    titolo: "Sei già al lavoro",
    testo: "Hai le mani occupate e il telefono in tasca. Un cliente nuovo chiede un preventivo.",
    scena: (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-wa text-xs font-bold text-notte">WA</span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">Lucia Verdi</p>
            <p className="truncate text-sm text-white/70">Buongiorno, quanto costa una finestra in PVC?</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    ora: "07:40",
    minuti: 7 * 60 + 41,
    titolo: "Clarillo risponde in pochi secondi",
    testo: "Con i tuoi prezzi e le tue regole. Chiede dove, quante e per quando, e propone un sopralluogo.",
    scena: (
      <div className="flex flex-col gap-2">
        <Bolla da="Lucia Verdi">Buongiorno, quanto costa una finestra in PVC?</Bolla>
        <Bolla tono="out">Buongiorno Lucia, sono l&apos;assistente virtuale di Infissi Bellini. Partono da 380 € al m², posa inclusa. In che zona si trova?</Bolla>
      </div>
    ),
  },
  {
    ora: "07:42",
    minuti: 7 * 60 + 42,
    titolo: "Segna tutto nei contatti",
    testo: "Chi è, cosa vuole, a che punto siete. Non serve ricordarselo, né scriverlo su un foglio.",
    scena: (
      <div className="rounded-2xl bg-white/5 p-4">
        <p className="text-xs text-nebbia">Scheda contatto</p>
        <p className="mt-1 text-lg font-semibold text-white">Lucia Verdi</p>
        <div className="mt-3 space-y-2 text-sm">
          {[["Cosa vuole", "4 finestre PVC"], ["Dove", "Perugia"], ["Fase", "Sopralluogo da fissare"]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-t border-white/5 pt-2">
              <span className="text-nebbia">{k}</span>
              <span className="text-right text-white">{v}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    ora: "13:10",
    minuti: 13 * 60 + 10,
    titolo: "Mentre pranzi, ne arrivano altri tre",
    testo: "Ognuno riceve una risposta subito, invece che stasera. Chi aspetta troppo, di solito scrive al concorrente.",
    scena: (
      <div className="space-y-2">
        <Riga nome="Marco Fedeli" testo="Fate anche zanzariere?" stato="risposto" />
        <Riga nome="Sara Bini" testo="Porta blindata, tempi?" stato="risposto" />
        <Riga nome="Condominio Aurora" testo="Preventivo per 12 finestre" stato="risposto" />
      </div>
    ),
  },
  {
    ora: "18:30",
    minuti: 18 * 60 + 30,
    titolo: "Due minuti, a fine giornata",
    testo: "Apri Clarillo e trovi le cose da decidere. Le leggi, tocchi Sì, fallo, e partono.",
    scena: (
      <div className="space-y-2">
        {["Ricontatto Lucia venerdì per il sopralluogo?", "Mando il catalogo zanzariere a Marco?", "Chiedo le misure al Condominio Aurora?"].map((t, i) => (
          <div key={t} className="flex items-center justify-between gap-3 rounded-xl border border-ambra/40 bg-ambra/[0.07] px-3 py-2.5">
            <p className="min-w-0 text-sm text-white">{t}</p>
            <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${i < 2 ? "bg-ambra text-notte" : "border border-white/20 text-white"}`}>
              {i < 2 ? "Sì, fallo" : "Da vedere"}
            </span>
          </div>
        ))}
      </div>
    ),
  },
  {
    ora: "22:05",
    minuti: 22 * 60 + 5,
    titolo: "La sera sei sul divano",
    testo: "Clarillo continua a rispondere, anche la domenica. Tu leggi domattina, se vuoi.",
    scena: (
      <div className="flex flex-col gap-2">
        <Bolla da="Anna Galli">Siete aperti anche il sabato?</Bolla>
        <Bolla tono="out">Sì, il sabato siamo aperti dalle 9 alle 13. Vuole passare a vedere i campioni?</Bolla>
      </div>
    ),
  },
];

const INIZIO = 7 * 60, FINE = 22 * 60 + 30;

export default function Giornata() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const liscio = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const [attivo, setAttivo] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setAttivo(Math.min(MOMENTI.length - 1, Math.max(0, Math.floor(v * MOMENTI.length))));
  });

  // Il pallino scorre sulla riga della giornata, da un momento all'altro
  const sinistra = useTransform(liscio, (v) => {
    const pos = Math.min(MOMENTI.length - 1, v * MOMENTI.length - 0.5);
    const i = Math.max(0, Math.floor(pos));
    const j = Math.min(MOMENTI.length - 1, i + 1);
    const f = Math.max(0, pos - i);
    const m = MOMENTI[i].minuti + (MOMENTI[j].minuti - MOMENTI[i].minuti) * f;
    return `${((m - INIZIO) / (FINE - INIZIO)) * 100}%`;
  });

  const m = MOMENTI[attivo];

  return (
    <>
      {/* Schermi grandi: la sezione si ferma e la giornata scorre con la rotellina */}
      <div ref={ref} className="relative hidden lg:block" style={{ height: `${MOMENTI.length * 70}vh` }}>
        <div className="sticky top-0 flex h-screen items-center">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_1fr] items-center gap-16 px-6">
            <div>
              <p className="text-sm font-medium text-segnale-scuro">Una giornata con Clarillo</p>
              <div className="relative mt-4 h-[5.5rem] overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.p
                    key={m.ora + attivo}
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: "-100%", opacity: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 28 }}
                    className="absolute font-mono text-[5rem] font-medium leading-none tracking-[-0.04em] text-inchiostro tabular-nums"
                  >
                    {m.ora}
                  </motion.p>
                </AnimatePresence>
              </div>

              <div className="relative mt-6 h-8">
                <div className="absolute inset-x-0 top-3.5 h-px bg-inchiostro/15" />
                {MOMENTI.map((x, i) => (
                  <span
                    key={i}
                    className={`absolute top-2.5 h-2.5 w-px ${i <= attivo ? "bg-segnale-scuro" : "bg-inchiostro/25"}`}
                    style={{ left: `${((x.minuti - INIZIO) / (FINE - INIZIO)) * 100}%` }}
                  />
                ))}
                <motion.span className="absolute top-[7px] -ml-2 h-4 w-4 rounded-full border-[3px] border-luce bg-segnale-scuro shadow" style={{ left: sinistra }} />
                <div className="absolute inset-x-0 top-6 flex justify-between font-mono text-[11px] text-grafite">
                  <span>07:00</span><span>12:00</span><span>17:00</span><span>22:30</span>
                </div>
              </div>

              <div className="relative mt-12 min-h-[9rem]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={attivo} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
                    <h3 className="text-[2.2rem] font-bold leading-[1.05] tracking-[-0.03em] text-inchiostro">{m.titolo}</h3>
                    <p className="mt-3 max-w-md text-[1.12rem] leading-relaxed text-grafite">{m.testo}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-6 rounded-[2.5rem] bg-segnale/10 blur-2xl" aria-hidden="true" />
              <div className="scuro relative min-h-[22rem] overflow-hidden rounded-[2rem] border border-notte-3 p-6 shadow-[0_40px_90px_-30px_rgba(10,16,36,0.55)]">
                <div className="mb-5 flex items-center justify-between font-mono text-xs text-nebbia">
                  <span>{m.ora}</span>
                  <span className="flex items-center gap-2 text-wa">
                    <span className="punto-vivo relative inline-block h-1.5 w-1.5 rounded-full bg-wa" />
                    Clarillo attivo
                  </span>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={attivo}
                    initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -16, filter: "blur(6px)" }}
                    transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
                  >
                    {m.scena}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Telefono e tablet: la stessa giornata, una scena sotto l'altra */}
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:hidden">
        <p className="text-sm font-medium text-segnale-scuro">Una giornata con Clarillo</p>
        <ol className="mt-8 space-y-12 border-l border-inchiostro/15 pl-6">
          {MOMENTI.map((x, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0.35, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ amount: 0.5, once: true }}
              transition={{ duration: 0.5 }}
              className="relative"
            >
              <span className="absolute -left-[29px] top-2 h-2.5 w-2.5 rounded-full bg-segnale-scuro ring-4 ring-luce" />
              <p className="font-mono text-2xl text-inchiostro">{x.ora}</p>
              <h3 className="mt-2 text-2xl font-bold tracking-[-0.02em]">{x.titolo}</h3>
              <p className="mt-2 text-[1.05rem] leading-relaxed text-grafite">{x.testo}</p>
              <div className="scuro mt-5 rounded-3xl p-4">{x.scena}</div>
            </motion.li>
          ))}
        </ol>
      </div>
    </>
  );
}
