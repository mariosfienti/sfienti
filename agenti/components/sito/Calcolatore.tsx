"use client";

import { useState } from "react";
import Numero from "./Numero";

const PREZZO = 99;

function Cursore({ id, etichetta, valore, min, max, passo = 1, unita, onChange }: {
  id: string; etichetta: string; valore: number; min: number; max: number; passo?: number; unita: string; onChange: (v: number) => void;
}) {
  const pct = ((valore - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-medium">{etichetta}</label>
        <span className="font-mono text-lg tabular-nums text-segnale-scuro">{valore} {unita}</span>
      </div>
      <input
        id={id} type="range" min={min} max={max} step={passo} value={valore}
        onChange={(e) => onChange(Number(e.target.value))}
        className="cursore-range mt-3 w-full"
        style={{ "--pct": `${pct}%` } as React.CSSProperties}
      />
    </div>
  );
}

export default function Calcolatore() {
  const [messaggi, setMessaggi] = useState(25);
  const [minuti, setMinuti] = useState(3);
  const [fuori, setFuori] = useState(40);

  const alMese = messaggi * 30;
  const ore = (alMese * minuti) / 60;
  const inAttesa = Math.round((alMese * fuori) / 100);
  const centesimi = (PREZZO / alMese) * 100;

  return (
    <div className="grid gap-10 rounded-[2rem] border border-inchiostro/10 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(10,16,36,0.35)] sm:p-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
      <div className="space-y-8">
        <Cursore id="calc-messaggi" etichetta="Messaggi che ricevi al giorno" valore={messaggi} min={5} max={120} unita="" onChange={setMessaggi} />
        <Cursore id="calc-minuti" etichetta="Minuti per rispondere a ognuno" valore={minuti} min={1} max={10} unita="min" onChange={setMinuti} />
        <Cursore id="calc-fuori" etichetta="Quanti arrivano mentre non puoi rispondere" valore={fuori} min={0} max={90} passo={5} unita="%" onChange={setFuori} />
        <p className="text-sm text-grafite">Muovi i cursori con i tuoi numeri. Il calcolo usa solo quelli.</p>
      </div>
      <dl className="grid content-center gap-6 sm:grid-cols-2 lg:grid-cols-1">
        <div>
          <dt className="text-grafite">Tempo che passi a rispondere, ogni mese</dt>
          <dd className="mt-1 text-[3.2rem] font-extrabold leading-none tracking-[-0.04em] text-inchiostro">
            <Numero valore={ore} /> <span className="text-2xl font-bold">ore</span>
          </dd>
        </div>
        <div>
          <dt className="text-grafite">Clienti che aspettano una risposta per ore</dt>
          <dd className="mt-1 text-[3.2rem] font-extrabold leading-none tracking-[-0.04em] text-inchiostro">
            <Numero valore={inAttesa} /> <span className="text-2xl font-bold">al mese</span>
          </dd>
        </div>
        <div className="border-t border-inchiostro/10 pt-5 sm:col-span-2 lg:col-span-1">
          <dt className="text-grafite">Con Clarillo ogni risposta ti costa</dt>
          <dd className="mt-1 text-[2.2rem] font-extrabold leading-none tracking-[-0.03em] text-segnale-scuro">
            <Numero valore={centesimi} decimali={1} /> <span className="text-xl font-bold">centesimi</span>
          </dd>
          <dd className="mt-1 text-sm text-grafite">Piano mensile da {PREZZO} €, risposte in pochi secondi a qualsiasi ora.</dd>
        </div>
      </dl>
    </div>
  );
}
