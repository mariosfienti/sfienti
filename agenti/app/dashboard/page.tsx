import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { AGENTS } from "@/lib/agent/catalog";
import Chat from "@/components/Chat";
import Nav from "@/components/Nav";
import ConnectWhatsapp from "@/components/ConnectWhatsapp";
import { decideAction, disconnectWhatsappAction, setAutoReply } from "./actions";

export default async function Dashboard() {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");

  const [{ data: actions }, { count: contacts }, { data: wa }, { data: integrazioni }] = await Promise.all([
    supabase.from("pending_actions").select("*").eq("business_id", business.id)
      .in("status", ["pending", "failed"]).order("created_at", { ascending: false }).limit(20),
    supabase.from("contacts").select("id", { count: "exact", head: true }).eq("business_id", business.id),
    supabase.from("integrations").select("status, meta").eq("business_id", business.id).eq("provider", "whatsapp").maybeSingle(),
    supabase.from("integrations").select("provider, status").eq("business_id", business.id).eq("status", "connected"),
  ]);
  // Agenti che dipendono da un account esterno: "attivo" solo se l'account è collegato.
  const collegati = new Set<string>((integrazioni ?? []).map((i) => i.provider));
  if (process.env.META_AD_LIBRARY_TOKEN) collegati.add("ad_library");

  return (
    <>
    <Nav current="/dashboard" />
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_380px]">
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

        <div className="mt-6 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <div className="font-medium">WhatsApp</div>
          {wa ? (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-neutral-500">
                Collegato: <span className="text-current">{wa.meta?.verified_name}</span> · {wa.meta?.display_phone_number}
                {wa.meta?.coexistence ? " · anche sull'app del telefono" : ""}
              </p>
              <form action={disconnectWhatsappAction}>
                <button className="text-sm text-red-600 underline">Scollega</button>
              </form>
            </div>
          ) : (
            <div className="mt-2">
              <p className="mb-3 text-sm text-neutral-500">
                Collega il numero WhatsApp della tua attività: i clienti continuano a scriverti lì e l&apos;agente risponde da quel numero.
              </p>
              <ConnectWhatsapp />
            </div>
          )}
        </div>

        <form action={setAutoReply} className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <div>
            <div className="font-medium">Risposta automatica su WhatsApp</div>
            <p className="text-sm text-neutral-500">
              {business.auto_reply
                ? "Attiva: l'agente risponde subito ai clienti."
                : "Spenta: ogni risposta dell'agente aspetta il tuo ok qui sotto."}
            </p>
          </div>
          <input type="hidden" name="value" value={business.auto_reply ? "off" : "on"} />
          <button
            role="switch"
            aria-checked={!!business.auto_reply}
            aria-label="Risposta automatica su WhatsApp"
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${business.auto_reply ? "bg-green-600" : "bg-neutral-300 dark:bg-neutral-700"}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${business.auto_reply ? "left-6" : "left-1"}`} />
          </button>
        </form>

        <h2 className="mt-8 font-semibold">Da approvare</h2>
        <ul className="mt-3 space-y-3">
          {(actions ?? []).length === 0 && <li className="text-sm text-neutral-500">Niente in attesa.</li>}
          {(actions ?? []).map((a) => (
            <li key={a.id} className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
              <div className="text-xs uppercase text-neutral-500">{a.agent} · {a.type}</div>
              <div className="mt-1 font-medium">{a.title}</div>
              {a.type === "send_email" && a.payload?.subject && <p className="mt-1 text-sm">Oggetto: {a.payload.subject}{a.payload.to ? ` · a ${a.payload.to}` : ""}</p>}
              {a.payload?.text && <p className="mt-2 line-clamp-6 whitespace-pre-wrap text-sm text-neutral-600 dark:text-neutral-400">{a.payload.text}</p>}
              {a.payload?.campaign_id && <a href={`/email/${a.payload.campaign_id}`} className="mt-1 inline-block text-sm underline">Apri l&apos;anteprima e modifica</a>}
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
              {(() => {
                const daCollegare = a.ready && a.integration && !collegati.has(a.integration);
                return (
                  <span className={`ml-2 text-xs ${!a.ready ? "text-neutral-400" : daCollegare ? "text-amber-600" : "text-green-600"}`}>
                    {!a.ready ? "in arrivo" : daCollegare ? <a href="/collegamenti" className="underline">da collegare</a> : "attivo"}
                  </span>
                );
              })()}
              <p className="mt-1 text-neutral-500">{a.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <aside className="lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)]">
        <Chat />
      </aside>
    </main>
    </>
  );
}
