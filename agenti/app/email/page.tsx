import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { formatRome } from "@/lib/dates";
import { campaignRecipients } from "@/lib/campaigns";
import { newCampaign } from "./actions";
import { STATI_EMAIL } from "./stati";
import CampiNewsletter from "./CampiNewsletter";

export default async function Email({ searchParams }: { searchParams: Promise<{ errore?: string }> }) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { errore } = await searchParams;

  const [{ data: campaigns }, iscritti] = await Promise.all([
    supabase.from("email_campaigns").select("id, subject, status, recipients, sent, created_at, sent_at")
      .eq("business_id", business.id).order("created_at", { ascending: false }).limit(100),
    campaignRecipients(business.id),
  ]);
  const configurata = !!process.env.BREVO_API_KEY && !!process.env.BREVO_SENDER_EMAIL;

  return (
    <>
      <Nav current="/email" />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_380px]">
        <section>
          <h1 className="text-2xl font-bold">Newsletter</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {iscritti.length} contatti hanno dato il consenso a riceverle. Il consenso si segna nella scheda del contatto
            o arriva dal modulo delle tue landing page; ogni email ha il link per disiscriversi.
          </p>
          {!configurata && (
            <p className="mt-4 rounded-xl border border-amber-300 p-3 text-sm">L&apos;invio delle email non è ancora configurato: puoi preparare le bozze, partiranno quando sarà attivo.</p>
          )}
          {errore && <p role="alert" className="mt-4 text-sm text-red-600">{errore}</p>}
          {!campaigns?.length ? (
            <p className="mt-8 rounded-xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-700">
              Nessuna newsletter ancora. Scrivine una qui accanto o chiedi al Manager: «prepara una newsletter per l&apos;offerta di primavera».
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {campaigns.map((c) => {
                const st = STATI_EMAIL[c.status];
                return (
                  <li key={c.id}>
                    <Link href={`/email/${c.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                      <div>
                        <p className="font-medium">{c.subject}</p>
                        <p className="text-sm text-neutral-500">
                          {c.status === "inviata" && c.sent_at
                            ? `Inviata il ${formatRome(c.sent_at, { day: "numeric", month: "short" })} a ${c.sent} contatti`
                            : `Creata il ${formatRome(c.created_at, { day: "numeric", month: "short" })}`}
                        </p>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${st.cls}`}>{st.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <aside>
          <form action={newCampaign} className="space-y-3 rounded-xl border border-neutral-200 p-4 text-sm dark:border-neutral-800">
            <h2 className="font-semibold">Nuova newsletter</h2>
            <CampiNewsletter />
            <button className="w-full rounded-lg bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">Salva la bozza</button>
          </form>
        </aside>
      </main>
    </>
  );
}
