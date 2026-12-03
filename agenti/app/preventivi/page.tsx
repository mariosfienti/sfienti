import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { euro, totals, type QuoteItem } from "@/lib/quotes";
import { formatRome } from "@/lib/dates";
import { newQuote } from "./actions";
import { STATI } from "./stati";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";

export default async function Preventivi() {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");

  const [{ data: quotes }, { data: contacts }] = await Promise.all([
    supabase.from("quotes").select("id, number, title, items, vat_rate, status, created_at, contacts(name, phone)")
      .eq("business_id", business.id).order("created_at", { ascending: false }).limit(200),
    supabase.from("contacts").select("id, name, phone").eq("business_id", business.id).order("name").limit(500),
  ]);

  return (
    <>
      <Nav current="/preventivi" />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_320px]">
        <section>
          <h1 className="text-2xl font-bold">Preventivi</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Li prepari tu o il Manager in chat («fai un preventivo a Lucia per 4 finestre»). Il cliente li apre da un link e li accetta con un tocco.
          </p>
          {!quotes?.length ? (
            <p className="mt-8 rounded-xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-700">Nessun preventivo ancora.</p>
          ) : (
            <ul className="mt-6 divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {quotes.map((q) => {
                const c = q.contacts as unknown as { name: string | null; phone: string | null } | null;
                const st = STATI[q.status];
                return (
                  <li key={q.id}>
                    <Link href={`/preventivi/${q.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                      <div>
                        <p className="font-medium">n. {q.number} · {q.title}</p>
                        <p className="text-sm text-neutral-500">{c ? c.name || `+${c.phone}` : "Nessun cliente"} · {formatRome(q.created_at, { day: "numeric", month: "short" })}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm tabular-nums">{euro(totals(q.items as QuoteItem[], Number(q.vat_rate)).totale)}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs ${st.cls}`}>{st.label}</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <aside>
          <form action={newQuote} className="space-y-3 rounded-xl border border-neutral-200 p-4 text-sm dark:border-neutral-800">
            <h2 className="font-semibold">Nuovo preventivo</h2>
            <label className="block">Per cosa<input name="title" required placeholder="Sostituzione 4 finestre PVC" className={campo} /></label>
            <label className="block">Cliente
              <select name="contact_id" defaultValue="" className={campo}>
                <option value="">Nessuno</option>
                {(contacts ?? []).map((c) => <option key={c.id} value={c.id}>{c.name || `+${c.phone}`}</option>)}
              </select>
            </label>
            <button className="w-full rounded-lg bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">Crea e aggiungi le voci</button>
          </form>
        </aside>
      </main>
    </>
  );
}
