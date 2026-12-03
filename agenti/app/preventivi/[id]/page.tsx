import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { euro, quoteUrl, totals, type QuoteItem } from "@/lib/quotes";
import { deleteQuote, saveQuote, sendQuote, setQuoteStatus } from "../actions";
import { STATI } from "../stati";

const campo = "w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";

export default async function Preventivo({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ salvato?: string; errore?: string; inviato?: string }>;
}) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { id } = await params;
  const { salvato, errore, inviato } = await searchParams;

  const [{ data: q }, { data: contacts }] = await Promise.all([
    supabase.from("quotes").select("*").eq("id", id).eq("business_id", business.id).maybeSingle(),
    supabase.from("contacts").select("id, name, phone").eq("business_id", business.id).order("name").limit(500),
  ]);
  if (!q) notFound();

  const items = q.items as QuoteItem[];
  const rows = [...items, ...Array.from({ length: 3 }, () => ({ descrizione: "", quantita: 1, prezzo: 0 }))];
  const t = totals(items, Number(q.vat_rate));
  const st = STATI[q.status];
  const link = quoteUrl(q.public_token);

  return (
    <>
      <Nav current="/preventivi" />
      <main className="mx-auto max-w-4xl px-4 py-6">
        <Link href="/preventivi" className="text-sm text-neutral-500">← Preventivi</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">Preventivo n. {q.number}</h1>
          <span className={`rounded-full px-2 py-0.5 text-xs ${st.cls}`}>{st.label}</span>
        </div>
        {salvato && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">Salvato.</p>}
        {inviato && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">Inviato su WhatsApp.</p>}
        {errore && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{errore}</p>}

        <form action={saveQuote} className="mt-6 space-y-4 text-sm">
          <input type="hidden" name="id" value={q.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">Per cosa<input name="title" defaultValue={q.title} className={`mt-1 ${campo}`} /></label>
            <label className="block">Cliente
              <select name="contact_id" defaultValue={q.contact_id ?? ""} className={`mt-1 ${campo}`}>
                <option value="">Nessuno</option>
                {(contacts ?? []).map((c) => <option key={c.id} value={c.id}>{c.name || `+${c.phone}`}</option>)}
              </select>
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="text-left text-neutral-500">
                <tr><th className="pb-2 font-normal">Descrizione</th><th className="w-24 pb-2 font-normal">Quantità</th><th className="w-36 pb-2 font-normal">Prezzo unitario (IVA incl.)</th></tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="py-1 pr-2"><input name={`descrizione_${i}`} defaultValue={r.descrizione} placeholder={i >= items.length ? "Nuova voce" : ""} className={campo} /></td>
                    <td className="py-1 pr-2"><input name={`quantita_${i}`} inputMode="decimal" defaultValue={r.quantita} className={campo} /></td>
                    <td className="py-1"><input name={`prezzo_${i}`} inputMode="decimal" defaultValue={r.prezzo ? String(r.prezzo).replace(".", ",") : ""} placeholder="0,00" className={campo} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-xs text-neutral-500">Per togliere una voce, svuota la descrizione. Per aggiungerne altre, salva: compaiono tre righe nuove.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">IVA
              <select name="vat_rate" defaultValue={String(Number(q.vat_rate))} className={`mt-1 ${campo}`}>
                {[22, 10, 5, 4].map((v) => <option key={v} value={v}>{v}%</option>)}
              </select>
            </label>
            <label className="block">Valido fino al<input type="date" name="valid_until" defaultValue={q.valid_until ?? ""} className={`mt-1 ${campo}`} /></label>
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900">
              <p className="text-neutral-500">Totale IVA inclusa</p>
              <p className="text-xl font-bold tabular-nums">{euro(t.totale)}</p>
              <p className="text-xs text-neutral-500">imponibile {euro(t.imponibile)} · IVA {euro(t.iva)}</p>
            </div>
          </div>
          <label className="block">Note e condizioni<textarea name="notes" rows={3} defaultValue={q.notes ?? ""} placeholder="Tempi di consegna, cosa è escluso, modalità di pagamento" className={`mt-1 ${campo}`} /></label>
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">Salva</button>
        </form>

        <section className="mt-8 space-y-3 rounded-xl border border-neutral-200 p-4 text-sm dark:border-neutral-800">
          <h2 className="font-semibold">Mandalo al cliente</h2>
          <p className="text-neutral-500">Il cliente apre questa pagina, vede il preventivo e può accettarlo.</p>
          <input readOnly value={link} aria-label="Link del preventivo" className={`${campo} font-mono text-xs`} />
          <div className="flex flex-wrap gap-2">
            <a href={link} target="_blank" className="rounded-lg border px-3 py-1.5">Apri l&apos;anteprima</a>
            <form action={sendQuote}><input type="hidden" name="id" value={q.id} /><button className="rounded-lg bg-green-700 px-3 py-1.5 text-white">Manda su WhatsApp</button></form>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
          <form action={setQuoteStatus} className="flex items-center gap-2">
            <input type="hidden" name="id" value={q.id} />
            <span className="text-neutral-500">Segna come</span>
            {(["accettato", "rifiutato", "bozza"] as const).filter((s) => s !== q.status).map((s) => (
              <button key={s} name="status" value={s} className="rounded-lg border px-2 py-1">{STATI[s].label}</button>
            ))}
          </form>
          <form action={deleteQuote}><input type="hidden" name="id" value={q.id} /><button className="text-red-600 underline">Elimina</button></form>
        </div>
      </main>
    </>
  );
}
