import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { acceptRate, buildReport, reportRows } from "@/lib/stats";
import { STAGES } from "@/app/crm/stages";
import { euro } from "@/lib/quotes";
import { setWeeklyReport } from "./actions";

const PERIODI = [7, 30, 90] as const;

export default async function Numeri({ searchParams }: { searchParams: Promise<{ giorni?: string }> }) {
  const { user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const sp = await searchParams;
  const giorni = PERIODI.find((p) => String(p) === sp.giorni) ?? 30;

  const r = await buildReport(business.id, giorni);
  const righe = reportRows(r);
  const tot = Object.values(r.snapshot.pipeline).reduce((a, b) => a + b, 0);
  const tasso = acceptRate(r.current);
  const fonti = Object.entries(r.snapshot.sorgenti).sort((a, b) => b[1] - a[1]);

  return (
    <>
      <Nav current="/numeri" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Numeri</h1>
            <p className="mt-1 text-sm text-neutral-500">Ultimi {giorni} giorni, confrontati con i {giorni} precedenti.</p>
          </div>
          <nav className="flex gap-1 rounded-lg border border-neutral-200 p-1 text-sm dark:border-neutral-800" aria-label="Periodo">
            {PERIODI.map((p) => (
              <Link key={p} href={`/numeri?giorni=${p}`} aria-current={p === giorni ? "page" : undefined}
                className={`rounded-md px-3 py-1 ${p === giorni ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : "text-neutral-500"}`}>
                {p} giorni
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
          {righe.map((x) => (
            <div key={x.label} className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <p className="text-sm text-neutral-500">{x.label}</p>
              <p className="mt-1 text-3xl font-bold tabular-nums">{x.now}</p>
              <p className="mt-1 text-xs text-neutral-500">
                {x.delta === null ? `prima: ${x.before}` : (
                  <span className={x.delta > 0 ? "text-green-700 dark:text-green-400" : x.delta < 0 ? "text-orange-700 dark:text-orange-400" : ""}>
                    {x.delta > 0 ? "+" : ""}{x.delta}% (prima: {x.before})
                  </span>
                )}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section>
            <h2 className="font-semibold">Cosa farei adesso</h2>
            {r.consigli.length ? (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px]">{r.consigli.map((c) => <li key={c}>{c}</li>)}</ol>
            ) : (
              <p className="mt-3 text-sm text-neutral-500">Niente di urgente: tutto è in ordine.</p>
            )}
            <p className="mt-6 text-sm text-neutral-500">
              {r.current.valoreAccettato ? <>Preventivi accettati nel periodo: <b className="text-current">{euro(r.current.valoreAccettato)}</b>. </> : null}
              {tasso !== null ? <>Su 100 preventivi fatti, ne accettano {tasso}. </> : null}
              {r.current.daPagine ? <>{r.current.daPagine} contatti sono arrivati dalle landing page.</> : null}
            </p>
          </section>

          <section>
            <h2 className="font-semibold">Contatti per fase ({tot})</h2>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800" aria-hidden="true">
              {STAGES.map((s, i) => {
                const n = r.snapshot.pipeline[s.id] ?? 0;
                return n ? <div key={s.id} style={{ width: `${(n / tot) * 100}%`, opacity: 1 - i * 0.15 }} className="bg-neutral-900 dark:bg-white" /> : null;
              })}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
              {STAGES.map((s) => (
                <li key={s.id}><Link href={`/crm?fase=${s.id}`} className="hover:underline">{s.label}</Link>: <b>{r.snapshot.pipeline[s.id] ?? 0}</b></li>
              ))}
            </ul>
            {fonti.length > 0 && (
              <>
                <h2 className="mt-8 font-semibold">Da dove arrivano i contatti nuovi</h2>
                <ul className="mt-2 space-y-1 text-sm">
                  {fonti.map(([k, n]) => <li key={k}>{k}: <b>{n}</b></li>)}
                </ul>
              </>
            )}
          </section>
        </div>

        <form action={setWeeklyReport} className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <div>
            <p className="font-medium">Report del lunedì via email</p>
            <p className="text-sm text-neutral-500">{business.weekly_report ? "Attivo: ogni lunedì mattina ricevi i numeri della settimana e tre consigli." : "Spento."}</p>
          </div>
          <input type="hidden" name="value" value={business.weekly_report ? "off" : "on"} />
          <button className="rounded-lg border border-neutral-300 px-4 py-2 text-sm dark:border-neutral-700">{business.weekly_report ? "Spegni" : "Accendi"}</button>
        </form>
      </main>
    </>
  );
}
