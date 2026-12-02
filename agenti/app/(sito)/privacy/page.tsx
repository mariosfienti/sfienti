import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Informativa privacy" };

/**
 * DA COMPLETARE prima della pubblicazione: i dati del titolare (TITOLARE) e una
 * revisione da parte di un consulente. Riguarda solo il sito e il modulo di candidatura;
 * per il servizio servirà anche un accordo sul trattamento dei dati con ogni cliente.
 */
const TITOLARE = process.env.NEXT_PUBLIC_PRIVACY_TITOLARE ?? "[Nome e cognome del titolare, indirizzo]";
const AGGIORNATA = "2 dicembre 2026";

export default function Privacy() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 text-[1.08rem] leading-relaxed sm:px-6 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-biro [&_li]:mt-1 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
      <h1 className="text-[2.4rem] font-extrabold leading-tight tracking-[-0.03em] text-biro">Informativa privacy</h1>
      <p className="text-grafite">Aggiornata il {AGGIORNATA}</p>

      <p>
        Questa informativa spiega come trattiamo i dati personali raccolti su questo sito, in particolare con il
        modulo di candidatura alla fase pilota, ai sensi del Regolamento UE 2016/679 (GDPR).
      </p>

      <h2>Chi tratta i dati</h2>
      <p>Titolare del trattamento: {TITOLARE}. Per qualsiasi richiesta: <a className="text-biro underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>

      <h2>Quali dati raccogliamo</h2>
      <ul>
        <li>Dal modulo di candidatura: nome e cognome, nome dell&apos;attività, email, e se li indichi telefono, settore e il tuo messaggio.</li>
        <li>Se accedi all&apos;area riservata: il tuo indirizzo email e i cookie tecnici necessari a mantenerti collegato.</li>
      </ul>
      <p>Il sito non usa cookie di profilazione né strumenti di pubblicità.</p>

      <h2>Perché e su quale base</h2>
      <ul>
        <li>Ricontattarti sulla fase pilota e valutare insieme se il servizio fa per te: base giuridica il tuo consenso e le misure precontrattuali richieste da te.</li>
        <li>Farti accedere all&apos;area riservata: esecuzione del servizio che hai richiesto.</li>
      </ul>

      <h2>Per quanto tempo</h2>
      <p>
        I dati della candidatura sono conservati per 24 mesi, poi cancellati, salvo che nel frattempo tu diventi
        cliente. Puoi chiederne la cancellazione prima in qualsiasi momento.
      </p>

      <h2>Chi li vede</h2>
      <p>
        Solo chi gestisce Clarillo e i fornitori che ci servono per far funzionare il sito, nominati responsabili del
        trattamento: hosting del database (Supabase) e invio delle email (Brevo). Alcuni fornitori possono trattare i
        dati fuori dall&apos;Unione europea; in quel caso il trasferimento avviene con le garanzie previste dal GDPR,
        come le clausole contrattuali standard o il Data Privacy Framework UE-USA. Non vendiamo i dati e non li
        cediamo a terzi per fini commerciali.
      </p>

      <h2>I tuoi diritti</h2>
      <p>
        Puoi chiedere in qualsiasi momento di vedere, correggere o cancellare i tuoi dati, di limitarne o opporti al
        trattamento, di riceverli in un formato leggibile e di revocare il consenso, scrivendo a{" "}
        <a className="text-biro underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Se ritieni che il
        trattamento non sia corretto puoi rivolgerti al Garante per la protezione dei dati personali (garanteprivacy.it).
      </p>
    </article>
  );
}
