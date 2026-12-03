import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { addDays, formatRome, isoToRome, romeToIso, todayInRome } from "@/lib/dates";
import { cancelAppointment, createAppointment, rotateCalendarToken, saveDigest } from "./actions";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";

export default async function Agenda({ searchParams }: { searchParams: Promise<{ salvato?: string; errore?: string }> }) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { salvato, errore } = await searchParams;

  const today = todayInRome();
  const [{ data: appts }, { data: contacts }] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, title, starts_at, ends_at, location, notes, created_by, contacts(id, name, phone)")
      .eq("business_id", business.id)
      .eq("status", "confermato")
      .gte("starts_at", romeToIso(today, "00:00"))
      .lt("starts_at", romeToIso(addDays(today, 60), "00:00"))
      .order("starts_at"),
    supabase.from("contacts").select("id, name, phone").eq("business_id", business.id).order("name").limit(500),
  ]);

  // Raggruppa per giorno italiano
  const days = new Map<string, NonNullable<typeof appts>>();
  for (const a of appts ?? []) {
    const d = isoToRome(a.starts_at).date;
    days.set(d, [...(days.get(d) ?? []), a]);
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";
  const feed = `${site}/api/calendario/${business.calendar_token}.ics`;
  const webcal = feed.replace(/^https?:/, "webcal:");

  return (
    <>
      <Nav current="/agenda" />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_360px]">
        <section>
          <h1 className="text-2xl font-bold">Agenda</h1>
          <p className="mt-1 text-sm text-neutral-500">Appuntamenti dei prossimi 60 giorni, fissati da te o dagli agenti.</p>
          {salvato && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">Salvato.</p>}
          {errore && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{errore}</p>}

          {days.size === 0 ? (
            <p className="mt-8 rounded-xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-700">
              Nessun appuntamento. Quando un cliente su WhatsApp sceglie un orario, l&apos;agente lo segna qui. Perché lo faccia,
              scrivi nel <Link href="/profilo" className="underline">Profilo</Link> quando fissi gli appuntamenti.
            </p>
          ) : (
            <div className="mt-6 space-y-6">
              {[...days.entries()].map(([d, list]) => (
                <div key={d}>
                  <h2 className="text-sm font-semibold capitalize text-neutral-500">
                    {d === today ? "Oggi, " : d === addDays(today, 1) ? "Domani, " : ""}
                    {formatRome(list[0].starts_at, { weekday: "long", day: "numeric", month: "long" })}
                  </h2>
                  <ul className="mt-2 divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
                    {list.map((a) => {
                      const c = a.contacts as unknown as { id: string; name: string | null; phone: string | null } | null;
                      return (
                        <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                          <div className="flex gap-4">
                            <span className="w-24 shrink-0 font-mono text-sm tabular-nums">
                              {isoToRome(a.starts_at).time}–{isoToRome(a.ends_at).time}
                            </span>
                            <div>
                              <p className="font-medium">{a.title}</p>
                              <p className="text-sm text-neutral-500">
                                {c && <Link href={`/crm/${c.id}`} className="underline">{c.name || `+${c.phone}`}</Link>}
                                {c && a.location ? " · " : ""}
                                {a.location}
                                {a.created_by !== "titolare" && <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-200">fissato da Clarillo</span>}
                              </p>
                              {a.notes && <p className="mt-1 text-sm text-neutral-500">{a.notes}</p>}
                            </div>
                          </div>
                          <form action={cancelAppointment}>
                            <input type="hidden" name="id" value={a.id} />
                            <button className="text-sm text-red-600 underline">Annulla</button>
                          </form>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <form action={createAppointment} className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <h2 className="font-semibold">Nuovo appuntamento</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">Giorno<input type="date" name="date" required min={today} defaultValue={today} className={campo} /></label>
              <label className="block text-sm">Ora<input type="time" name="time" required step={900} defaultValue="09:00" className={campo} /></label>
            </div>
            <label className="block text-sm">Durata
              <select name="duration" defaultValue="60" className={campo}>
                {[15, 30, 45, 60, 90, 120, 180, 240].map((m) => <option key={m} value={m}>{m < 60 ? `${m} minuti` : `${m / 60} ${m === 60 ? "ora" : "ore"}`}</option>)}
              </select>
            </label>
            <label className="block text-sm">Cosa<input name="title" required placeholder="Sopralluogo finestre" className={campo} /></label>
            <label className="block text-sm">Cliente
              <select name="contact_id" defaultValue="" className={campo}>
                <option value="">Nessuno</option>
                {(contacts ?? []).map((c) => <option key={c.id} value={c.id}>{c.name || `+${c.phone}`}</option>)}
              </select>
            </label>
            <label className="block text-sm">Dove<input name="location" className={campo} /></label>
            <label className="block text-sm">Note<textarea name="notes" rows={2} className={campo} /></label>
            <button className="w-full rounded-lg bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">Aggiungi</button>
          </form>

          <div className="rounded-xl border border-neutral-200 p-4 text-sm dark:border-neutral-800">
            <h2 className="font-semibold">Vedi l&apos;agenda sul telefono</h2>
            <p className="mt-1 text-neutral-500">Gli appuntamenti compaiono nel tuo calendario e si aggiornano da soli.</p>
            <a href={webcal} className="mt-3 inline-block rounded-lg border px-3 py-1.5">Aggiungi al calendario</a>
            <p className="mt-3 text-neutral-500">
              Su Google Calendar: <i>Altri calendari → Da URL</i> e incolla questo indirizzo.
            </p>
            <input readOnly value={feed} className={`${campo} font-mono text-xs`} aria-label="Indirizzo del calendario" />
            <p className="mt-2 text-xs text-neutral-500">Chi ha questo indirizzo vede i tuoi appuntamenti: non condividerlo.</p>
            <form action={rotateCalendarToken}>
              <button className="mt-2 text-xs underline">Crea un indirizzo nuovo</button>
            </form>
          </div>

          <form action={saveDigest} className="space-y-3 rounded-xl border border-neutral-200 p-4 text-sm dark:border-neutral-800">
            <h2 className="font-semibold">Email del mattino</h2>
            <p className="text-neutral-500">Ogni mattina: appuntamenti del giorno, cose da approvare, ricontatti e contatti nuovi.</p>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="daily_digest" defaultChecked={business.daily_digest ?? true} /> Mandamela
            </label>
            <label className="block">A questo indirizzo
              <input type="email" name="notify_email" defaultValue={business.notify_email ?? ""} placeholder={user.email ?? ""} className={campo} />
            </label>
            <button className="rounded-lg border px-3 py-1.5">Salva</button>
          </form>
        </aside>
      </main>
    </>
  );
}
