"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitLead, type LeadState } from "@/app/(sito)/actions";

const input =
  "mt-1.5 w-full rounded-lg border-2 border-inchiostro/15 bg-white px-3.5 py-2.5 text-[16px] text-inchiostro placeholder:text-grafite/60 focus:border-biro focus:outline-none";

export default function LeadForm() {
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLead, { status: "idle" });

  if (state.status === "ok") {
    return (
      <div role="status" className="rounded-2xl border-2 border-inchiostro bg-white p-6 sm:p-8">
        <p className="font-mano text-2xl text-biro">Ricevuta!</p>
        <p className="mt-2 text-lg">
          Grazie. Ti scriviamo noi per capire come lavori e decidere insieme se la fase pilota fa al caso tuo.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="rounded-2xl border-2 border-inchiostro bg-white p-6 sm:p-8" noValidate={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="font-medium">Nome e cognome</span>
          <input name="name" required autoComplete="name" className={input} />
        </label>
        <label className="block">
          <span className="font-medium">Nome dell&apos;attività</span>
          <input name="business_name" required autoComplete="organization" className={input} />
        </label>
        <label className="block">
          <span className="font-medium">Email</span>
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
        <label className="block">
          <span className="font-medium">Telefono <span className="font-normal text-grafite">(facoltativo)</span></span>
          <input name="phone" type="tel" autoComplete="tel" className={input} />
        </label>
        <label className="block sm:col-span-2">
          <span className="font-medium">Di cosa ti occupi?</span>
          <input name="sector" placeholder="Es. serramenti in provincia di Perugia" className={input} />
        </label>
        <label className="block sm:col-span-2">
          <span className="font-medium">Quanti messaggi ricevi e cosa ti chiedono? <span className="font-normal text-grafite">(facoltativo)</span></span>
          <textarea name="message" rows={3} className={input} />
        </label>
      </div>

      {/* Trappola per bot: invisibile alle persone */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Sito web<input name="sito_web" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <label className="mt-5 flex items-start gap-3 text-[15px] text-grafite">
        <input type="checkbox" name="privacy" required className="mt-1 h-4 w-4 shrink-0 accent-biro" />
        <span>
          Acconsento al trattamento dei miei dati per essere ricontattato sulla fase pilota, come descritto
          nell&apos;<Link href="/privacy" className="text-biro underline">informativa privacy</Link>.
        </span>
      </label>

      {state.status === "error" && (
        <p role="alert" className="mt-4 font-medium text-rosso">{state.message}</p>
      )}

      <button
        disabled={pending}
        className="mt-6 w-full rounded-lg bg-biro px-6 py-3.5 text-lg font-semibold text-white hover:bg-biro-scuro disabled:opacity-60 sm:w-auto"
      >
        {pending ? "Invio in corso..." : "Invia la candidatura"}
      </button>
    </form>
  );
}
