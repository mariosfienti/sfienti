import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import StageSelect from "@/components/StageSelect";
import { createContact, setStage } from "./actions";
import { STAGES, isStage } from "./stages";
import { formatDate, formatPhone } from "./format";
import { endOfTodayIso } from "@/lib/dates";

type Search = { fase?: string; q?: string; filtro?: string; errore?: string };

export default async function Crm({ searchParams }: { searchParams: Promise<Search> }) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");

  const { fase, q, filtro, errore } = await searchParams;
  const now = endOfTodayIso(); // le scadenze di oggi contano già come "da ricontattare"

  let query = supabase
    .from("contacts")
    .select("id, name, phone, email, stage, source, notes, next_follow_up_at, created_at")
    .eq("business_id", business.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (isStage(fase)) query = query.eq("stage", fase);
  if (filtro === "ricontattare") query = query.lte("next_follow_up_at", now).not("stage", "in", "(vinto,perso)");
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    query = query.or(`name.ilike.%${safe}%,phone.ilike.%${safe}%,email.ilike.%${safe}%,notes.ilike.%${safe}%`);
  }

  const [{ data: contacts }, { data: all }] = await Promise.all([
    query,
    supabase.from("contacts").select("stage, next_follow_up_at").eq("business_id", business.id),
  ]);

  const counts = Object.fromEntries(STAGES.map((s) => [s.id, 0])) as Record<string, number>;
  let dueCount = 0;
  for (const c of all ?? []) {
    counts[c.stage] = (counts[c.stage] ?? 0) + 1;
    if (c.next_follow_up_at && c.next_follow_up_at <= now && c.stage !== "vinto" && c.stage !== "perso") dueCount++;
  }

  const tab = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${active ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900" : "border-neutral-300 dark:border-neutral-700"}`;

  return (
    <>
      <Nav current="/crm" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold">Contatti</h1>
          <div className="flex gap-4 text-sm text-neutral-500">
            <Link href="/crm/importa" className="underline">Importa da Excel</Link>
            <Link href="/crm/campi" className="underline">Personalizza la scheda</Link>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/crm" className={tab(!fase && !filtro)}>Tutti · {all?.length ?? 0}</Link>
          <Link href="/crm?filtro=ricontattare" className={tab(filtro === "ricontattare")}>Da ricontattare · {dueCount}</Link>
          {STAGES.map((s) => (
            <Link key={s.id} href={`/crm?fase=${s.id}`} className={tab(fase === s.id)}>
              {s.label} · {counts[s.id]}
            </Link>
          ))}
        </div>

        <form className="mt-4 flex gap-2">
          {fase && <input type="hidden" name="fase" value={fase} />}
          <input
            name="q" defaultValue={q} placeholder="Cerca per nome, telefono, email o note"
            className="w-full max-w-md rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
          />
          <button className="rounded-lg border px-3 text-sm">Cerca</button>
        </form>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-neutral-500">
              <tr className="border-b border-neutral-200 dark:border-neutral-800">
                <th className="py-2 pr-3 font-normal">Nome</th>
                <th className="py-2 pr-3 font-normal">Telefono</th>
                <th className="py-2 pr-3 font-normal">Fase</th>
                <th className="py-2 pr-3 font-normal">Ricontattare il</th>
                <th className="py-2 font-normal">Note</th>
              </tr>
            </thead>
            <tbody>
              {(contacts ?? []).length === 0 && (
                <tr><td colSpan={5} className="py-6 text-neutral-500">Nessun contatto qui.</td></tr>
              )}
              {(contacts ?? []).map((c) => {
                const overdue = c.next_follow_up_at && c.next_follow_up_at <= now && c.stage !== "vinto" && c.stage !== "perso";
                return (
                  <tr key={c.id} className="border-b border-neutral-100 align-top dark:border-neutral-900">
                    <td className="py-2 pr-3">
                      <Link href={`/crm/${c.id}`} className="font-medium underline-offset-4 hover:underline">
                        {c.name || formatPhone(c.phone) || c.email || "Senza nome"}
                      </Link>
                      {c.source && <div className="text-xs text-neutral-500">{c.source}</div>}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">{formatPhone(c.phone)}</td>
                    <td className="py-2 pr-3"><StageSelect id={c.id} stage={c.stage} action={setStage} /></td>
                    <td className={`py-2 pr-3 whitespace-nowrap ${overdue ? "font-medium text-red-600" : ""}`}>
                      {formatDate(c.next_follow_up_at)}
                    </td>
                    <td className="py-2 text-neutral-600 dark:text-neutral-400">
                      <span className="line-clamp-2">{c.notes}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <details className="mt-8 max-w-md rounded-xl border border-neutral-200 p-4 dark:border-neutral-800" open={!!errore}>
          <summary className="cursor-pointer font-semibold">Aggiungi un contatto</summary>
          {errore && <p className="mt-3 text-sm text-red-600">{errore}</p>}
          <form action={createContact} className="mt-4 space-y-3">
            {[
              ["name", "Nome", "text"],
              ["phone", "Telefono", "tel"],
              ["email", "Email", "email"],
            ].map(([name, label, type]) => (
              <label key={name} className="block text-sm">
                {label}
                <input name={name} type={type} className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700" />
              </label>
            ))}
            <label className="block text-sm">
              Note
              <textarea name="notes" rows={2} className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700" />
            </label>
            <button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white dark:bg-white dark:text-neutral-900">Aggiungi</button>
          </form>
        </details>
      </main>
    </>
  );
}
