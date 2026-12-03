/** Messaggi veri del lavoro di tutti i giorni, che scorrono. Al passaggio del mouse si fermano. */
const RIGA_1 = [
  ["Serramenti", "Quanto costa una finestra in PVC?"],
  ["B&B", "Avete una doppia libera per il ponte?"],
  ["Fotovoltaico", "Con gli incentivi quanto spendo?"],
  ["Agenzia immobiliare", "Il bilocale in centro è ancora libero?"],
  ["Arredamento", "Fate anche cucine su misura?"],
  ["Matrimoni", "Siete liberi il 14 giugno?"],
];
const RIGA_2 = [
  ["Casa vacanze", "Si può fare il check-in dopo le 22?"],
  ["Serramenti", "Che tempi avete per una porta blindata?"],
  ["Fotovoltaico", "Si può aggiungere la batteria?"],
  ["Eventi", "Mi mandate il listino per 80 persone?"],
  ["Agenzia immobiliare", "Quanto vale casa mia?"],
  ["Arredamento", "Siete aperti sabato pomeriggio?"],
];

function Riga({ voci, lento = false }: { voci: string[][]; lento?: boolean }) {
  const doppia = [...voci, ...voci];
  return (
    <div className="nastro-box overflow-hidden">
      <ul className={`nastro flex w-max gap-3 ${lento ? "nastro-lento" : ""}`}>
        {doppia.map(([settore, testo], i) => (
          <li key={i} aria-hidden={i >= voci.length} className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <span className="rounded-full bg-segnale/15 px-2 py-0.5 text-xs font-medium text-segnale">{settore}</span>
            <span className="whitespace-nowrap text-white/85">“{testo}”</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Nastro() {
  return (
    <div className="space-y-3 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
      <Riga voci={RIGA_1} />
      <Riga voci={RIGA_2} lento />
    </div>
  );
}
