import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { formatRome } from "@/lib/dates";
import { campaignHtml, campaignRecipients } from "@/lib/campaigns";
import { deleteCampaign, saveCampaign, sendCampaignNow } from "../actions";
import { STATI_EMAIL } from "../stati";
import CampiNewsletter from "../CampiNewsletter";

type Q = { errore?: string; salvato?: string; inviata?: string };

export default async function Newsletter({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Q> }) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { id } = await params;
  const q = await searchParams;

  const { data: c } = await supabase.from("email_campaigns").select("*").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!c) notFound();
  const bozza = c.status === "bozza";
  const destinatari = bozza ? (await campaignRecipients(business.id, c.stages ?? [])).length : c.recipients;
  // Anteprima con un nome d'esempio: il testo è già ripulito da markdownToHtml.
  const anteprima = campaignHtml({ body: c.body, businessName: business.name, unsubscribe: "#", name: "Lucia" });
  const st = STATI_EMAIL[c.status];

  return (
    <>
      <Nav current="/email" />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_1fr]">
        <section>
          <Link href="/email" className="text-sm text-neutral-500">← Newsletter</Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{c.subject}</h1>
            <span className={`rounded-full px-2 py-0.5 text-xs ${st.cls}`}>{st.label}</span>
          </div>
          {q.errore && <p role="alert" className="mt-3 text-sm text-red-600">{q.errore}</p>}
          {q.salvato && <p role="status" className="mt-3 text-sm text-green-700">Bozza salvata.</p>}
          {q.inviata && <p role="status" className="mt-3 text-sm text-green-700">Newsletter inviata.</p>}

          {bozza ? (
            <>
              <form action={saveCampaign} className="mt-6 space-y-3 text-sm">
                <input type="hidden" name="id" value={c.id} />
                <CampiNewsletter subject={c.subject} body={c.body} stages={c.stages ?? []} />
                <button className="rounded-lg border border-neutral-300 px-4 py-2 dark:border-neutral-700">Salva modifiche</button>
              </form>
              <form action={sendCampaignNow} className="mt-8 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
                <input type="hidden" name="id" value={c.id} />
                <p className="text-sm">
                  Partirà a <b>{destinatari}</b> {destinatari === 1 ? "contatto" : "contatti"} con il consenso
                  {c.stages?.length ? ` (fasi: ${c.stages.join(", ")})` : ""}. Salva prima le modifiche.
                </p>
                <button disabled={!destinatari} className="mt-3 rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900">
                  Invia ora
                </button>
              </form>
              <form action={deleteCampaign} className="mt-6">
                <input type="hidden" name="id" value={c.id} />
                <button className="text-sm text-red-600 underline">Elimina bozza</button>
              </form>
            </>
          ) : (
            <p className="mt-4 text-sm text-neutral-500">
              {c.status === "inviata"
                ? `Inviata${c.sent_at ? ` il ${formatRome(c.sent_at)}` : ""}: ${c.sent} consegnate al servizio di posta${c.failed ? `, ${c.failed} non riuscite` : ""}.`
                : "Invio in corso."}
            </p>
          )}
        </section>
        <section>
          <h2 className="text-sm font-semibold text-neutral-500">Anteprima (come la vede Lucia)</h2>
          <div className="mt-3 rounded-xl border border-neutral-200 bg-white p-6 text-neutral-900 dark:border-neutral-800 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_p]:my-3 [&_ul]:list-disc"
            dangerouslySetInnerHTML={{ __html: anteprima }} />
        </section>
      </main>
    </>
  );
}
