"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { AGENTS } from "@/lib/agent/catalog";

/**
 * Sul sito mostriamo solo gli agenti che funzionano già (ready nel catalogo),
 * con un testo pensato per chi non conosce il prodotto e un esempio concreto.
 */
const TESTI: Record<string, { nome: string; reparto: string; cosa: string; esempio: { chi: "cliente" | "tu" | "clarillo"; testo: string }[] }> = {
  whatsapp_reply: {
    nome: "Risposte WhatsApp",
    reparto: "Vendite",
    cosa: "Risponde ai clienti dal numero della tua attività in pochi secondi, anche la sera e la domenica.",
    esempio: [
      { chi: "cliente", testo: "Buonasera, quanto costa una finestra in PVC?" },
      { chi: "clarillo", testo: "Buonasera, partono da 380 € al m² con posa. In che zona si trova?" },
    ],
  },
  lead_qualifier: {
    nome: "Qualifica contatti",
    reparto: "Vendite",
    cosa: "Capisce cosa serve, dove e per quando, e compila la scheda del cliente da solo.",
    esempio: [{ chi: "clarillo", testo: "Lucia Verdi: 4 finestre PVC, Perugia. Fase: sopralluogo da fissare." }],
  },
  follow_up: {
    nome: "Ricontatti",
    reparto: "Vendite",
    cosa: "Ti ricorda chi aspetta una risposta e prepara il messaggio. Tu lo approvi con un tocco.",
    esempio: [{ chi: "clarillo", testo: "Venerdì 8:30. Ricontatto Lucia per fissare il sopralluogo? Il messaggio è pronto." }],
  },
  booking: {
    nome: "Appuntamenti",
    reparto: "Vendite",
    cosa: "Propone al cliente gli orari liberi e fissa appuntamenti, visite e sopralluoghi in agenda, che vedi anche sul calendario del telefono.",
    esempio: [
      { chi: "cliente", testo: "Sabato mattina riesci a farmi colore e piega?" },
      { chi: "clarillo", testo: "Sì, sabato alle 9:00 c'è posto: ti ho segnata in agenda. A sabato!" },
    ],
  },
  reviews: {
    nome: "Recensioni",
    reparto: "Social",
    cosa: "Quando un lavoro è chiuso, ti propone di chiedere al cliente una recensione su Google.",
    esempio: [{ chi: "clarillo", testo: "Sofia si è trovata benissimo con il trattamento viso. Le chiedo una recensione su Google?" }],
  },
  reminders: {
    nome: "Promemoria",
    reparto: "Operativo",
    cosa: "Ricorda ai clienti gli appuntamenti del giorno dopo, così saltano meno, e ogni mattina ti manda un'email con la giornata.",
    esempio: [
      { chi: "clarillo", testo: "Buongiorno Franco, le ricordiamo la seduta di igiene di domani alle 9:30 allo Studio Ferri." },
      { chi: "cliente", testo: "Grazie, ci sarò!" },
    ],
  },
  quotes: {
    nome: "Preventivi",
    reparto: "Vendite",
    cosa: "Prepara il preventivo dal tuo listino. Il cliente lo apre da un link e lo accetta con un tocco.",
    esempio: [
      { chi: "tu", testo: "Fai un preventivo a Luca per l'impianto elettrico di 90 m²." },
      { chi: "clarillo", testo: "Pronto: 7.200 € IVA inclusa, valido 30 giorni. Lo mando a Luca su WhatsApp?" },
    ],
  },
  strategist: {
    nome: "Stratega",
    reparto: "Marketing",
    cosa: "Ti prepara un piano di quattro settimane per trovare clienti, su misura per la tua zona.",
    esempio: [
      { chi: "tu", testo: "Fammi un piano per aprile, voglio più richieste di zanzariere." },
      { chi: "clarillo", testo: "Settimana 1: un post con i prezzi chiari e un'offerta per chi ha già cambiato le finestre…" },
    ],
  },
  copywriter: {
    nome: "Copywriter",
    reparto: "Marketing",
    cosa: "Scrive testi per annunci, post ed email con il tuo tono. Li copi dove vuoi.",
    esempio: [
      { chi: "tu", testo: "Scrivimi un post sulla detrazione per le finestre nuove." },
      { chi: "clarillo", testo: "Cambiare le finestre quest'anno ti costa meno di quanto pensi. Ecco come funziona…" },
    ],
  },
  landing: {
    nome: "Landing page",
    reparto: "Marketing",
    cosa: "Crea una pagina con la tua offerta e un modulo contatti: chi lo compila finisce nei tuoi contatti.",
    esempio: [
      { chi: "tu", testo: "Fammi una pagina per la promo sulla pulizia dei denti." },
      { chi: "clarillo", testo: "La pagina «Igiene a 60 € fino a marzo» è pronta, con il modulo per prenotare. La pubblico?" },
    ],
  },
  email_marketing: {
    nome: "Newsletter",
    reparto: "Marketing",
    cosa: "Scrive le email per i tuoi clienti e le manda, con il tuo ok, solo a chi ha accettato di riceverle.",
    esempio: [
      { chi: "tu", testo: "Prepara una newsletter per le promo di dicembre." },
      { chi: "clarillo", testo: "Fatto: «A dicembre -20% sui trattamenti viso». Parte a 184 clienti quando dici sì." },
    ],
  },
  analyst: {
    nome: "Analista",
    reparto: "Marketing",
    cosa: "Ogni lunedì ti manda i numeri della settimana e ti dice cosa fare per primo.",
    esempio: [{ chi: "clarillo", testo: "Questa settimana 14 contatti nuovi (+40%). 3 preventivi aspettano risposta da 5 giorni: li ricontatto?" }],
  },
  social_planner: {
    nome: "Piano editoriale",
    reparto: "Social",
    cosa: "Ti propone i post della settimana, già scritti, con il giorno giusto per pubblicarli.",
    esempio: [
      { chi: "tu", testo: "Cosa pubblico questa settimana?" },
      { chi: "clarillo", testo: "Martedì: il prima e dopo del cantiere di Foligno. Giovedì: le tre domande che ti fanno di più…" },
    ],
  },
  image_maker: {
    nome: "Immagini",
    reparto: "Social",
    cosa: "Crea le immagini per i tuoi post e annunci, nel formato giusto per ogni social.",
    esempio: [
      { chi: "tu", testo: "Mi serve un'immagine per il post sui trattamenti viso." },
      { chi: "clarillo", testo: "Eccola, in formato quadrato per Instagram. La allego al post di giovedì?" },
    ],
  },
};

// Gli agenti dello stesso reparto stanno vicini sul cerchio: vendite, operativo, marketing, social.
const ORDINE = [
  "whatsapp_reply", "lead_qualifier", "booking", "quotes", "follow_up", "reminders",
  "strategist", "copywriter", "landing", "email_marketing", "analyst",
  "social_planner", "image_maker", "reviews",
];
const ATTIVI = ORDINE.filter((id) => TESTI[id])
  .filter((id) => AGENTS.some((a) => a.id === id && a.ready))
  .map((id) => ({ id, ...TESTI[id] }));

const C = 360, R = 232;
const punto = (i: number) => {
  const a = ((-90 + (i * 360) / ATTIVI.length) * Math.PI) / 180;
  return { x: C + R * Math.cos(a), y: C + R * Math.sin(a), cos: Math.cos(a), sin: Math.sin(a) };
};

export default function Team() {
  const ref = useRef<HTMLDivElement>(null);
  const visibile = useInView(ref, { amount: 0.3 });
  const ridotto = useReducedMotion();
  const [sel, setSel] = useState(0);
  const [toccato, setToccato] = useState(false);

  useEffect(() => {
    if (toccato || !visibile || ridotto) return;
    const t = setInterval(() => setSel((s) => (s + 1) % ATTIVI.length), 3800);
    return () => clearInterval(t);
  }, [toccato, visibile, ridotto]);

  const scegli = (i: number) => { setToccato(true); setSel(i); };
  const agente = ATTIVI[sel];

  return (
    <div ref={ref} className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative mx-auto w-full max-w-[600px]">
        <svg viewBox="-60 40 840 640" className="h-auto w-full" role="group" aria-label="Il Manager al centro e gli agenti che lavorano per te">
          <defs>
            <radialGradient id="alone" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6B93FF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#6B93FF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeDasharray="2 7" />
          <circle cx={C} cy={C} r={170} fill="url(#alone)" />

          {ATTIVI.map((a, i) => {
            const p = punto(i);
            const attivo = i === sel;
            // etichetta fuori dal cerchio, allineata dal lato giusto
            const lx = p.x + p.cos * 34, ly = p.y + p.sin * 30;
            const ancora = Math.abs(p.cos) < 0.25 ? "middle" : p.cos > 0 ? "start" : "end";
            return (
              <g key={a.id}>
                <line x1={C} y1={C} x2={p.x} y2={p.y} stroke={attivo ? "rgba(107,147,255,0.55)" : "rgba(255,255,255,0.09)"} strokeWidth={attivo ? 1.5 : 1} />
                {attivo && !ridotto && (
                  <motion.line
                    key={`impulso-${sel}`}
                    x1={C} y1={C} x2={p.x} y2={p.y}
                    stroke="#6B93FF" strokeWidth="3" strokeLinecap="round" strokeDasharray="12 220"
                    initial={{ strokeDashoffset: 232 }} animate={{ strokeDashoffset: 0 }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: "easeIn" }}
                  />
                )}
                <g
                  role="button" tabIndex={0} aria-pressed={attivo} aria-label={a.nome}
                  onClick={() => scegli(i)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); scegli(i); } }}
                  className="cursor-pointer outline-none"
                >
                  <circle cx={p.x} cy={p.y} r="40" fill="transparent" />
                  <circle
                    cx={p.x} cy={p.y} r={attivo ? 24 : 16}
                    fill={attivo ? "#2FD17C" : "#1A2550"}
                    stroke={attivo ? "#B6F3D2" : "rgba(47,209,124,0.55)"} strokeWidth="1.5"
                    style={{ transition: "r .35s cubic-bezier(.3,1.4,.5,1), fill .3s" }}
                  />
                  <text x={lx} y={ly} textAnchor={ancora} dominantBaseline="middle" fontSize="17"
                    fontWeight={attivo ? 700 : 500} fill={attivo ? "#FFFFFF" : "rgba(233,237,248,0.6)"} className="select-none font-sans">
                    {a.nome}
                  </text>
                </g>
              </g>
            );
          })}

          <circle cx={C} cy={C} r="50" fill="#111A36" stroke="#6B93FF" strokeWidth="1.5" />
          {!ridotto && (
            <motion.circle cx={C} cy={C} r="50" fill="none" stroke="#6B93FF" strokeWidth="1.5"
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
              animate={{ scale: [1, 1.6], opacity: [0.6, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }} />
          )}
          <text x={C} y={C - 4} textAnchor="middle" fontSize="17" fontWeight="700" fill="#FFFFFF" className="font-sans">Manager</text>
          <text x={C} y={C + 16} textAnchor="middle" fontSize="12" fill="#8C97B8" className="font-sans">parla con te</text>
        </svg>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap gap-2 lg:hidden">
          {ATTIVI.map((a, i) => (
            <button key={a.id} type="button" aria-pressed={i === sel} onClick={() => scegli(i)}
              className={`rounded-full border px-3 py-1.5 text-sm ${i === sel ? "border-wa bg-wa/15 text-white" : "border-white/15 text-white/70"}`}>
              {a.nome}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={agente.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }}
            className="mt-6 lg:mt-0">
            <p className="flex items-center gap-2 text-sm text-wa">
              <span className="punto-vivo relative inline-block h-1.5 w-1.5 rounded-full bg-wa" />
              {agente.reparto}
            </p>
            <h3 className="mt-2 text-3xl font-bold tracking-[-0.02em] text-white">{agente.nome}</h3>
            <p className="mt-2 max-w-md text-[1.08rem] leading-relaxed text-white/70">{agente.cosa}</p>
            <div className="mt-6 space-y-2 rounded-2xl border border-white/10 bg-notte-2/80 p-4">
              {agente.esempio.map((m, k) => (
                <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + k * 0.35 }}
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-snug text-white ${
                    m.chi === "clarillo" ? "ml-auto rounded-tr-md bg-[#0F3B2A]" : "rounded-tl-md bg-notte-3"
                  }`}>
                  <p className={`text-[11px] font-semibold ${m.chi === "clarillo" ? "text-wa" : "text-ambra"}`}>
                    {m.chi === "clarillo" ? "Clarillo" : m.chi === "tu" ? "Tu, in chat" : "Cliente"}
                  </p>
                  {m.testo}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        <p className="mt-6 border-t border-white/10 pt-5 text-white/60">
          In arrivo: risposte su Instagram e Messenger, pubblicazione dei post e campagne pubblicitarie, sempre con il
          tuo ok prima di spendere.
        </p>
      </div>
    </div>
  );
}
