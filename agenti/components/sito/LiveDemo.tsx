"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ATTIVITA, type Passo } from "./demo-scenari";
import { lanciaOnda } from "./SignalField";

// Fasi di un giro: il messaggio arriva, Clarillo ragiona, scrive, invia, compila la scheda, ti chiede.
const F = { attesa: 0, arrivo: 1, pensa: 2, scrive: 3, inviato: 4, scheda: 5, proposta: 6 } as const;

// Ordine del giro automatico: un messaggio per attività, poi il secondo.
const GIRO = [0, 1].flatMap((s) => ATTIVITA.map((_, a) => [a, s] as const));

function iniziali(nome: string) {
  return nome.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

export default function LiveDemo() {
  const radice = useRef<HTMLDivElement>(null);
  const bollaIn = useRef<HTMLDivElement>(null);
  const bollaOut = useRef<HTMLDivElement>(null);
  const cartaProposta = useRef<HTMLDivElement>(null);
  const visibile = useInView(radice, { once: true, amount: 0.25 });
  const ridotto = useReducedMotion();

  const [att, setAtt] = useState(0);
  const [sc, setSc] = useState(0);
  const [giro, setGiro] = useState(0);
  const [fase, setFase] = useState<number>(F.attesa);
  const [passi, setPassi] = useState(0);
  const [parole, setParole] = useState(0);
  const [decisione, setDecisione] = useState<"si" | "no" | null>(null);
  const automatico = useRef(true);
  const posizione = useRef(0);

  const attivita = ATTIVITA[att];
  const scenario = attivita.scenari[sc];
  const testoRisposta = scenario.risposta.split(" ");

  const decidi = useCallback((d: "si" | "no", daUtente: boolean) => {
    if (daUtente) automatico.current = false;
    setDecisione(d);
    lanciaOnda(cartaProposta.current, d === "si" ? "ambra" : "segnale");
  }, []);

  const avvia = useCallback((a: number, s: number, daUtente: boolean) => {
    if (daUtente) automatico.current = false;
    setAtt(a); setSc(s); setGiro((g) => g + 1);
  }, []);

  useEffect(() => {
    if (!visibile) return;
    let fermo = false;
    const attendi = (ms: number) => new Promise<boolean>((r) => setTimeout(() => r(!fermo), ms));
    const sc_ = ATTIVITA[att].scenari[sc];
    const nParole = sc_.risposta.split(" ").length;

    setDecisione(null); setPassi(0); setParole(0); setFase(F.attesa);

    if (ridotto) {
      setPassi(sc_.passi.length); setParole(nParole); setFase(F.proposta);
      return;
    }

    (async () => {
      if (!(await attendi(300))) return;
      setFase(F.arrivo);
      lanciaOnda(bollaIn.current, "segnale");
      if (!(await attendi(500))) return;
      setFase(F.pensa);
      for (let i = 0; i < sc_.passi.length; i++) {
        if (!(await attendi(i === 0 ? 350 : 560))) return;
        setPassi(i + 1);
      }
      if (!(await attendi(300))) return;
      setFase(F.scrive);
      for (let k = 1; k <= nParole; k++) {
        if (!(await attendi(42))) return;
        setParole(k);
      }
      setFase(F.inviato);
      lanciaOnda(bollaOut.current, "wa");
      if (!(await attendi(650))) return;
      setFase(F.scheda);
      if (!(await attendi(1100))) return;
      setFase(F.proposta);
      lanciaOnda(cartaProposta.current, "ambra");

      // Giro automatico finché il visitatore non tocca niente
      if (!(await attendi(2600)) || !automatico.current) return;
      decidi("si", false);
      if (!(await attendi(3600)) || !automatico.current) return;
      posizione.current = (posizione.current + 1) % GIRO.length;
      const [a, s] = GIRO[posizione.current];
      avvia(a, s, false);
    })();

    return () => { fermo = true; };
  }, [giro, visibile, ridotto, att, sc, avvia, decidi]);

  const passiInCorso = fase === F.pensa && passi < scenario.passi.length;

  return (
    <div ref={radice} className="relative">
      {/* Scelta dell'attività */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-nebbia">Attività di esempio:</span>
        {ATTIVITA.map((a, i) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={i === att}
            onClick={() => avvia(i, 0, true)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
              i === att
                ? "border-segnale bg-segnale/15 text-white"
                : "border-white/15 text-white/70 hover:border-white/40 hover:text-white"
            }`}
          >
            {a.settore}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)_minmax(0,1fr)]">
        {/* 1. Il telefono del cliente */}
        <div className="min-w-0">
          <Intestazione n={1} titolo="Il cliente scrive" attivo={fase >= F.arrivo && fase < F.pensa + 1} />
          <div className="mt-3 rounded-[2rem] border border-white/10 bg-[#0C1330] p-1.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]">
            <div className="overflow-hidden rounded-[1.6rem] bg-[#080D22]">
              <div className="flex items-center gap-3 border-b border-white/5 bg-white/[0.03] px-4 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-segnale-scuro text-xs font-bold text-white">
                  {iniziali(attivita.nome)}
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate font-semibold text-white">{attivita.nome}</p>
                  <p className="flex items-center gap-1.5 text-xs text-wa">
                    <span className="punto-vivo relative inline-block h-1.5 w-1.5 rounded-full bg-wa" />
                    risponde Clarillo
                  </p>
                </div>
              </div>

              <div className="flex h-[340px] flex-col justify-end gap-2 overflow-hidden px-3 pb-3">
                <p className="mx-auto mb-1 rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-white/50">Oggi</p>
                <AnimatePresence mode="popLayout">
                  {fase >= F.arrivo && (
                    <motion.div
                      key={`in-${giro}`}
                      ref={bollaIn}
                      layout
                      initial={{ opacity: 0, y: 14, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ type: "spring", stiffness: 420, damping: 30 }}
                      className="max-w-[88%] self-start rounded-2xl rounded-tl-md bg-notte-3 px-3 py-2 text-[14px] leading-snug text-white"
                    >
                      <p className="text-[11px] font-semibold text-ambra">{scenario.cliente}</p>
                      {scenario.messaggio}
                      <span className="ml-2 align-bottom text-[10px] text-white/40">{scenario.ora}</span>
                    </motion.div>
                  )}

                  {fase === F.pensa && (
                    <motion.div
                      key={`typing-${giro}`}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="flex gap-1 self-end rounded-2xl rounded-tr-md bg-[#0F3B2A] px-3.5 py-3"
                      aria-label="Clarillo sta scrivendo"
                    >
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          className="h-1.5 w-1.5 rounded-full bg-wa"
                          animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                        />
                      ))}
                    </motion.div>
                  )}

                  {fase >= F.scrive && (
                    <motion.div
                      key={`out-${giro}`}
                      ref={bollaOut}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="max-w-[90%] self-end rounded-2xl rounded-tr-md bg-[#0F3B2A] px-3 py-2 text-[14px] leading-snug text-white"
                    >
                      {testoRisposta.slice(0, parole).join(" ")}
                      {fase === F.scrive && <span className="cursore ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 bg-wa" />}
                      {fase >= F.inviato && (
                        <span className="ml-2 inline-flex items-center gap-1 align-bottom text-[10px] text-white/50">
                          {scenario.ora}
                          <svg viewBox="0 0 18 12" className="h-3 w-4 text-segnale" fill="none" aria-label="letto">
                            <path d="M1 6.5l3 3L10 3M7 9.5l1 0L15 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          <p className="mt-4 text-sm text-nebbia">Prova un altro messaggio:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {attivita.scenari.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => avvia(att, i, true)}
                className={`rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                  i === sc ? "border-white/30 bg-white/10 text-white" : "border-white/10 text-white/70 hover:border-white/30 hover:text-white"
                }`}
              >
                “{s.etichetta}”
              </button>
            ))}
          </div>
        </div>

        {/* 2. Il ragionamento */}
        <div className="min-w-0">
          <Intestazione n={2} titolo="Clarillo ci pensa" attivo={fase === F.pensa || fase === F.scrive} />
          <div className="mt-3 rounded-2xl border border-white/10 bg-notte-2/80 p-4 backdrop-blur sm:p-5">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <p className="font-semibold text-white">Agente risposte WhatsApp</p>
              <Stato fase={fase} />
            </div>
            <ol className="mt-4 space-y-3.5">
              {scenario.passi.map((p, i) => {
                const fatto = i < passi;
                const corrente = passiInCorso && i === passi;
                return (
                  <li key={`${giro}-${i}`} className={`flex gap-3 transition-opacity duration-300 ${fatto || corrente ? "opacity-100" : "opacity-30"}`}>
                    <Icona passo={p} fatto={fatto} corrente={corrente} />
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-white">{p.testo}</p>
                      <AnimatePresence>
                        {fatto && (
                          <motion.p
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="mt-0.5 font-mono text-[12.5px] text-nebbia"
                          >
                            {p.dettaglio}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/10 pt-3 font-mono text-[11.5px] text-nebbia">
              <span>usa solo il tuo profilo</span>
              <span>costo: 0,1 crediti</span>
            </div>
          </div>
        </div>

        {/* 3. Il titolare */}
        <div className="min-w-0">
          <Intestazione n={3} titolo="Tu decidi" attivo={fase >= F.scheda} />
          <div className="mt-3 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-notte-2/80 p-4 backdrop-blur sm:p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-nebbia">Scheda contatto</p>
                {fase >= F.scheda && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="rounded-full bg-segnale/15 px-2.5 py-0.5 text-xs font-medium text-segnale"
                  >
                    {scenario.scheda.fase}
                  </motion.span>
                )}
              </div>
              <p className="mt-1 text-lg font-semibold text-white">{fase >= F.scheda ? scenario.cliente : "In attesa del cliente"}</p>
              <dl className="mt-3 space-y-2 text-sm">
                {(
                  [
                    ["Cosa vuole", scenario.scheda.bisogno],
                    ["Da ricontattare", scenario.scheda.ricontatto],
                  ] as const
                ).map(([k, v], i) => (
                  <div key={k} className="flex justify-between gap-4 border-t border-white/5 pt-2">
                    <dt className="shrink-0 text-nebbia">{k}</dt>
                    <dd className="min-w-0 text-right text-white">
                      {fase >= F.scheda ? (
                        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.2 }}>
                          {v}
                        </motion.span>
                      ) : (
                        <span className="inline-block h-3 w-24 rounded bg-white/10" />
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div
              ref={cartaProposta}
              className={`rounded-2xl border p-4 transition-colors duration-500 sm:p-5 ${
                fase >= F.proposta ? "border-ambra/60 bg-ambra/[0.07]" : "border-dashed border-white/10"
              }`}
            >
              <AnimatePresence mode="wait">
                {fase < F.proposta ? (
                  <motion.p key="vuoto" exit={{ opacity: 0 }} className="text-sm text-nebbia">
                    Qui arrivano le cose da approvare.
                  </motion.p>
                ) : decisione === null ? (
                  <motion.div key="chiede" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                    <p className="text-sm font-medium text-ambra">Clarillo ti chiede</p>
                    <p className="mt-1 text-[1.05rem] font-semibold leading-snug text-white">{scenario.proposta}</p>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => decidi("si", true)}
                        className="rounded-lg bg-ambra px-4 py-2 font-semibold text-notte transition-transform hover:scale-[1.03] active:scale-95"
                      >
                        Sì, fallo
                      </button>
                      <button
                        type="button"
                        onClick={() => decidi("no", true)}
                        className="rounded-lg border border-white/20 px-4 py-2 font-semibold text-white hover:bg-white/5"
                      >
                        No
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="fatto" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex items-start gap-3">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${decisione === "si" ? "bg-wa text-notte" : "bg-white/10 text-white"}`}>
                      {decisione === "si" ? (
                        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true">
                          <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        "–"
                      )}
                    </span>
                    <div>
                      <p className="font-semibold text-white">{decisione === "si" ? scenario.esito : "Va bene, non lo faccio."}</p>
                      <button type="button" onClick={() => avvia(att, sc, true)} className="mt-1 text-sm text-segnale hover:underline">
                        Rivedi da capo
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-6 text-[13px] text-nebbia">
        Demo con attività di esempio e risposte preparate da noi. Con Clarillo le risposte nascono dal profilo che compili tu.
      </p>
    </div>
  );
}

function Intestazione({ n, titolo, attivo }: { n: number; titolo: string; attivo: boolean }) {
  return (
    <p className="flex items-center gap-2.5 text-sm font-medium text-white/80">
      <span
        className={`grid h-6 w-6 place-items-center rounded-full border font-mono text-xs transition-colors duration-300 ${
          attivo ? "border-segnale bg-segnale text-notte" : "border-white/20 text-white/60"
        }`}
      >
        {n}
      </span>
      {titolo}
    </p>
  );
}

function Stato({ fase }: { fase: number }) {
  const [testo, colore] =
    fase === F.attesa ? ["in ascolto", "text-nebbia"]
    : fase <= F.pensa ? ["ragiona", "text-segnale"]
    : fase === F.scrive ? ["scrive", "text-segnale"]
    : ["risposto", "text-wa"];
  return (
    <span className={`flex items-center gap-2 font-mono text-xs ${colore}`}>
      <span className="punto-vivo relative inline-block h-1.5 w-1.5 rounded-full bg-current" />
      {testo}
    </span>
  );
}

function Icona({ passo, fatto, corrente }: { passo: Passo; fatto: boolean; corrente: boolean }) {
  if (corrente) {
    return (
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center">
        <motion.span
          className="h-4 w-4 rounded-full border-2 border-segnale border-t-transparent"
          animate={{ rotate: 360 }}
          transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
        />
      </span>
    );
  }
  const path: Record<Passo["tipo"], string> = {
    arrivo: "M3 5h10v6H7l-3 2.5V11H3z",
    contatti: "M8 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zm-4.5 5c.6-2.3 2.4-3.5 4.5-3.5s3.9 1.2 4.5 3.5",
    profilo: "M4 2.5h6l2.5 2.5v8.5H4zM6 7h5M6 9.5h5",
    regola: "M8 2.5l4.5 2v3.2c0 2.7-1.9 4.9-4.5 5.8-2.6-.9-4.5-3.1-4.5-5.8V4.5z",
    agenda: "M3 4h10v9H3zM3 7h10M6 2.5v3M10 2.5v3",
    lingua: "M2.5 8h11M8 2.5c1.6 1.6 2.4 3.4 2.4 5.5S9.6 11.9 8 13.5M8 2.5C6.4 4.1 5.6 5.9 5.6 8s.8 3.9 2.4 5.5M8 2.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11z",
    scrive: "M3 13l1-3.5L11 2.5l2.5 2.5-7 7zM9.5 4l2.5 2.5",
  };
  return (
    <span
      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-300 ${
        fatto ? "bg-segnale/20 text-segnale" : "bg-white/5 text-white/50"
      }`}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
        <path d={path[passo.tipo]} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </span>
  );
}
