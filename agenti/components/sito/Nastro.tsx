/** Messaggi veri del lavoro di tutti i giorni, che scorrono. Al passaggio del mouse si fermano. */
const RIGA_1 = [
  ["Elettricista", "È saltata la corrente, venite stasera?"],
  ["Studio dentistico", "Avete posto oggi? Ho mal di denti"],
  ["Parrucchiere", "Sabato riesci a farmi colore e piega?"],
  ["Serramenti", "Quanto costa una finestra in PVC?"],
  ["Centro estetico", "Quanto costa la laminazione ciglia?"],
  ["Idraulico", "Perdo acqua dalla caldaia, quando passate?"],
  ["B&B", "Avete una doppia libera per il ponte?"],
  ["Fisioterapista", "Fate anche la tecar? Ho mal di schiena"],
];
const RIGA_2 = [
  ["Officina", "Quando posso portare l'auto per il tagliando?"],
  ["Agenzia immobiliare", "Il bilocale in centro è ancora libero?"],
  ["Veterinario", "Il cane deve fare il vaccino, avete posto?"],
  ["Fotovoltaico", "Con gli incentivi quanto spendo?"],
  ["Palestra", "Quanto costa l'abbonamento di tre mesi?"],
  ["Barbiere", "C'è posto domani dopo le 18?"],
  ["Ristorante", "Avete un tavolo per 8 sabato sera?"],
  ["Imbianchino", "Quanto chiedete per un appartamento di 80 m²?"],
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
