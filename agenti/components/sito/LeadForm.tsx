"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitLead, type LeadState } from "@/app/(sito)/actions";

const input =
  "mt-1.5 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-[16px] text-white placeholder:text-white/35 focus:border-segnale focus:bg-white/[0.07] focus:outline-none";

export default function LeadForm() {
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLead, { status: "idle" });

  if (state.status === "ok") {
    return (
      <div role="status" className="rounded-[1.75rem] border border-wa/40 bg-wa/[0.06] p-6 sm:p-8">
        <p className="text-2xl font-bold text-wa">Candidatura ricevuta</p>
        <p className="mt-2 text-lg text-white/80">
          Grazie. Ti scriviamo noi per capire come lavori e decidere insieme se la fase pilota fa al caso tuo.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="rounded-[1.75rem] border border-white/10 bg-notte-2/80 p-6 backdrop-blur sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="font-medium text-white/90">Nome e cognome</span>
          <input name="name" required autoComplete="name" className={input} />
        </label>
        <label className="block">
          <span className="font-medium text-white/90">Nome dell&apos;attività</span>
          <input name="business_name" required autoComplete="organization" className={input} />
        </label>
        <label className="block">
          <span className="font-medium text-white/90">Email</span>
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
        <label className="block">
          <span className="font-medium text-white/90">Telefono <span className="font-normal text-white/45">(facoltativo)</span></span>
          <input name="phone" type="tel" autoComplete="tel" className={input} />
        </label>
        <label className="block sm:col-span-2">
          <span className="font-medium text-white/90">Di cosa ti occupi?</span>
          <input name="sector" placeholder="Es. parrucchiere a Foligno, elettricista a Perugia" className={input} />
        </label>
        <label className="block sm:col-span-2">
          <span className="font-medium text-white/90">Quanti messaggi ricevi e cosa ti chiedono? <span className="font-normal text-white/45">(facoltativo)</span></span>
          <textarea name="message" rows={3} className={input} />
        </label>
      </div>

      {/* Trappola per bot: invisibile alle persone */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Sito web<input name="sito_web" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <label className="mt-5 flex items-start gap-3 text-[15px] text-white/60">
        <input type="checkbox" name="privacy" required className="mt-1 h-4 w-4 shrink-0 accent-segnale" />
        <span>
          Acconsento al trattamento dei miei dati per essere ricontattato sulla fase pilota, come descritto
          nell&apos;<Link href="/privacy" className="text-segnale underline">informativa privacy</Link>.
        </span>
      </label>

      {state.status === "error" && (
        <p role="alert" className="mt-4 font-medium text-[#FF8A80]">{state.message}</p>
      )}

      <button
        disabled={pending}
        className="mt-6 w-full rounded-xl bg-white px-6 py-3.5 text-lg font-semibold text-notte transition-transform hover:scale-[1.02] disabled:opacity-60 sm:w-auto"
      >
        {pending ? "Invio in corso..." : "Invia la candidatura"}
      </button>
    </form>
  );
}
