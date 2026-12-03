"use client";

import { useActionState } from "react";
import { submitPageLead, type PageLeadState } from "./actions";

const campo = "mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-[16px] text-neutral-900 focus:border-neutral-900 focus:outline-none";

export default function ModuloContatto({ slug, cta, business }: { slug: string; cta: string; business: string }) {
  const [state, action, pending] = useActionState<PageLeadState, FormData>(submitPageLead, { status: "idle" });
  if (state.status === "ok") {
    return <p role="status" className="rounded-2xl bg-green-50 p-6 text-lg font-medium text-green-800">Grazie! {business} ti ricontatta al più presto.</p>;
  }
  return (
    <form action={action} className="space-y-3 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
      <input type="hidden" name="slug" value={slug} />
      <label className="block text-sm font-medium">Nome e cognome<input name="name" required autoComplete="name" className={campo} /></label>
      <label className="block text-sm font-medium">Telefono (anche WhatsApp)<input name="phone" type="tel" required autoComplete="tel" className={campo} /></label>
      <label className="block text-sm font-medium">Email <span className="font-normal text-neutral-500">(facoltativa)</span><input name="email" type="email" autoComplete="email" className={campo} /></label>
      <label className="block text-sm font-medium">Cosa ti serve? <span className="font-normal text-neutral-500">(facoltativo)</span><textarea name="message" rows={3} className={campo} /></label>
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><input name="sito_web" tabIndex={-1} autoComplete="off" /></div>
      <label className="flex items-start gap-2 text-xs text-neutral-500">
        <input type="checkbox" name="privacy" required className="mt-0.5" />
        <span>Acconsento a essere ricontattato da {business} per questa richiesta.</span>
      </label>
      <label className="flex items-start gap-2 text-xs text-neutral-500">
        <input type="checkbox" name="newsletter" className="mt-0.5" />
        <span>Voglio ricevere via email offerte e novità da {business}. Facoltativo, puoi disiscriverti quando vuoi.</span>
      </label>
      {state.status === "error" && <p role="alert" className="text-sm font-medium text-red-600">{state.message}</p>}
      <button disabled={pending} className="w-full rounded-xl bg-neutral-900 px-5 py-3 font-semibold text-white disabled:opacity-60">
        {pending ? "Invio..." : cta}
      </button>
    </form>
  );
}
