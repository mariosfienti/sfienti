import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { AGENTS } from "@/lib/agent/catalog";
import Chat from "@/components/Chat";
import { decideAction } from "./actions";

export default async function Dashboard() {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");

  const [{ data: actions }, { count: contacts }] = await Promise.all([
    supabase.from("pending_actions").select("*").eq("business_id", business.id)
      .in("status", ["pending", "failed"]).order("created_at", { ascending: false }).limit(20),
    supabase.from("contacts").select("id", { count: "exact", head: true }).eq("business_id", business.id),
  ]);

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1fr_380px]">
      <section>
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold">{business.name}</h1>
          <div className="text-sm text-neutral-500">
            {Number(business.credits).toFixed(1)} crediti · {contacts ?? 0} contatti · piano {business.plan}
          </div>
        </header>

        {business.plan === "none" && (
          <form action="/api/billing/checkout" method="post" className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 p-4">
            <span className="text-sm">Attiva un piano per far lavorare il team.</span>
            <button name="plan" value="monthly" className="rounded-lg border px-3 py-1 text-sm">99 €/mese</button>
            <button name="plan" value="yearly" className="rounded-lg border px-3 py-1 text-sm">799 €/anno</button>
          </form>
        )}

        <h2 className="mt-8 font-semibold">Da approvare</h2>
        <ul className="mt-3 space-y-3">
          {(actions ?? []).length === 0 && <li className="text-sm text-neutral-500">Niente in attesa.</li>}
          {(actions ?? []).map((a) => (
            <li key={a.id} className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <div className="text-xs uppercase text-neutral-500">{a.agent} · {a.type}</div>
              <div className="mt-1 font-medium">{a.title}</div>
              {a.payload?.text && <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-600 dark:text-neutral-400">{a.payload.text}</p>}
              {a.status === "failed" ? (
                <p className="mt-2 text-sm text-red-600">Non riuscita: {a.result?.error}</p>
              ) : (
                <form action={decideAction} className="mt-3 flex gap-2">
                  <input type="hidden" name="id" value={a.id} />
                  <button name="decision" value="approve" className="rounded-lg bg-neutral-900 px-3 py-1 text-sm text-white dark:bg-white dark:text-neutral-900">Sì, fallo</button>
                  <button name="decision" value="reject" className="rounded-lg border px-3 py-1 text-sm">No</button>
                </form>
              )}
            </li>
          ))}
        </ul>

        <h2 className="mt-10 font-semibold">Il team</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {AGENTS.map((a) => (
            <li key={a.id} className="rounded-lg border border-neutral-200 p-3 text-sm dark:border-neutral-800">
              <span className="font-medium">{a.name}</span>
              <span className={`ml-2 text-xs ${a.ready ? "text-green-600" : "text-neutral-400"}`}>{a.ready ? "attivo" : "in arrivo"}</span>
              <p className="mt-1 text-neutral-500">{a.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <aside className="lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)]">
        <Chat />
      </aside>
    </main>
  );
}
