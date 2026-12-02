import { Mark } from "./Logo";

/** Ritmo della scena d'apertura, in secondi. */
const T = { cliente: 0.4, scrive: 1.0, risposta: 2.3, nota: 3.0, approva: 3.7 };
const delay = (s: number) => ({ animationDelay: `${s}s` });

/**
 * La scena che spiega il prodotto senza parole: un cliente scrive la sera,
 * Clarillo risponde subito, poi chiede al titolare se ricontattarlo.
 * L'attività e la cliente sono inventate.
 */
export default function HeroChat() {
  return (
    <div className="relative mx-auto w-full max-w-[380px] pb-6" aria-label="Esempio: una cliente scrive alle 21:47 e Clarillo risponde subito">
      {/* Telefono */}
      <div className="rounded-[2.4rem] border-[3px] border-inchiostro bg-white p-2 shadow-[10px_12px_0_0_rgba(29,63,166,0.14)]">
        <div className="overflow-hidden rounded-[1.9rem] bg-[#EEF1F6]">
          <div className="flex items-center gap-3 bg-white px-4 pb-3 pt-5">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-biro text-sm font-bold text-white" aria-hidden="true">IB</div>
            <div className="leading-tight">
              <div className="text-[15px] font-semibold">Infissi Bellini</div>
              <div className="text-xs text-grafite">risponde Clarillo</div>
            </div>
          </div>

          <div className="space-y-3 px-3 pb-36 pt-4 text-[14.5px] leading-snug" role="log">
            <p className="text-center text-xs text-grafite">Martedì</p>

            <div className="chat-step max-w-[85%] rounded-2xl rounded-tl-md bg-white px-3.5 py-2.5" style={delay(T.cliente)}>
              Buonasera, fate anche finestre in PVC? Ne servirebbero 4 per un appartamento a Perugia
              <span className="mt-1 block text-right text-[11px] text-grafite">21:47</span>
            </div>

            {/* "Sta scrivendo" occupa lo stesso posto della risposta, così non lascia buchi */}
            <div className="relative">
              <div className="chat-typing absolute right-0 top-0 flex w-16 justify-center gap-1 rounded-2xl bg-biro-chiaro py-3" style={delay(T.scrive)} aria-hidden="true">
                {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-biro/60" />)}
              </div>

            <div className="chat-step ml-auto max-w-[88%] rounded-2xl rounded-tr-md bg-biro-chiaro px-3.5 py-2.5" style={delay(T.risposta)}>
              Buonasera Lucia, sono l&apos;assistente virtuale di Infissi Bellini. Sì, facciamo finestre in PVC su misura. Ha già le misure indicative? Il sopralluogo a Perugia è gratuito.
              <span className="mt-1 flex items-center justify-end gap-1 text-[11px] text-grafite">
                21:47 <Mark className="h-3.5 w-3.5 text-inviato" />
              </span>
            </div>
            </div>
          </div>
        </div>
      </div>

      {/* Appunto a penna */}
      <p
        className="chat-step absolute -right-2 top-[38%] hidden w-36 rotate-[-4deg] font-mano text-[1.15rem] leading-tight text-biro lg:-right-40 lg:block"
        style={delay(T.nota)}
        aria-hidden="true"
      >
        <svg viewBox="0 0 60 30" className="mb-1 h-6 w-12 -scale-x-100" fill="none"><path d="M2 26C14 8 34 4 56 6m0 0l-8-5m8 5l-7 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        risposto subito, anche alle 21:47
      </p>

      {/* Richiesta di approvazione al titolare */}
      <div
        className="chat-step absolute bottom-0 left-0 w-[92%] rotate-[-1.5deg] rounded-xl border-2 border-inchiostro bg-white p-4 shadow-[6px_6px_0_0_rgba(26,34,51,0.12)] sm:-left-10 sm:w-[300px]"
        style={delay(T.approva)}
      >
        <p className="text-[13px] text-grafite">Clarillo ti chiede</p>
        <p className="mt-1 font-semibold leading-snug">Ricontatto Lucia venerdì per fissare il sopralluogo?</p>
        <div className="mt-3 flex gap-2" aria-hidden="true">
          <span className="rounded-lg bg-evidenziatore px-3 py-1.5 text-sm font-bold">Sì, fallo</span>
          <span className="rounded-lg border-2 border-inchiostro/15 px-3 py-1.5 text-sm">No</span>
        </div>
      </div>
    </div>
  );
}
