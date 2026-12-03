"use client";

import { useActionState } from "react";
import { createImage, type ImageState } from "./actions";
import { IMAGE_FORMATS } from "@/lib/images-formats";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";

export default function NuovaImmagine({ attiva }: { attiva: boolean }) {
  const [state, action, pending] = useActionState<ImageState, FormData>(createImage, { status: "idle" });
  return (
    <form action={action} className="space-y-3 rounded-xl border border-neutral-200 p-4 text-sm dark:border-neutral-800">
      <h2 className="font-semibold">Nuova immagine</h2>
      {!attiva && <p className="text-neutral-500">La generazione di immagini non è ancora attiva su questo account.</p>}
      <label className="block">
        Cosa deve mostrare
        <textarea name="prompt" rows={4} required minLength={5} disabled={!attiva}
          placeholder="Soggiorno luminoso con finestre nuove in PVC bianco, luce del mattino, foto realistica"
          className={campo} />
      </label>
      <label className="block">
        Formato
        <select name="format" defaultValue="quadrato" disabled={!attiva} className={campo}>
          {Object.entries(IMAGE_FORMATS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
        </select>
      </label>
      <p className="text-xs text-neutral-500">Costa 5 crediti. Le immagini sono generate dall&apos;IA: non usarle per mostrare lavori che non hai fatto.</p>
      {state.status === "error" && <p role="alert" className="text-red-600">{state.message}</p>}
      {state.status === "ok" && <p role="status" className="text-green-700">Immagine pronta, la trovi qui sotto.</p>}
      <button disabled={!attiva || pending} className="w-full rounded-lg bg-neutral-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900">
        {pending ? "Sto disegnando… (fino a un minuto)" : "Crea immagine"}
      </button>
    </form>
  );
}
