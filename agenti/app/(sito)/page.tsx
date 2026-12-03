import Link from "next/link";
import SignalField from "@/components/sito/SignalField";
import TitoloHero from "@/components/sito/TitoloHero";
import LiveDemo from "@/components/sito/LiveDemo";
import Nastro from "@/components/sito/Nastro";
import Giornata from "@/components/sito/Giornata";
import Calcolatore from "@/components/sito/Calcolatore";
import Team from "@/components/sito/Team";
import Robottini from "@/components/sito/Robottini";
import Interruttore from "@/components/sito/Interruttore";
import LeadForm from "@/components/sito/LeadForm";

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
  [
    "Funziona anche se lavoro su appuntamento?",
    "Sì. Parrucchieri, centri estetici, studi dentistici e fisioterapisti scrivono nel profilo servizi, durata e orari: Clarillo propone ai clienti solo i posti liberi, fissa l'appuntamento in agenda e il giorno prima lo ricorda al cliente. L'agenda la vedi anche nel calendario del telefono.",
  ],
  [
    "Va bene per uno studio medico o dentistico?",
    "Sì, per prenotazioni, prezzi e informazioni pratiche. Clarillo non fa diagnosi e non dà consigli medici: davanti a un sintomo propone il primo posto libero o invita a chiamare lo studio. Nel profilo scrivi tu cosa può dire e cosa no.",
  ],
  ["Serve essere bravi con il computer?", "No. Si usa anche dal telefono: leggi, tocchi Sì, fallo, fatto."],
  ["Posso disdire?", "Sì, quando vuoi e senza penali. Il mensile si ferma alla fine del mese già pagato."],
  [
    "Che fine fanno i dati dei miei clienti?",
    "Servono solo a far funzionare il servizio per te: non li vendiamo e non li usiamo per altro. Puoi cancellare un contatto in qualsiasi momento.",
  ],
];

const garanzie = [
  ["Usa solo quello che scrivi tu", "Prezzi, orari, regole e cose da non dire mai stanno nel tuo profilo. Se una cosa non c'è, dice al cliente che lo ricontatti tu e te lo segnala."],
  ["Si presenta come assistente", "Nel primo messaggio dice di essere l'assistente virtuale della tua attività, come chiede la legge europea."],
  ["I dati restano tuoi", "Servono solo a lavorare per te. Non li vendiamo e puoi cancellare un contatto quando vuoi."],
];

const h2Scuro = "text-[2.2rem] font-bold leading-[1.02] tracking-[-0.035em] text-white sm:text-[3.2rem]";
const h2Chiaro = "text-[2.2rem] font-bold leading-[1.02] tracking-[-0.035em] text-inchiostro sm:text-[3.2rem]";
const fascia = "mx-auto max-w-7xl px-4 sm:px-6";

export default function Home() {
  return (
    <>
      {/* Apertura: il titolo, poi la demo dal vivo */}
      <section className="scuro relative -mt-[72px] overflow-hidden pt-[72px]">
        <SignalField />
        <div className="pointer-events-none absolute left-1/2 top-[-20%] h-[640px] w-[900px] -translate-x-1/2 rounded-full bg-segnale/20 blur-[140px]" aria-hidden="true" />
        <div className={`${fascia} relative pb-20 pt-14 sm:pt-20`}>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-white/80 backdrop-blur">
            <span className="punto-vivo relative inline-block h-1.5 w-1.5 rounded-full bg-wa text-wa" />
            Fase pilota aperta: due mesi gratis
          </p>
          <div className="mt-6 grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
            <TitoloHero righe={["Ti scrivono mentre lavori.", "Clarillo risponde."]} />
            <div>
              <p className="max-w-md text-[1.15rem] leading-relaxed text-white/75">
                Agenti AI che rispondono ai clienti della tua attività su WhatsApp, fissano gli appuntamenti, tengono in
                ordine i contatti e ti ricordano chi richiamare. Per le cose importanti chiedono prima a te.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="#candidati" className="rounded-xl bg-white px-5 py-3 font-semibold text-notte transition-transform hover:scale-[1.03]">
                  Prova gratis per due mesi
                </Link>
                <Link href="#demo" className="rounded-xl border border-white/20 px-5 py-3 font-semibold text-white hover:bg-white/5">
                  Provalo qui sotto
                </Link>
              </div>
            </div>
          </div>

          <div id="demo" className="mt-16 scroll-mt-24 rounded-[2rem] border border-white/10 bg-notte/60 p-4 backdrop-blur-md sm:p-7">
            <LiveDemo />
          </div>
        </div>

        <div className="relative border-t border-white/10 py-14">
          <div className={fascia}>
            <h2 className="max-w-3xl text-[1.6rem] font-bold leading-tight tracking-[-0.025em] text-white sm:text-[2rem]">
              Per chi lavora su richiesta o su appuntamento.{" "}
              <span className="text-white/50">
                Elettricisti, idraulici, dentisti, parrucchieri, centri estetici, fisioterapisti, officine, serramenti,
                fotovoltaico, B&amp;B, agenzie immobiliari.
              </span>
            </h2>
          </div>
          <div className="mt-8">
            <Nastro />
          </div>
        </div>
      </section>

      {/* Una giornata */}
      <section id="come-funziona" className="scroll-mt-16">
        <Giornata />
      </section>

      {/* Il conto */}
      <section className={`${fascia} py-24`}>
        <h2 className={`${h2Chiaro} max-w-3xl`}>Quanto ti costa rispondere a mano?</h2>
        <p className="mt-4 max-w-2xl text-[1.15rem] leading-relaxed text-grafite">
          Ogni messaggio sono pochi minuti. Messi insieme, sono giornate intere al mese, e clienti che intanto aspettano.
        </p>
        <div className="mt-12">
          <Calcolatore />
        </div>
      </section>

      {/* Il team e il controllo */}
      <section className="scuro relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 top-20 h-[500px] w-[500px] rounded-full bg-segnale/10 blur-[120px]" aria-hidden="true" />
        <div className={`${fascia} relative py-24`}>
          <h2 className={`${h2Scuro} max-w-3xl`}>Un piccolo team di agenti, guidato dal Manager</h2>
          <p className="mt-4 max-w-2xl text-[1.15rem] leading-relaxed text-white/70">
            Tu parli solo con il Manager, in chat: «chi devo richiamare oggi?», «com&apos;è andata la settimana?». Lui
            mette al lavoro gli agenti giusti. Tocca un agente per vedere cosa fa.
          </p>
          <div className="mt-14">
            <Team />
          </div>
        </div>
        <div id="al-lavoro" className={`${fascia} relative scroll-mt-16 border-t border-white/10 py-24`}>
          <h2 className={`${h2Scuro} max-w-3xl`}>Guarda il team al lavoro</h2>
          <p className="mt-4 max-w-2xl text-[1.15rem] leading-relaxed text-white/70">
            Ogni robottino è un agente, nella sua area. Segui chi passa il lavoro a chi, dal primo messaggio del
            cliente fino al tuo «sì, fallo». Scegli una storia.
          </p>
          <div className="mt-10">
            <Robottini />
          </div>
        </div>
        <div className={`${fascia} relative border-t border-white/10 py-24`}>
          <h2 className={h2Scuro}>L&apos;ultima parola è tua</h2>
          <p className="mb-12 mt-4 max-w-2xl text-[1.15rem] leading-relaxed text-white/70">
            Scegli tu quanto lasciare fare a Clarillo. Prova l&apos;interruttore.
          </p>
          <Interruttore />
        </div>
      </section>

      {/* Fiducia */}
      <section className={`${fascia} py-24`}>
        <h2 className={`${h2Chiaro} max-w-3xl`}>Fatto per non metterti in imbarazzo</h2>
        <ul className="mt-12 grid gap-10 md:grid-cols-3">
          {garanzie.map(([t, d]) => (
            <li key={t} className="border-t-2 border-inchiostro pt-5">
              <h3 className="text-xl font-bold tracking-[-0.01em]">{t}</h3>
              <p className="mt-2 text-[1.05rem] leading-relaxed text-grafite">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Prezzi */}
      <section id="prezzi" className={`${fascia} scroll-mt-20 pb-24`}>
        <h2 className={h2Chiaro}>Quanto costa</h2>
        <div className="mt-12 grid gap-5 lg:grid-cols-[1.2fr_1fr_1fr]">
          <div className="bordo-vivo scuro rounded-[1.75rem] p-7 sm:p-8">
            <p className="text-sm font-medium text-ambra">Adesso</p>
            <h3 className="mt-2 text-[2rem] font-bold leading-tight tracking-[-0.03em] text-white">Fase pilota: due mesi gratis</h3>
            <p className="mt-3 text-white/70">
              Cerchiamo poche attività che lo provino sul serio e ci dicano cosa migliorare. Senza carta di credito: alla
              fine decidi tu se continuare.
            </p>
            <Link href="#candidati" className="mt-6 inline-block rounded-xl bg-white px-5 py-3 font-semibold text-notte transition-transform hover:scale-[1.03]">
              Candidati
            </Link>
          </div>
          {[
            ["Mensile", "99 €", "al mese", "Disdici quando vuoi."],
            ["Annuale", "799 €", "all'anno", "Circa 67 € al mese: quattro mesi in regalo."],
          ].map(([nome, prezzo, per, nota]) => (
            <div key={nome} className="rounded-[1.75rem] border border-inchiostro/10 bg-white p-7 sm:p-8">
              <p className="font-semibold">{nome}</p>
              <p className="mt-3 text-[3rem] font-extrabold leading-none tracking-[-0.04em] text-inchiostro">
                {prezzo}<span className="ml-1 text-lg font-semibold tracking-normal text-grafite">{per}</span>
              </p>
              <p className="mt-3 text-grafite">{nota}</p>
              <ul className="mt-6 space-y-2 border-t border-inchiostro/10 pt-5 text-[15px]">
                {["Fino a 10.000 risposte al mese", "Contatti, ricontatti e chat con il Manager", "Assistenza da persone vere", "IVA inclusa"].map((x) => (
                  <li key={x} className="flex gap-2.5">
                    <svg viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0 text-segnale-scuro" fill="none" aria-hidden="true">
                      <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-grafite">
          Meta fa pagare a parte solo i messaggi verso chi non ti scrive da più di 24 ore: pochi centesimi l&apos;uno,
          addebitati da Meta sul tuo account WhatsApp.
        </p>
      </section>

      {/* Domande */}
      <section id="domande" className={`${fascia} scroll-mt-20 pb-24`}>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className={h2Chiaro}>Domande frequenti</h2>
          <div className="divide-y divide-inchiostro/10 border-y border-inchiostro/10">
            {domande.map(([d, r]) => (
              <details key={d} className="group py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[1.15rem] font-semibold [&::-webkit-details-marker]:hidden">
                  {d}
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-inchiostro/15 text-segnale-scuro transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-[1.05rem] leading-relaxed text-grafite">{r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Candidatura */}
      <section id="candidati" className="scuro relative scroll-mt-16 overflow-hidden">
        <div className="pointer-events-none absolute -left-40 bottom-0 h-[500px] w-[600px] rounded-full bg-segnale/15 blur-[130px]" aria-hidden="true" />
        <div className={`${fascia} relative grid gap-12 py-24 lg:grid-cols-[0.85fr_1.15fr]`}>
          <div>
            <h2 className={h2Scuro}>Candidati alla fase pilota</h2>
            <p className="mt-5 max-w-md text-[1.15rem] leading-relaxed text-white/70">
              Raccontaci in due righe la tua attività. Ti scriviamo noi per capire se Clarillo fa al caso tuo.
            </p>
            <ol className="mt-10 space-y-4 text-white/80">
              {["Ci racconti come lavori", "Prepariamo insieme il profilo e colleghiamo WhatsApp", "Due mesi gratis, poi decidi tu"].map((t, i) => (
                <li key={t} className="flex items-center gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 font-mono text-sm text-white">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
          </div>
          <LeadForm />
        </div>
      </section>
    </>
  );
}
