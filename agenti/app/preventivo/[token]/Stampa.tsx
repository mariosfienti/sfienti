"use client";

export default function Stampa() {
  return (
    <button type="button" onClick={() => window.print()} className="mt-4 text-sm text-neutral-500 underline">
      Stampa o salva in PDF
    </button>
  );
}
