import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { deleteContact, updateContact } from "../actions";
import { STAGES } from "../stages";
import { formatDate, formatDateTime, formatPhone, toDateInput } from "../format";
import { readFields } from "@/lib/crm-fields";

const WHO: Record<string, string> = { customer: "Cliente", assistant: "Agente", business: "Tu", user: "Tu" };

export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");

  const { id } = await params;
  const { data: c } = await supabase
    .from("contacts")
    .select("*")
    .eq("id", id)
    .eq("business_id", business.id)
    .maybeSingle();
  if (!c) notFound();

  const { data: convs } = await supabase.from("conversations").select("id, channel").eq("contact_id", c.id);
  const { data: messages } = convs?.length
    ? await supabase
        .from("messages")
        .select("id, role, content, created_at, conversation_id")
        .in("conversation_id", convs.map((x) => x.id))
        .order("created_at", { ascending: true })
        .limit(200)
    : { data: [] };
  const channelOf = Object.fromEntries((convs ?? []).map((x) => [x.id, x.channel]));

  const input = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";

  return (
    <>
      <Nav current="/crm" />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[360px_1fr]">
        <section>
          <Link href="/crm" className="text-sm text-neutral-500">← Contatti</Link>
          <h1 className="mt-2 text-2xl font-bold">{c.name || formatPhone(c.phone) || "Senza nome"}</h1>
          <p className="text-sm text-neutral-500">
            {formatPhone(c.phone)}{c.source ? ` · da ${c.source}` : ""} · aggiunto il {formatDate(c.created_at)}
          </p>

          <form action={updateContact} className="mt-6 space-y-3 text-sm">
            <input type="hidden" name="id" value={c.id} />
            <label className="block">Nome<input name="name" defaultValue={c.name ?? ""} className={input} /></label>
            <label className="block">Email<input name="email" type="email" defaultValue={c.email ?? ""} className={input} /></label>
            <label className="block">
              Fase
              <select name="stage" defaultValue={c.stage} className={input}>
                {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
            <label className="block">
              Ricontattare il
              <input name="next_follow_up_at" type="date" defaultValue={toDateInput(c.next_follow_up_at)} className={input} />
            </label>
            {readFields(business.custom_fields).map((f) => {
              const v = (c.custom ?? {})[f.key];
              return f.type === "si_no" ? (
                <label key={f.key} className="flex items-center gap-2">
                  <input type="checkbox" name={`custom_${f.key}`} defaultChecked={v === true} /> {f.label}
                </label>
              ) : (
                <label key={f.key} className="block">
                  {f.label}
                  <input
                    name={`custom_${f.key}`}
                    type={f.type === "data" ? "date" : "text"}
                    inputMode={f.type === "numero" ? "decimal" : undefined}
                    defaultValue={v == null ? "" : String(v)}
                    className={input}
                  />
                </label>
              );
            })}
            {c.unsubscribed_at ? (
              <p className="text-neutral-500">Si è disiscritto dalle newsletter il {formatDate(c.unsubscribed_at)}.</p>
            ) : (
              <label className="flex items-start gap-2">
                <input type="checkbox" name="marketing_consent" defaultChecked={!!c.marketing_consent} className="mt-1" />
                <span>Ha dato il consenso a ricevere newsletter{c.marketing_consent_at ? ` (dal ${formatDate(c.marketing_consent_at)})` : ""}</span>
              </label>
            )}
            <label className="block">
              Note
              <textarea name="notes" rows={5} defaultValue={c.notes ?? ""} className={input} />
            </label>
            <button className="rounded-lg bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">Salva</button>
          </form>

          <form action={deleteContact} className="mt-8">
            <input type="hidden" name="id" value={c.id} />
            <button className="text-sm text-red-600 underline">Elimina contatto</button>
          </form>
        </section>

        <section>
          <h2 className="font-semibold">Conversazione</h2>
          {(messages ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-neutral-500">Nessun messaggio con questo contatto.</p>
          ) : (
            <ol className="mt-3 space-y-3 text-sm">
              {(messages ?? []).map((m) => {
                const fromCustomer = m.role === "customer";
                return (
                  <li key={m.id} className={`max-w-[80%] rounded-xl p-3 ${fromCustomer ? "bg-neutral-100 dark:bg-neutral-800" : "ml-auto border border-neutral-200 dark:border-neutral-800"}`}>
                    <div className="mb-1 text-xs text-neutral-500">
                      {WHO[m.role] ?? m.role} · {channelOf[m.conversation_id]} · {formatDateTime(m.created_at)}
                    </div>
                    <div className="whitespace-pre-wrap">{typeof m.content === "string" ? m.content : JSON.stringify(m.content)}</div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </main>
    </>
  );
}
