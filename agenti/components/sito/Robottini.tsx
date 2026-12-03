"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * Il team al lavoro: ogni agente è un robottino nella sua area. Una storia è una sequenza di passi:
 * un oggetto (messaggio, scheda, preventivo…) arriva da chi lo passa, il robot che lavora si accende
 * e dice cosa fa. Mostriamo solo cose che il prodotto fa davvero.
 */

type Zona = "vendite" | "agenda" | "marketing" | "social";
type Nodo =
  | "cliente" | "tu" | "manager"
  | "whatsapp_reply" | "lead_qualifier" | "quotes" | "follow_up"
  | "booking" | "reminders"
  | "analyst" | "strategist" | "copywriter" | "landing" | "email_marketing"
  | "social_planner" | "image_maker" | "reviews";
type Oggetto = "msg" | "scheda" | "agenda" | "euro" | "ok" | "img" | "mail" | "grafico" | "piano";

const ZONE: Record<Zona, { nome: string; colore: string }> = {
  vendite: { nome: "Vendite", colore: "#2FD17C" },
  agenda: { nome: "Agenda", colore: "#6B93FF" },
  marketing: { nome: "Marketing", colore: "#B892FF" },
  social: { nome: "Social", colore: "#FF8DBF" },
};

const AGENTI: { id: Nodo; nome: string; zona: Zona }[] = [
  { id: "whatsapp_reply", nome: "Risposte WhatsApp", zona: "vendite" },
  { id: "lead_qualifier", nome: "Qualifica contatti", zona: "vendite" },
  { id: "quotes", nome: "Preventivi", zona: "vendite" },
  { id: "follow_up", nome: "Ricontatti", zona: "vendite" },
  { id: "booking", nome: "Appuntamenti", zona: "agenda" },
  { id: "reminders", nome: "Promemoria", zona: "agenda" },
  { id: "analyst", nome: "Analista", zona: "marketing" },
  { id: "strategist", nome: "Stratega", zona: "marketing" },
  { id: "copywriter", nome: "Copywriter", zona: "marketing" },
  { id: "landing", nome: "Landing page", zona: "marketing" },
  { id: "email_marketing", nome: "Newsletter", zona: "marketing" },
  { id: "social_planner", nome: "Piano editoriale", zona: "social" },
  { id: "image_maker", nome: "Immagini", zona: "social" },
  { id: "reviews", nome: "Recensioni", zona: "social" },
];
const NOME: Record<Nodo, string> = {
  cliente: "Il cliente", tu: "Tu", manager: "Manager",
  ...Object.fromEntries(AGENTI.map((a) => [a.id, a.nome])),
} as Record<Nodo, string>;
const colore = (n: Nodo) => {
  if (n === "cliente") return "#2FD17C";
  if (n === "tu") return "#FFB547";
  if (n === "manager") return "#E9EDF8";
  return ZONE[AGENTI.find((a) => a.id === n)!.zona].colore;
};

// ───────────── Le storie ─────────────

type Passo = { chi: Nodo; da?: Nodo; verso?: Nodo; ogg?: Oggetto; testo: string; quando?: string; spiega: string };
type Storia = { id: string; titolo: string; chi: string; passi: Passo[] };

const STORIE: Storia[] = [
  {
    id: "cliente",
    titolo: "Nuovo cliente",
    chi: "Impianti elettrici",
    passi: [
      { chi: "cliente", verso: "whatsapp_reply", quando: "Martedì, 21:40", testo: "Buonasera, devo rifare l'impianto elettrico di casa, 90 m². Fate preventivi?", spiega: "Un cliente scrive su WhatsApp la sera, a ufficio chiuso." },
      { chi: "whatsapp_reply", verso: "cliente", quando: "Martedì, 21:40", testo: "Buonasera! Certo, prima facciamo un sopralluogo. In che zona si trova?", spiega: "Risposte WhatsApp risponde in pochi secondi dal numero dell'attività, con le informazioni del tuo profilo." },
      { chi: "cliente", verso: "whatsapp_reply", quando: "Martedì, 21:41", testo: "A Pescara. Giovedì alle 10 potete venire?", spiega: "Il cliente propone un giorno." },
      { chi: "lead_qualifier", da: "whatsapp_reply", ogg: "scheda", quando: "Martedì, 21:41", testo: "Scheda di Luca: impianto 90 m², Pescara. Fase: sopralluogo.", spiega: "Qualifica contatti compila da sola la scheda del cliente: cosa gli serve, dove, a che punto è." },
      { chi: "booking", da: "lead_qualifier", ogg: "agenda", quando: "Martedì, 21:41", testo: "Giovedì alle 10:00 è libero: sopralluogo fissato in agenda.", spiega: "Appuntamenti controlla l'agenda e segna il sopralluogo. Lo vedi anche sul calendario del telefono." },
      { chi: "whatsapp_reply", da: "booking", verso: "cliente", quando: "Martedì, 21:42", testo: "Fatto! Giovedì alle 10:00 siamo da lei. A presto.", spiega: "Il cliente riceve la conferma. Tu intanto eri a cena." },
      { chi: "tu", verso: "manager", ogg: "msg", quando: "Giovedì, 12:30", testo: "Fai il preventivo a Luca: impianto completo, 90 m².", spiega: "Dopo il sopralluogo scrivi al Manager in chat, come a un collaboratore." },
      { chi: "manager", da: "tu", verso: "quotes", ogg: "msg", quando: "Giovedì, 12:30", testo: "Ci pensa Preventivi, con i prezzi del tuo listino.", spiega: "Il Manager capisce cosa serve e passa il lavoro all'agente giusto." },
      { chi: "quotes", da: "manager", verso: "tu", ogg: "euro", quando: "Giovedì, 12:31", testo: "Pronto: 7.200 € IVA inclusa, valido 30 giorni. Lo mando a Luca?", spiega: "Preventivi prepara il documento: il cliente lo apre da un link e lo accetta con un tocco." },
      { chi: "tu", verso: "quotes", ogg: "ok", quando: "Giovedì, 12:32", testo: "Sì, fallo", spiega: "Tutto quello che parte verso un cliente aspetta il tuo ok." },
      { chi: "follow_up", da: "lead_qualifier", verso: "tu", ogg: "msg", quando: "Lunedì, 8:30", testo: "Luca non ha ancora risposto al preventivo. Il messaggio per ricontattarlo è pronto.", spiega: "Ricontatti si ricorda di chi aspetta una risposta e prepara il messaggio." },
      { chi: "tu", verso: "follow_up", ogg: "ok", quando: "Lunedì, 8:31", testo: "Sì, fallo", spiega: "Un tocco e il messaggio parte." },
      { chi: "cliente", da: "follow_up", verso: "lead_qualifier", quando: "Lunedì, 10:05", testo: "Ho accettato il preventivo dal link. Quando potete iniziare?", spiega: "Luca accetta. Nella sua scheda la fase passa a «vinto», e tu lo vedi subito." },
    ],
  },
  {
    id: "appuntamento",
    titolo: "Su appuntamento",
    chi: "Parrucchiere",
    passi: [
      { chi: "cliente", verso: "whatsapp_reply", quando: "Giovedì, 22:15", testo: "Ciao! Sabato riesci a farmi colore e piega?", spiega: "Una cliente chiede un appuntamento la sera, dopo la chiusura." },
      { chi: "booking", da: "whatsapp_reply", ogg: "agenda", quando: "Giovedì, 22:15", testo: "Colore e piega dura 2 ore. Sabato sono libere le 9:00 e le 11:30.", spiega: "Appuntamenti guarda l'agenda e la durata del servizio scritta nel tuo profilo." },
      { chi: "whatsapp_reply", da: "booking", verso: "cliente", quando: "Giovedì, 22:15", testo: "Ciao Giulia! Sabato ho posto alle 9:00 o alle 11:30. Quale preferisci?", spiega: "Risposte WhatsApp propone solo orari liberi." },
      { chi: "cliente", verso: "booking", quando: "Giovedì, 22:16", testo: "Le 11:30!", spiega: "La cliente sceglie." },
      { chi: "booking", da: "cliente", verso: "whatsapp_reply", ogg: "agenda", quando: "Giovedì, 22:16", testo: "Fissato: sabato 11:30–13:30, Giulia, colore e piega.", spiega: "L'appuntamento è in agenda, e la conferma parte subito su WhatsApp." },
      { chi: "reminders", da: "booking", verso: "tu", ogg: "msg", quando: "Venerdì, 7:00", testo: "Il promemoria per Giulia è pronto: domani alle 11:30. Lo mando?", spiega: "Il giorno prima Promemoria prepara il messaggio, e ogni mattina ti manda un'email con la giornata." },
      { chi: "tu", verso: "reminders", ogg: "ok", quando: "Venerdì, 7:45", testo: "Sì, fallo", spiega: "Approvi dal telefono mentre fai colazione." },
      { chi: "cliente", da: "reminders", verso: "booking", quando: "Venerdì, 9:10", testo: "Grazie! Posso spostarlo alle 9?", spiega: "La cliente vuole cambiare orario." },
      { chi: "booking", da: "cliente", verso: "whatsapp_reply", ogg: "agenda", quando: "Venerdì, 9:10", testo: "Spostato alle 9:00. Le 11:30 tornano libere per altri clienti.", spiega: "Clarillo trova il suo appuntamento, fissa il nuovo orario e libera il vecchio." },
      { chi: "reviews", da: "lead_qualifier", verso: "tu", ogg: "msg", quando: "Sabato, 11:30", testo: "Giulia è una cliente contenta. Le chiedo una recensione su Google?", spiega: "Recensioni prepara la richiesta per chi ha già comprato da te." },
      { chi: "tu", verso: "reviews", ogg: "ok", quando: "Sabato, 11:31", testo: "Sì, fallo", spiega: "Più recensioni, più clienti che ti trovano su Google." },
    ],
  },
  {
    id: "marketing",
    titolo: "Marketing del mese",
    chi: "Centro estetico",
    passi: [
      { chi: "tu", verso: "manager", ogg: "msg", quando: "Lunedì, 9:00", testo: "Ad aprile voglio più prenotazioni per i trattamenti viso.", spiega: "Dici al Manager cosa vuoi ottenere, con parole tue." },
      { chi: "manager", da: "tu", verso: "analyst", ogg: "msg", quando: "Lunedì, 9:00", testo: "Prima guardiamo i numeri, poi facciamo un piano.", spiega: "Il Manager organizza il lavoro e lo divide tra gli agenti." },
      { chi: "analyst", da: "manager", verso: "strategist", ogg: "grafico", quando: "Lunedì, 9:01", testo: "Marzo: 41 richieste, 12 da Instagram. 9 sono diventate clienti.", spiega: "L'Analista legge i numeri dei tuoi contatti e appuntamenti." },
      { chi: "strategist", da: "analyst", verso: "copywriter", ogg: "piano", quando: "Lunedì, 9:02", testo: "Piano di 4 settimane: 2 post a settimana, una newsletter, una pagina per l'offerta.", spiega: "Lo Stratega costruisce il piano del mese partendo dai numeri e dal tuo obiettivo." },
      { chi: "copywriter", da: "strategist", verso: "image_maker", ogg: "scheda", quando: "Lunedì, 9:04", testo: "Testi pronti: 8 post, la newsletter e la pagina dell'offerta.", spiega: "Il Copywriter scrive tutti i testi con il tono della tua attività." },
      { chi: "image_maker", da: "copywriter", verso: "social_planner", ogg: "img", quando: "Lunedì, 9:05", testo: "Ecco l'immagine per il primo post, in formato quadrato.", spiega: "Immagini crea la foto per il post, solo quando la vuoi tu." },
      { chi: "social_planner", da: "image_maker", ogg: "piano", quando: "Lunedì, 9:05", testo: "Post in calendario come bozze: martedì e venerdì, alle 18.", spiega: "Il Piano editoriale mette i post nei giorni giusti, pronti da pubblicare." },
      { chi: "landing", da: "copywriter", ogg: "scheda", quando: "Lunedì, 9:06", testo: "La pagina «Viso di primavera» è pronta, con il modulo per prenotare.", spiega: "Landing page crea la pagina dell'offerta: chi compila il modulo finisce nei tuoi contatti. La pubblichi tu." },
      { chi: "email_marketing", da: "copywriter", verso: "tu", ogg: "mail", quando: "Lunedì, 9:07", testo: "Newsletter pronta per i 214 clienti che hanno dato il consenso. La mando?", spiega: "La Newsletter parte solo a chi ha accettato di riceverla." },
      { chi: "tu", verso: "email_marketing", ogg: "ok", quando: "Lunedì, 9:15", testo: "Sì, fallo", spiega: "Un tocco, e la newsletter parte." },
      { chi: "analyst", verso: "tu", ogg: "grafico", quando: "Lunedì dopo, 7:00", testo: "Questa settimana 14 richieste, 6 dalla pagina dell'offerta. Il consiglio: un post in più il sabato.", spiega: "Ogni lunedì l'Analista ti manda il report della settimana, con i numeri e cosa fare per primo." },
    ],
  },
];

// ───────────── Disposizione: larga (computer) e stretta (telefono) ─────────────

type Pos = { x: number; y: number };
type Layout = {
  w: number; h: number; scala: number; font: number; caratteri: number; bolla: number;
  pos: Record<Nodo, Pos>;
  zone: Record<Zona, { x: number; y: number; w: number; h: number }>;
  dueRighe: boolean;
};

function largo(): Layout {
  const zone = {
    vendite: { x: 150, y: 20, w: 390, h: 280 },
    agenda: { x: 150, y: 330, w: 390, h: 280 },
    marketing: { x: 660, y: 20, w: 390, h: 280 },
    social: { x: 660, y: 330, w: 390, h: 280 },
  };
  const slot = (z: Zona, col: number, riga: number, colonne = 3): Pos => {
    const Z = zone[z];
    const passo = Z.w / colonne;
    return { x: Z.x + passo * (col + 0.5), y: Z.y + 120 + riga * 108 };
  };
  return {
    w: 1200, h: 630, scala: 1, font: 16, caratteri: 34, bolla: 320, dueRighe: false, zone,
    pos: {
      cliente: { x: 70, y: 315 }, tu: { x: 1130, y: 315 }, manager: { x: 600, y: 315 },
      whatsapp_reply: slot("vendite", 0, 0, 2), lead_qualifier: slot("vendite", 1, 0, 2),
      quotes: slot("vendite", 0, 1, 2), follow_up: slot("vendite", 1, 1, 2),
      booking: { x: 250, y: 470 }, reminders: { x: 440, y: 470 },
      analyst: slot("marketing", 0, 0), strategist: slot("marketing", 1, 0), copywriter: slot("marketing", 2, 0),
      landing: slot("marketing", 0.5, 1), email_marketing: slot("marketing", 1.5, 1),
      social_planner: slot("social", 0, 0), image_maker: slot("social", 1, 0), reviews: slot("social", 2, 0),
    },
  };
}

function stretto(): Layout {
  const W = 400;
  // Sul telefono: Vendite e Marketing a tutta larghezza, Agenda e Social affiancate in basso.
  const zone = {
    vendite: { x: 8, y: 140, w: 384, h: 172 },
    marketing: { x: 8, y: 324, w: 384, h: 172 },
    agenda: { x: 8, y: 508, w: 172, h: 172 },
    social: { x: 188, y: 508, w: 204, h: 172 },
  };
  const riga = (z: Zona, i: number, n: number): Pos => {
    const Z = zone[z];
    return { x: Z.x + (Z.w / n) * (i + 0.5), y: Z.y + 92 };
  };
  return {
    w: W, h: 690, scala: 0.78, font: 15, caratteri: 30, bolla: 300, dueRighe: true, zone,
    pos: {
      cliente: { x: 52, y: 70 }, manager: { x: 200, y: 66 }, tu: { x: 348, y: 70 },
      whatsapp_reply: riga("vendite", 0, 4), lead_qualifier: riga("vendite", 1, 4), quotes: riga("vendite", 2, 4), follow_up: riga("vendite", 3, 4),
      booking: riga("agenda", 0, 2), reminders: riga("agenda", 1, 2),
      analyst: riga("marketing", 0, 5), strategist: riga("marketing", 1, 5), copywriter: riga("marketing", 2, 5), landing: riga("marketing", 3, 5), email_marketing: riga("marketing", 4, 5),
      social_planner: riga("social", 0, 3), image_maker: riga("social", 1, 3), reviews: riga("social", 2, 3),
    },
  };
}

function aCapo(testo: string, max: number) {
  const righe: string[] = [];
  let r = "";
  for (const p of testo.split(" ")) {
    if (r && (r + " " + p).length > max) { righe.push(r); r = p; } else r = r ? r + " " + p : p;
  }
  if (r) righe.push(r);
  return righe;
}

const VIAGGIO = 0.85;
const durata = (p: Passo) => (p.da ? VIAGGIO : 0) + Math.max(2.6, p.testo.length * 0.055) + (p.verso ? VIAGGIO : 0) + 0.3;

// ───────────── Componente ─────────────

export default function Robottini() {
  const ref = useRef<HTMLDivElement>(null);
  const visibile = useInView(ref, { amount: 0.35 });
  const ridotto = !!useReducedMotion();
  const [telefono, setTelefono] = useState(false);
  const [s, setS] = useState(0);
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const f = () => setTelefono(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  const storia = STORIE[s];
  const passo = storia.passi[i];
  const va = visibile && !pausa && !ridotto;

  useEffect(() => {
    if (!va) return;
    const t = setTimeout(() => {
      if (i < storia.passi.length - 1) setI(i + 1);
      else { setS((s + 1) % STORIE.length); setI(0); }
    }, durata(passo) * 1000 + 600);
    return () => clearTimeout(t);
  }, [va, i, s, storia, passo]);

  const L = telefono ? stretto() : largo();
  const fatti = new Set(storia.passi.slice(0, i).map((p) => p.chi));
  const zonaAttiva = AGENTI.find((a) => a.id === passo.chi)?.zona;
  const vai = (n: number) => { setPausa(true); setI(Math.max(0, Math.min(storia.passi.length - 1, n))); };
  const scegliStoria = (n: number) => { setS(n); setI(0); };

  return (
    <div ref={ref}>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Scegli una storia">
        {STORIE.map((st, n) => (
          <button
            key={st.id}
            role="tab"
            aria-selected={n === s}
            onClick={() => scegliStoria(n)}
            className={`rounded-xl border px-4 py-2.5 text-left transition-colors ${n === s ? "border-segnale bg-segnale/15 text-white" : "border-white/15 text-white/70 hover:bg-white/5"}`}
          >
            <span className="block font-semibold">{st.titolo}</span>
            <span className="block text-sm text-white/55">{st.chi}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-notte-2/60">
        <svg viewBox={`0 0 ${L.w} ${L.h}`} className="block h-auto w-full" role="img" aria-label={`Animazione: ${storia.titolo}. ${NOME[passo.chi]}: ${passo.testo}`}>
          <defs>
            <pattern id="griglia-robot" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" fill="rgba(255,255,255,0.06)" />
            </pattern>
          </defs>
          <rect width={L.w} height={L.h} fill="url(#griglia-robot)" />

          {/* Le aree di lavoro */}
          {(Object.keys(ZONE) as Zona[]).map((z) => {
            const Z = L.zone[z];
            const on = z === zonaAttiva;
            return (
              <g key={z}>
                <rect x={Z.x} y={Z.y} width={Z.w} height={Z.h} rx={22} fill={on ? `${ZONE[z].colore}14` : "rgba(255,255,255,0.025)"} stroke={ZONE[z].colore} strokeOpacity={on ? 0.6 : 0.18} strokeWidth={on ? 1.5 : 1} style={{ transition: "all .4s" }} />
                <text x={Z.x + 20} y={Z.y + 32} fill={ZONE[z].colore} fontSize={telefono ? 15 : 17} fontWeight={600} opacity={on ? 1 : 0.7}>{ZONE[z].nome}</text>
              </g>
            );
          })}

          {/* I fili tra il Manager e le aree */}
          {!telefono && (Object.keys(ZONE) as Zona[]).map((z) => {
            const Z = L.zone[z];
            const cx = Z.x < 600 ? Z.x + Z.w : Z.x;
            return <line key={z} x1={600} y1={315} x2={cx} y2={Z.y + Z.h / 2} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 6" />;
          })}

          {/* Cliente e titolare: due telefoni */}
          <Telefono pos={L.pos.cliente} nome="Cliente" colore="#2FD17C" attivo={passo.chi === "cliente"} scala={L.scala} ridotto={ridotto} />
          <Telefono pos={L.pos.tu} nome="Tu" colore="#FFB547" attivo={passo.chi === "tu"} scala={L.scala} ridotto={ridotto} />

          {/* Il Manager */}
          <Robot pos={L.pos.manager} colore="#E9EDF8" accento="#6B93FF" nome="Manager" grande attivo={passo.chi === "manager"} fatto={false} scala={L.scala} dueRighe={false} ridotto={ridotto} fase={0} />

          {/* Gli agenti */}
          {AGENTI.map((a, n) => (
            <Robot
              key={a.id}
              pos={L.pos[a.id]}
              colore={ZONE[a.zona].colore}
              nome={a.nome}
              attivo={passo.chi === a.id}
              fatto={fatti.has(a.id) && passo.chi !== a.id}
              scala={L.scala}
              dueRighe={L.dueRighe}
              ridotto={ridotto}
              fase={(n * 0.37) % 1.6}
            />
          ))}

          {/* Gli oggetti che passano di mano */}
          <AnimatePresence>
            {passo.da && (
              <Pacco key={`da-${s}-${i}`} da={L.pos[passo.da]} a={L.pos[passo.chi]} ogg={passo.ogg ?? (passo.da === "cliente" || passo.chi === "cliente" ? "msg" : "scheda")} colore={colore(passo.da)} ritardo={0} ridotto={ridotto} />
            )}
            {passo.verso && (
              <Pacco key={`verso-${s}-${i}`} da={L.pos[passo.chi]} a={L.pos[passo.verso]} ogg={passo.chi === "tu" ? "ok" : passo.chi === "cliente" || passo.verso === "cliente" ? "msg" : passo.ogg ?? "scheda"} colore={colore(passo.chi)} ritardo={(durata(passo) - VIAGGIO - 0.2)} ridotto={ridotto} />
            )}
          </AnimatePresence>

          {/* La nuvoletta di chi sta lavorando */}
          <AnimatePresence mode="wait">
            <Bolla key={`${s}-${i}`} L={L} passo={passo} ridotto={ridotto} />
          </AnimatePresence>
        </svg>

        {/* Didascalia e comandi */}
        <div className="border-t border-white/10 p-5 sm:p-6">
          <div className="flex gap-1" aria-hidden="true">
            {storia.passi.map((_, n) => (
              <button
                key={n}
                tabIndex={-1}
                onClick={() => vai(n)}
                className="group h-3 flex-1 py-1"
              >
                <span className="relative block h-1 overflow-hidden rounded-full bg-white/15">
                  {n === i && va ? (
                    <motion.span
                      key={`${s}-${i}`}
                      className="absolute inset-y-0 left-0 rounded-full bg-segnale"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: durata(passo) + 0.6, ease: "linear" }}
                    />
                  ) : (
                    <span className="absolute inset-y-0 left-0 rounded-full bg-segnale" style={{ width: n < i ? "100%" : n === i ? "40%" : "0%" }} />
                  )}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
            <div aria-live="polite">
              <p className="font-mono text-sm text-white/55">
                {passo.quando} <span className="text-white/35">passo {i + 1} di {storia.passi.length}</span>
              </p>
              <p className="mt-1.5 flex items-center gap-2 font-semibold text-white">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: colore(passo.chi) }} />
                {NOME[passo.chi]}
              </p>
              <p className="mt-1 max-w-2xl leading-relaxed text-white/75">{passo.spiega}</p>
            </div>
            <div className="flex gap-2">
              <Comando etichetta="Passo precedente" onClick={() => vai(i - 1)} disabled={i === 0}>
                <path d="M15 6l-6 6 6 6" />
              </Comando>
              <Comando etichetta={pausa || ridotto ? "Riproduci" : "Pausa"} onClick={() => setPausa(!pausa)} disabled={ridotto}>
                {pausa || ridotto ? <path d="M8 5l11 7-11 7z" fill="currentColor" /> : <path d="M8 5v14M16 5v14" />}
              </Comando>
              <Comando etichetta="Passo successivo" onClick={() => (i < storia.passi.length - 1 ? vai(i + 1) : (setPausa(true), scegliStoria((s + 1) % STORIE.length)))}>
                <path d="M9 6l6 6-6 6" />
              </Comando>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Comando({ etichetta, onClick, disabled, children }: { etichetta: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      aria-label={etichetta}
      title={etichetta}
      onClick={onClick}
      disabled={disabled}
      className="grid h-11 w-11 place-items-center rounded-xl border border-white/15 text-white transition-colors hover:bg-white/10 disabled:opacity-30"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
    </button>
  );
}

// ───────────── Il robottino ─────────────

function Robot({ pos, colore, accento, nome, attivo, fatto, scala, dueRighe, ridotto, fase, grande }: {
  pos: Pos; colore: string; accento?: string; nome: string; attivo: boolean; fatto: boolean; scala: number; dueRighe: boolean; ridotto: boolean; fase: number; grande?: boolean;
}) {
  const k = scala * (grande ? 1.35 : 1);
  const occhi = accento ?? colore;
  const parole = dueRighe ? nome.split(" ") : [nome];
  return (
    <g transform={`translate(${pos.x} ${pos.y})`}>
      <g transform={`scale(${k})`}>
        {/* alone e ombra */}
        {attivo && (
          <motion.circle r={46} fill={colore} initial={{ opacity: 0 }} animate={{ opacity: ridotto ? 0.16 : [0.1, 0.24, 0.1] }} transition={{ duration: 1.4, repeat: Infinity }} />
        )}
        <ellipse cx={0} cy={36} rx={attivo ? 18 : 15} ry={4} fill="rgba(0,0,0,0.35)" />

        <motion.g
          animate={ridotto ? undefined : attivo ? { y: [0, -7, 0], rotate: [0, -3, 3, 0] } : { y: [0, -3, 0] }}
          transition={attivo ? { duration: 0.7, repeat: Infinity, ease: "easeInOut" } : { duration: 2.6, repeat: Infinity, ease: "easeInOut", delay: fase }}
        >
          {/* antenna */}
          <line x1={0} y1={-30} x2={0} y2={-40} stroke={colore} strokeWidth={2.5} strokeLinecap="round" />
          <motion.circle
            cx={0} cy={-43} r={4}
            fill={attivo ? "#FFB547" : colore}
            animate={attivo && !ridotto ? { opacity: [1, 0.3, 1] } : { opacity: 1 }}
            transition={{ duration: 0.5, repeat: Infinity }}
          />
          {grande && <path d="M-21 -14 a21 21 0 0 1 42 0" fill="none" stroke="#6B93FF" strokeWidth={2.5} />}
          {/* testa */}
          <rect x={-20} y={-31} width={40} height={30} rx={10} fill="#1A2550" stroke={colore} strokeWidth={2} />
          <rect x={-14} y={-25} width={28} height={17} rx={6} fill="#0A1024" />
          <motion.g
            animate={ridotto ? undefined : { scaleY: [1, 1, 0.1, 1] }}
            transition={{ duration: 3.4 + fase, repeat: Infinity, times: [0, 0.9, 0.95, 1], delay: fase }}
            style={{ originY: "-16.5px" }}
          >
            <circle cx={-6} cy={-16.5} r={attivo ? 3.4 : 2.6} fill={occhi} />
            <circle cx={6} cy={-16.5} r={attivo ? 3.4 : 2.6} fill={occhi} />
          </motion.g>
          {/* corpo */}
          <rect x={-15} y={1} width={30} height={24} rx={7} fill="#1A2550" stroke={colore} strokeWidth={2} />
          <circle cx={0} cy={11} r={3.5} fill={attivo ? "#FFB547" : colore} opacity={attivo ? 1 : 0.7} />
          {/* braccia: al lavoro si muovono */}
          <motion.rect
            x={-23} y={3} width={6} height={16} rx={3} fill={colore}
            style={{ originX: "-20px", originY: "4px" }}
            animate={attivo && !ridotto ? { rotate: [0, 35, -10, 35, 0] } : { rotate: 0 }}
            transition={{ duration: 0.8, repeat: attivo ? Infinity : 0 }}
          />
          <motion.rect
            x={17} y={3} width={6} height={16} rx={3} fill={colore}
            style={{ originX: "20px", originY: "4px" }}
            animate={attivo && !ridotto ? { rotate: [0, -35, 10, -35, 0] } : { rotate: 0 }}
            transition={{ duration: 0.8, repeat: attivo ? Infinity : 0, delay: 0.2 }}
          />
          {/* ruota */}
          <rect x={-9} y={26} width={18} height={6} rx={3} fill={colore} opacity={0.8} />
        </motion.g>

        {fatto && (
          <g transform="translate(20 -30)">
            <circle r={8} fill="#2FD17C" />
            <path d="M-3.5 0l2.5 2.5 4.5-5" stroke="#0A1024" strokeWidth={2} fill="none" strokeLinecap="round" />
          </g>
        )}
      </g>
      <text y={(grande ? 58 : 52) * scala + 6} textAnchor="middle" fill={attivo ? "#fff" : "rgba(233,237,248,0.72)"} fontSize={dueRighe ? 12 : 14.5} fontWeight={attivo ? 700 : 500}>
        {parole.map((p, n) => (
          <tspan key={n} x={0} dy={n === 0 ? 0 : 14}>{p}</tspan>
        ))}
      </text>
    </g>
  );
}

function Telefono({ pos, nome, colore, attivo, scala, ridotto }: { pos: Pos; nome: string; colore: string; attivo: boolean; scala: number; ridotto: boolean }) {
  return (
    <g transform={`translate(${pos.x} ${pos.y})`}>
      <g transform={`scale(${scala})`}>
        {attivo && <motion.circle r={50} fill={colore} animate={{ opacity: ridotto ? 0.15 : [0.08, 0.22, 0.08] }} transition={{ duration: 1.4, repeat: Infinity }} />}
        <motion.g animate={attivo && !ridotto ? { rotate: [0, -6, 6, -4, 0] } : { rotate: 0 }} transition={{ duration: 0.6, repeat: attivo ? Infinity : 0, repeatDelay: 0.8 }}>
          <rect x={-22} y={-38} width={44} height={76} rx={9} fill="#1A2550" stroke={colore} strokeWidth={2} />
          <rect x={-17} y={-30} width={34} height={58} rx={4} fill={attivo ? colore : "#0A1024"} opacity={attivo ? 0.9 : 1} style={{ transition: "fill .3s" }} />
          {attivo && (
            <g fill="#0A1024">
              <rect x={-12} y={-22} width={20} height={6} rx={3} />
              <rect x={-8} y={-11} width={20} height={6} rx={3} />
              <rect x={-12} y={0} width={14} height={6} rx={3} />
            </g>
          )}
        </motion.g>
      </g>
      <text y={56 * scala + 4} textAnchor="middle" fill={attivo ? "#fff" : "rgba(233,237,248,0.72)"} fontSize={14.5} fontWeight={attivo ? 700 : 600}>{nome}</text>
    </g>
  );
}

// ───────────── Oggetti in viaggio ─────────────

function Icona({ ogg, colore }: { ogg: Oggetto; colore: string }) {
  const fondo = <rect x={-15} y={-12} width={30} height={24} rx={6} fill="#F3F5FA" stroke={colore} strokeWidth={2} />;
  const c = "#1A2233";
  switch (ogg) {
    case "ok":
      return (<g><circle r={14} fill="#FFB547" /><path d="M-6 0l4 4 8-8" stroke="#0A1024" strokeWidth={2.6} fill="none" strokeLinecap="round" /></g>);
    case "msg":
      return (<g><path d="M-15 -11h30a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5h-20l-8 6v-6h-2a5 5 0 0 1-5-5v-12a5 5 0 0 1 5-5z" fill="#F3F5FA" stroke={colore} strokeWidth={2} /><path d="M-9 -3h20M-9 3h12" stroke={c} strokeWidth={2} strokeLinecap="round" /></g>);
    case "agenda":
      return (<g>{fondo}<rect x={-15} y={-12} width={30} height={7} rx={3} fill={colore} /><path d="M-8 1h4M2 1h4M-8 7h4" stroke={c} strokeWidth={2.2} strokeLinecap="round" /></g>);
    case "euro":
      return (<g>{fondo}<text x={0} y={6} textAnchor="middle" fontSize={16} fontWeight={700} fill={c}>€</text></g>);
    case "img":
      return (<g>{fondo}<circle cx={-6} cy={-4} r={3} fill="#FFB547" /><path d="M-13 9l8-8 6 6 4-4 8 6" stroke={colore} strokeWidth={2.2} fill="none" /></g>);
    case "mail":
      return (<g>{fondo}<path d="M-13 -9l13 10 13-10" stroke={c} strokeWidth={2} fill="none" /></g>);
    case "grafico":
      return (<g>{fondo}<path d="M-8 7v-5M-1 7v-10M6 7v-7" stroke={colore} strokeWidth={3.5} strokeLinecap="round" /></g>);
    case "piano":
      return (<g>{fondo}<path d="M-9 -5h4M-1 -5h10M-9 1h4M-1 1h10M-9 7h4M-1 7h7" stroke={c} strokeWidth={2} strokeLinecap="round" /></g>);
    default:
      return (<g>{fondo}<circle cx={-7} cy={-3} r={3} fill={colore} /><path d="M-1 -4h9M-9 4h17" stroke={c} strokeWidth={2} strokeLinecap="round" /></g>);
  }
}

function Pacco({ da, a, ogg, colore, ritardo, ridotto }: { da: Pos; a: Pos; ogg: Oggetto; colore: string; ritardo: number; ridotto: boolean }) {
  if (ridotto) return null;
  // un piccolo arco: l'oggetto "vola" da un robot all'altro
  const mx = (da.x + a.x) / 2, my = Math.min(da.y, a.y) - 40;
  return (
    <motion.g
      initial={{ x: da.x, y: da.y, opacity: 0, scale: 0.5 }}
      animate={{ x: [da.x, mx, a.x], y: [da.y, my, a.y], opacity: [0, 1, 1, 0], scale: [0.6, 1.15, 0.8] }}
      exit={{ opacity: 0 }}
      transition={{ duration: VIAGGIO, delay: ritardo, ease: "easeInOut", opacity: { duration: VIAGGIO, delay: ritardo, times: [0, 0.15, 0.85, 1] } }}
    >
      <Icona ogg={ogg} colore={colore} />
    </motion.g>
  );
}

function Bolla({ L, passo, ridotto }: { L: Layout; passo: Passo; ridotto: boolean }) {
  const p = L.pos[passo.chi];
  const ok = passo.chi === "tu" && passo.testo === "Sì, fallo";
  const righe = ok ? [passo.testo] : aCapo(passo.testo, L.caratteri);
  const lh = L.font * 1.3;
  const w = ok ? 130 : Math.min(L.bolla, Math.max(...righe.map((r) => r.length)) * L.font * 0.54 + 30);
  const h = righe.length * lh + 22;
  const testa = 62 * L.scala * (passo.chi === "manager" ? 1.3 : 1);
  // sopra il robot se c'è posto, altrimenti sotto
  let y = p.y - testa - h - 8;
  let sotto = false;
  if (y < 6) { y = p.y + testa + 26 * L.scala + (L.dueRighe ? 14 : 0); sotto = true; }
  const x = Math.max(8, Math.min(L.w - w - 8, p.x - w / 2));
  const fondo = ok ? "#FFB547" : "#F3F5FA";
  const coda = Math.max(x + 16, Math.min(x + w - 16, p.x));
  return (
    <motion.g
      initial={{ opacity: 0, y: sotto ? -6 : 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: ridotto ? 0 : 0.3, delay: ridotto || !passo.da ? 0 : VIAGGIO * 0.8 }}
    >
      <rect x={x} y={y} width={w} height={h} rx={14} fill={fondo} style={{ filter: "drop-shadow(0 6px 18px rgba(0,0,0,.35))" }} />
      {!ok && <rect x={x} y={y + 10} width={4} height={h - 20} rx={2} fill={colore(passo.chi)} />}
      <path d={sotto ? `M${coda - 8} ${y} L${coda} ${y - 9} L${coda + 8} ${y}` : `M${coda - 8} ${y + h} L${coda} ${y + h + 9} L${coda + 8} ${y + h}`} fill={fondo} />
      <text x={ok ? x + w / 2 : x + 16} y={y + 11 + L.font} fontSize={L.font} fill="#1A2233" fontWeight={ok ? 700 : 500} textAnchor={ok ? "middle" : "start"}>
        {righe.map((r, n) => (
          <tspan key={n} x={ok ? x + w / 2 : x + 16} dy={n === 0 ? 0 : lh}>{r}</tspan>
        ))}
      </text>
    </motion.g>
  );
}
