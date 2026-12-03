"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { AGENTS, type Department } from "@/lib/agent/catalog";

const REPARTI: { id: Department; nome: string; cosa: string }[] = [
  { id: "vendite", nome: "Vendite", cosa: "Risponde, capisce cosa serve e ricontatta i clienti." },
  { id: "marketing", nome: "Marketing", cosa: "Piani, testi e numeri per farti trovare." },
  { id: "social", nome: "Social", cosa: "Post, immagini, commenti e recensioni." },
  { id: "pubblicita", nome: "Pubblicità", cosa: "Campagne su Facebook, Instagram e Google, con il budget che approvi tu." },
  { id: "operativo", nome: "Operativo", cosa: "Posta, agenda e promemoria." },
];

const C = 300, R = 175, R_AGENTE = 72;

function polare(r: number, gradi: number, cx = C, cy = C) {
  const a = (gradi * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

export default function Team() {
  const ref = useRef<HTMLDivElement>(null);
  const visibile = useInView(ref, { amount: 0.3 });
  const ridotto = useReducedMotion();
  const [sel, setSel] = useState(0);
  const [toccato, setToccato] = useState(false);

  useEffect(() => {
    if (toccato || !visibile || ridotto) return;
    const t = setInterval(() => setSel((s) => (s + 1) % REPARTI.length), 3800);
    return () => clearInterval(t);
  }, [toccato, visibile, ridotto]);

  const scegli = (i: number) => { setToccato(true); setSel(i); };
  const reparto = REPARTI[sel];
  const agenti = AGENTS.filter((a) => a.department === reparto.id);
  const pronti = AGENTS.filter((a) => a.ready).length;

  return (
    <div ref={ref} className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="relative mx-auto w-full max-w-[560px]">
        <svg viewBox="0 0 600 600" className="h-auto w-full" role="group" aria-label="Il team di Clarillo: il Manager al centro e cinque reparti">
          <defs>
            <radialGradient id="alone" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6B93FF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#6B93FF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeDasharray="2 6" />
          <circle cx={C} cy={C} r={120} fill="url(#alone)" />

          {REPARTI.map((rep, i) => {
            const ang = -90 + i * 72;
            const p = polare(R, ang);
            const attivo = i === sel;
            const lista = AGENTS.filter((a) => a.department === rep.id);
            const etichetta = polare(R - 46, ang);
            return (
              <g key={rep.id}>
                {/* filo dal Manager al reparto, con l'impulso che corre quando è selezionato */}
                <line x1={C} y1={C} x2={p.x} y2={p.y} stroke={attivo ? "rgba(107,147,255,0.5)" : "rgba(255,255,255,0.08)"} strokeWidth={attivo ? 1.5 : 1} />
                {attivo && !ridotto && (
                  <motion.line
                    x1={C} y1={C} x2={p.x} y2={p.y}
                    stroke="#6B93FF" strokeWidth="3" strokeLinecap="round"
                    strokeDasharray="10 200"
                    initial={{ strokeDashoffset: 210 }}
                    animate={{ strokeDashoffset: 0 }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: "easeIn" }}
                  />
                )}

                {lista.map((ag, k) => {
                  const spread = Math.min(150, 26 * lista.length);
                  const a2 = ang - spread / 2 + (lista.length === 1 ? spread / 2 : (k * spread) / (lista.length - 1));
                  const q = polare(R_AGENTE, a2, p.x, p.y);
                  return (
                    <g key={ag.id}>
                      <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={attivo ? "rgba(107,147,255,0.35)" : "rgba(255,255,255,0.06)"} />
                      <circle
                        cx={q.x} cy={q.y}
                        r={attivo ? 6 : 4}
                        fill={ag.ready ? (attivo ? "#2FD17C" : "rgba(47,209,124,0.45)") : "#0A1024"}
                        stroke={ag.ready ? "none" : attivo ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.18)"}
                        strokeWidth="1.5"
                        style={{ transition: `r .3s ease ${attivo ? k * 0.04 : 0}s, fill .3s` }}
                      />
                    </g>
                  );
                })}

                <g
                  role="button"
                  tabIndex={0}
                  aria-pressed={attivo}
                  aria-label={`Reparto ${rep.nome}`}
                  onClick={() => scegli(i)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); scegli(i); } }}
                  className="cursor-pointer outline-none"
                >
                  <circle cx={p.x} cy={p.y} r="34" fill="transparent" />
                  <circle
                    cx={p.x} cy={p.y}
                    r={attivo ? 22 : 15}
                    style={{ transition: "r .35s cubic-bezier(.3,1.4,.5,1), fill .3s" }}
                    fill={attivo ? "#6B93FF" : "#1A2550"}
                    stroke={attivo ? "#BFD0FF" : "rgba(255,255,255,0.2)"}
                    strokeWidth="1.5"
                  />
                  <text
                    x={etichetta.x} y={etichetta.y}
                    textAnchor="middle" dominantBaseline="middle"
                    className="select-none font-sans"
                    fontSize="17" fontWeight={attivo ? 700 : 500}
                    fill={attivo ? "#FFFFFF" : "rgba(233,237,248,0.55)"}
                  >
                    {rep.nome}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Il Manager */}
          <circle cx={C} cy={C} r="44" fill="#111A36" stroke="#6B93FF" strokeWidth="1.5" />
          {!ridotto && (
            <motion.circle cx={C} cy={C} r="44" fill="none" stroke="#6B93FF" strokeWidth="1.5"
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
              animate={{ scale: [1, 1.6], opacity: [0.6, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }} />
          )}
          <text x={C} y={C - 4} textAnchor="middle" fontSize="16" fontWeight="700" fill="#FFFFFF" className="font-sans">Manager</text>
          <text x={C} y={C + 15} textAnchor="middle" fontSize="11.5" fill="#8C97B8" className="font-sans">parla con te</text>
        </svg>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap gap-2 lg:hidden">
          {REPARTI.map((r, i) => (
            <button key={r.id} type="button" aria-pressed={i === sel} onClick={() => scegli(i)}
              className={`rounded-full border px-3 py-1.5 text-sm ${i === sel ? "border-segnale bg-segnale/15 text-white" : "border-white/15 text-white/70"}`}>
              {r.nome}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={reparto.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }} className="mt-6 lg:mt-0">
            <h3 className="text-3xl font-bold tracking-[-0.02em] text-white">{reparto.nome}</h3>
            <p className="mt-2 max-w-md text-[1.08rem] leading-relaxed text-white/70">{reparto.cosa}</p>
            <ul className="mt-6 divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {agenti.map((a, k) => (
                <motion.li key={a.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * k }}
                  className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-white">{a.name}</p>
                    <p className="text-sm text-nebbia">{a.description}</p>
                  </div>
                  <span className={`mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${a.ready ? "bg-wa/15 text-wa" : "bg-white/5 text-nebbia"}`}>
                    {a.ready ? "attivo" : "in arrivo"}
                  </span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
        <p className="mt-5 text-sm text-nebbia">
          {AGENTS.length} agenti in 5 reparti: {pronti} lavorano già, gli altri arrivano nei prossimi mesi.
        </p>
      </div>
    </div>
  );
}
