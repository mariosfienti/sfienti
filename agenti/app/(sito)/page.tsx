import Link from "next/link";
import HeroChat from "@/components/sito/HeroChat";
import LeadForm from "@/components/sito/LeadForm";

const giornata = [
  { ora: "07:30", testo: "Sei già al lavoro. Il telefono vibra, ma hai le mani occupate." },
  {
    ora: "07:31",
    testo: "Clarillo risponde al posto tuo: chiede cosa serve, dove e per quando. Usa solo prezzi e informazioni che hai scritto tu.",
  },
  {
    ora: "07:32",
    testo: "Segna il cliente nei contatti, con una nota su cosa vuole.",
    appunto: "Lucia: 4 finestre PVC, Perugia, misure da prendere",
  },
  { ora: "18:30", testo: "Apri Clarillo. Ci sono tre cose da approvare: le leggi, tocchi Sì, fallo, e partono." },
  {
    ora: "Venerdì, 08:30",
    testo: "Ti propone di ricontattare chi aspettava un preventivo. Il messaggio è già scritto, tu devi solo approvarlo.",
  },
];

const cosaFa = [
  ["Risponde su WhatsApp", "Dal numero della tua attività, in pochi secondi, anche la sera e la domenica."],
  ["Tiene i contatti in ordine", "Chi è, cosa vuole, a che punto siete. Senza fogli, senza memoria."],
  ["Ti ricorda chi richiamare", "E prepara il messaggio, così ricontattare qualcuno ti costa un tocco."],
  ["Parla come te", "Tono, prezzi, orari e regole li scrivi tu nel profilo. Li cambi quando vuoi."],
  ["Ti risponde in chat", "Chiedigli \"chi devo richiamare oggi?\" o \"com'è andata la settimana?\"."],
  ["Non inventa", "Se non sa una cosa, dice al cliente che lo ricontatti tu e te lo segnala."],
];

const domande = [
  [
    "Devo cambiare numero di WhatsApp?",
    "No. Clarillo risponde dal numero della tua attività. Se oggi usi l'app WhatsApp Business sul telefono, nella maggior parte dei casi puoi continuare a usarla insieme a Clarillo.",
  ],
  [
    "E se risponde qualcosa di sbagliato?",
    "Usa solo le informazioni che scrivi nel tuo profilo: cosa fai, prezzi, orari, cosa non dire mai. Se non sa rispondere, dice al cliente che lo ricontatti tu. All'inizio puoi approvare ogni risposta prima che parta.",
  ],
  [
    "I clienti sanno che risponde un assistente?",
    "Sì. La legge europea chiede che chi scrive sappia di parlare con un assistente automatico, e Clarillo si presenta così nel primo messaggio. Se un cliente vuole parlare con te, te lo segnala.",
  ],
  [
    "Quanto tempo serve per partire?",
    "Una ventina di minuti: rispondi a dieci domande sulla tua attività e colleghi WhatsApp. Durante la fase pilota ti aiutiamo noi.",
  ],
  ["Serve essere bravi con il computer?", "No. Si usa anche dal telefono: leggi, tocchi Sì, fallo, fatto."],
  ["Posso disdire?", "Sì, quando vuoi e senza penali. Il mensile si ferma alla fine del mese già pagato."],
  [
    "Che fine fanno i dati dei miei clienti?",
    "Servono solo a far funzionare il servizio per te: non li vendiamo e non li usiamo per altro. Puoi cancellare un contatto in qualsiasi momento.",
  ],
];

function Spunta() {
  return (
    <svg viewBox="0 0 28 24" className="mt-1 h-6 w-7 shrink-0 text-biro" fill="none" aria-hidden="true">
      <path d="M3 13.5c2.4 1.6 4.6 4 6.4 7C13 12 18.5 5.6 25 2.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const h2 = "text-[2rem] font-bold leading-[1.1] tracking-[-0.025em] text-biro sm:text-[2.6rem]";

export default function Home() {
  return (
    <>
      {/* Apertura */}
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-8 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pt-16">
        <div>
          <h1 className="text-[2.9rem] font-extrabold leading-[0.98] tracking-[-0.04em] text-biro sm:text-[4.4rem]">
            Ti scrivono mentre lavori. Clarillo risponde.
          </h1>
          <p className="mt-6 max-w-[34rem] text-[1.2rem] leading-relaxed text-inchiostro sm:text-[1.3rem]">
            Risponde ai clienti della tua attività su WhatsApp in pochi secondi, segna tutto nei contatti e ti
            ricorda chi richiamare. Per le cose importanti chiede prima a te.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href="#candidati" className="rounded-lg bg-biro px-6 py-3.5 text-lg font-semibold text-white hover:bg-biro-scuro">
              Prova gratis per due mesi
            </Link>
            <Link href="#come-funziona" className="text-lg font-medium text-biro underline decoration-2 underline-offset-[6px] hover:decoration-evidenziatore">
              Guarda come funziona
            </Link>
          </div>
          <p className="mt-5 text-[15px] text-grafite">Fase pilota aperta a poche attività. Senza carta di credito.</p>
        </div>
        <HeroChat />
      </section>

      {/* Una giornata: è una sequenza vera, quindi gli orari fanno da numerazione */}
      <section id="come-funziona" className="scroll-mt-8 bg-white/70 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className={h2}>Una giornata qualunque, con Clarillo</h2>
          <ol className="mt-12 max-w-3xl border-l-2 border-rosso/70">
            {giornata.map((g) => (
              <li key={g.ora} className="relative pb-10 pl-8 last:pb-0 sm:grid sm:grid-cols-[9rem_1fr] sm:gap-6 sm:pl-0">
                <span className="absolute -left-[7px] top-2 h-3 w-3 rounded-full border-2 border-rosso bg-carta sm:hidden" aria-hidden="true" />
                <p className="font-mano text-xl text-rosso sm:pl-6 sm:text-right">{g.ora}</p>
                <div>
                  <p className="text-[1.15rem] leading-relaxed">{g.testo}</p>
                  {g.appunto && (
                    <p className="mt-3 inline-block -rotate-1 rounded-md border border-biro/25 bg-white px-3 py-1.5 font-mano text-lg text-biro">
                      {g.appunto}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Cosa fa */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className={`${h2} max-w-2xl`}>Quello che oggi tieni a mente, lo tiene Clarillo</h2>
        <ul className="mt-12 grid gap-x-12 gap-y-9 md:grid-cols-2">
          {cosaFa.map(([titolo, testo]) => (
            <li key={titolo} className="flex gap-4">
              <Spunta />
              <div>
                <h3 className="text-xl font-bold">{titolo}</h3>
                <p className="mt-1 max-w-md text-[1.08rem] leading-relaxed text-grafite">{testo}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-12 max-w-2xl text-[1.08rem] text-grafite">
          In arrivo: post per i social e campagne su Facebook e Instagram, sempre con la tua approvazione prima di spendere.
        </p>
      </section>

      {/* Tu decidi */}
      <section className="bg-inchiostro py-20 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-[2rem] font-bold leading-[1.1] tracking-[-0.025em] sm:text-[2.6rem]">L&apos;ultima parola è tua</h2>
          <p className="mt-4 max-w-2xl text-[1.15rem] leading-relaxed text-white/80">
            Scegli tu quanto lasciare fare a Clarillo, e cambi idea con un interruttore.
          </p>
          <div className="mt-12 grid gap-10 md:grid-cols-2">
            <div>
              <p className="inline-block rounded-lg bg-evidenziatore px-3 py-1.5 font-bold text-inchiostro">Sì, fallo</p>
              <h3 className="mt-4 text-xl font-bold">Con la tua approvazione</h3>
              <p className="mt-2 max-w-md text-[1.08rem] leading-relaxed text-white/80">
                Clarillo prepara la risposta, tu la leggi e la approvi. È l&apos;impostazione iniziale, ideale per i primi giorni.
              </p>
            </div>
            <div>
              <p className="inline-flex items-center gap-3 font-bold">
                <span className="relative inline-block h-7 w-12 rounded-full bg-inviato" aria-hidden="true">
                  <span className="absolute left-6 top-1 h-5 w-5 rounded-full bg-white" />
                </span>
                Risposta automatica
              </p>
              <h3 className="mt-4 text-xl font-bold">In autonomia</h3>
              <p className="mt-2 max-w-md text-[1.08rem] leading-relaxed text-white/80">
                Quando ti fidi, accendi l&apos;interruttore: risponde subito e tu rileggi le conversazioni quando vuoi.
              </p>
            </div>
          </div>
          <p className="mt-12 max-w-2xl border-t border-white/15 pt-6 text-[1.08rem] text-white/80">
            In entrambi i casi, niente che costi soldi parte senza il tuo ok.
          </p>
        </div>
      </section>

      {/* Per chi */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className={h2}>Per le attività che vivono di richieste</h2>
        <p className="mt-8 max-w-4xl text-[1.6rem] font-semibold leading-snug tracking-[-0.015em] sm:text-[2.1rem]">
          Serramenti e infissi, fotovoltaico, arredamento, B&amp;B e case vacanza, agenzie immobiliari, matrimoni ed
          eventi.{" "}
          <span className="text-grafite">E chiunque riceva più messaggi di quanti riesca a seguire.</span>
        </p>
      </section>

      {/* Prezzi */}
      <section id="prezzi" className="scroll-mt-8 bg-white/70 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className={h2}>Quanto costa</h2>

          <div className="mt-10 max-w-3xl rounded-2xl border-2 border-inchiostro bg-white p-6 sm:p-8">
            <h3 className="text-2xl font-bold">
              <span className="evidenziato">Fase pilota: due mesi gratis</span>
            </h3>
            <p className="mt-3 text-[1.12rem] leading-relaxed">
              Cerchiamo poche attività che lo provino sul serio e ci dicano cosa migliorare. Non serve la carta di
              credito, e alla fine decidi tu se continuare.
            </p>
            <Link href="#candidati" className="mt-6 inline-block rounded-lg bg-biro px-5 py-3 font-semibold text-white hover:bg-biro-scuro">
              Candidati alla fase pilota
            </Link>
          </div>

          <p className="mt-12 text-lg font-semibold">Dopo la prova</p>
          <div className="mt-4 grid max-w-3xl gap-8 sm:grid-cols-2">
            <div className="border-t-2 border-inchiostro pt-4">
              <p className="text-lg font-semibold">Mensile</p>
              <p className="mt-1 text-[2.6rem] font-extrabold leading-none tracking-[-0.03em] text-biro">
                99 €<span className="text-lg font-semibold text-grafite"> al mese</span>
              </p>
              <p className="mt-2 text-grafite">Disdici quando vuoi.</p>
            </div>
            <div className="border-t-2 border-inchiostro pt-4">
              <p className="text-lg font-semibold">Annuale</p>
              <p className="mt-1 text-[2.6rem] font-extrabold leading-none tracking-[-0.03em] text-biro">
                799 €<span className="text-lg font-semibold text-grafite"> all&apos;anno</span>
              </p>
              <p className="mt-2 text-grafite">Circa 67 € al mese: quattro mesi in regalo.</p>
            </div>
          </div>
          <ul className="mt-8 max-w-3xl space-y-2 text-[1.08rem]">
            {[
              "Risposte ai clienti su WhatsApp: fino a 10.000 al mese",
              "Contatti, ricontatti e chat con Clarillo",
              "Assistenza diretta, da persone",
              "Prezzi IVA inclusa",
            ].map((x) => (
              <li key={x} className="flex gap-3"><Spunta />{x}</li>
            ))}
          </ul>
          <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-grafite">
            Meta fa pagare a parte solo i messaggi verso chi non ti scrive da più di 24 ore: pochi centesimi l&apos;uno,
            addebitati direttamente da Meta sul tuo account WhatsApp.
          </p>
        </div>
      </section>

      {/* Domande */}
      <section id="domande" className="mx-auto max-w-6xl scroll-mt-8 px-4 py-20 sm:px-6">
        <h2 className={h2}>Domande frequenti</h2>
        <div className="mt-10 max-w-3xl divide-y-2 divide-inchiostro/10 border-y-2 border-inchiostro/10">
          {domande.map(([d, r]) => (
            <details key={d} className="group py-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[1.2rem] font-semibold [&::-webkit-details-marker]:hidden">
                {d}
                <span className="mt-1 text-2xl leading-none text-biro transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 max-w-2xl text-[1.08rem] leading-relaxed text-grafite">{r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Candidatura */}
      <section id="candidati" className="mx-auto max-w-6xl scroll-mt-8 px-4 pt-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className={h2}>Candidati alla fase pilota</h2>
            <p className="mt-5 max-w-md text-[1.15rem] leading-relaxed">
              Raccontaci in due righe la tua attività. Ti scriviamo noi per capire se Clarillo fa al caso tuo.
            </p>
            <p className="mt-8 max-w-xs -rotate-2 font-mano text-xl leading-snug text-biro">
              due mesi gratis, poi decidi tu
            </p>
          </div>
          <LeadForm />
        </div>
      </section>
    </>
  );
}
