import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { euro, totals, type QuoteItem } from "@/lib/quotes";
import { formatRome } from "@/lib/dates";
import { acceptQuote } from "./actions";
import Stampa from "./Stampa";

export const metadata: Metadata = { title: "Preventivo", robots: { index: false, follow: false } };

export default async function PreventivoPubblico({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{32}$/.test(token)) notFound();
  const db = createAdminClient();
  const { data: q } = await db
    .from("quotes")
    .select("number, title, items, notes, valid_until, vat_rate, status, created_at, accepted_at, contacts(name), businesses(name, area, profile)")
    .eq("public_token", token)
    .maybeSingle();
  if (!q) notFound();

  const b = q.businesses as unknown as { name: string; area: string | null; profile: Record<string, string> };
  const c = q.contacts as unknown as { name: string | null } | null;
  const items = q.items as QuoteItem[];
  const t = totals(items, Number(q.vat_rate));
  const scaduto = q.valid_until && q.valid_until < new Date().toISOString().slice(0, 10);

  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-10 text-neutral-900 [color-scheme:light] print:bg-white print:py-0">
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200 sm:p-10 print:shadow-none print:ring-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
            <p className="text-xl font-bold">{b.name}</p>
            {b.area && <p className="text-sm text-neutral-500">{b.area}</p>}
          </div>
          <div className="text-right text-sm text-neutral-500">
            <p className="font-semibold text-neutral-900">Preventivo n. {q.number}</p>
            <p>del {formatRome(q.created_at, { day: "numeric", month: "long", year: "numeric" })}</p>
            {q.valid_until && <p>valido fino al {formatRome(`${q.valid_until}T12:00:00Z`, { day: "numeric", month: "long", year: "numeric" })}</p>}
          </div>
        </header>

        {c?.name && <p className="mt-6 text-sm text-neutral-500">Per <span className="font-medium text-neutral-900">{c.name}</span></p>}
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{q.title}</h1>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200 text-left text-neutral-500">
              <tr><th className="py-2 font-normal">Descrizione</th><th className="py-2 text-right font-normal">Q.tà</th><th className="py-2 text-right font-normal">Prezzo</th><th className="py-2 text-right font-normal">Totale</th></tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {items.map((i, k) => (
                <tr key={k}>
                  <td className="py-3 pr-4">{i.descrizione}</td>
                  <td className="py-3 text-right tabular-nums">{i.quantita.toLocaleString("it-IT")}</td>
                  <td className="py-3 text-right tabular-nums">{euro(i.prezzo)}</td>
                  <td className="py-3 text-right tabular-nums">{euro(i.prezzo * i.quantita)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="ml-auto mt-6 w-full max-w-xs space-y-1 text-sm">
          <div className="flex justify-between text-neutral-500"><dt>Imponibile</dt><dd className="tabular-nums">{euro(t.imponibile)}</dd></div>
          <div className="flex justify-between text-neutral-500"><dt>IVA {Number(q.vat_rate)}%</dt><dd className="tabular-nums">{euro(t.iva)}</dd></div>
          <div className="flex justify-between border-t border-neutral-200 pt-2 text-lg font-bold"><dt>Totale</dt><dd className="tabular-nums">{euro(t.totale)}</dd></div>
        </dl>

        {q.notes && <p className="mt-8 whitespace-pre-wrap rounded-xl bg-neutral-50 p-4 text-sm text-neutral-700">{q.notes}</p>}

        <div className="mt-8 border-t border-neutral-200 pt-6 print:hidden">
          {q.status === "accettato" ? (
            <p className="rounded-xl bg-green-50 p-4 font-medium text-green-800">
              Preventivo accettato{q.accepted_at ? ` il ${formatRome(q.accepted_at, { day: "numeric", month: "long" })}` : ""}. {b.name} ti contatterà per i prossimi passi.
            </p>
          ) : q.status === "rifiutato" || scaduto ? (
            <p className="text-sm text-neutral-500">Questo preventivo non è più valido. Scrivi a {b.name} per averne uno aggiornato.</p>
          ) : (
            <form action={acceptQuote} className="flex flex-wrap items-center gap-4">
              <input type="hidden" name="token" value={token} />
              <button className="rounded-xl bg-neutral-900 px-6 py-3 font-semibold text-white">Accetto il preventivo</button>
              <p className="text-sm text-neutral-500">{b.name} riceve subito la conferma.</p>
            </form>
          )}
          <Stampa />
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-neutral-400 print:hidden">Preventivo inviato con Clarillo</p>
    </main>
  );
}
