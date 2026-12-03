import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { metaConfigured } from "@/lib/channels/meta-accounts";
import { googleConfigured } from "@/lib/channels/google";
import { addEmailDomain, pickGoogleLocation, pickMetaPage, unlinkEmailDomain, unlinkGoogle, unlinkMeta, verifyEmailDomain } from "./actions";
import CopyButton from "@/components/CopyButton";
import type { EmailDomainInfo } from "@/lib/email-domain";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";
const scheda = "rounded-xl border border-neutral-200 p-5 dark:border-neutral-800";
const bottone = "inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white dark:bg-white dark:text-neutral-900";

type MetaInfo = {
  pages?: { id: string; name: string; ig_username?: string }[];
  ad_accounts?: { id: string; name: string; currency?: string }[];
  page_name?: string; ig_username?: string | null; ad_account_name?: string | null;
};
type GoogleInfo = { locations?: { name: string; title: string; address?: string }[]; title?: string; address?: string };

export default async function Collegamenti({ searchParams }: { searchParams: Promise<{ errore?: string; collegato?: string; verifica?: string }> }) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const q = await searchParams;

  const { data: rows } = await supabase.from("integrations").select("provider, status, meta").eq("business_id", business.id);
  const meta = rows?.find((r) => r.provider === "meta");
  const google = rows?.find((r) => r.provider === "google");
  const wa = rows?.find((r) => r.provider === "whatsapp");
  const dom = rows?.find((r) => r.provider === "email_domain");
  const di = (dom?.meta ?? null) as EmailDomainInfo | null;
  const nomeRecord: Record<string, string> = { brevo_code: "Codice di verifica", dkim_record: "Firma DKIM", dmarc_record: "DMARC" };
  const mi = (meta?.meta ?? {}) as MetaInfo;
  const gi = (google?.meta ?? {}) as GoogleInfo;

  return (
    <>
      <Nav current="/collegamenti" />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-bold">Collegamenti</h1>
        <p className="mt-1 text-sm text-neutral-500">Gli account da cui il team lavora per te. Puoi scollegarli quando vuoi.</p>
        {q.errore && <p role="alert" className="mt-4 rounded-lg border border-red-300 p-3 text-sm text-red-700">{q.errore}</p>}
        {q.collegato && <p role="status" className="mt-4 rounded-lg border border-green-300 p-3 text-sm text-green-800">Collegamento completato.</p>}

        <section className={`${scheda} mt-6`}>
          <h2 className="font-semibold">WhatsApp</h2>
          <p className="mt-1 text-sm text-neutral-500">
            {wa ? `Collegato: ${wa.meta?.display_phone_number ?? ""}` : "Non collegato."} Si gestisce dalla <Link href="/dashboard" className="underline">Dashboard</Link>.
          </p>
        </section>

        <section className={`${scheda} mt-4`}>
          <h2 className="font-semibold">Facebook e Instagram</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Risposte ai messaggi Instagram e Messenger, risposte ai commenti, pubblicazione dei post e campagne pubblicitarie.
            Serve una Pagina Facebook; per Instagram, un account professionale collegato a quella pagina.
          </p>
          {meta?.status === "connected" ? (
            <div className="mt-3 space-y-1 text-sm">
              <p>Pagina: <b>{mi.page_name}</b></p>
              <p>Instagram: <b>{mi.ig_username ? `@${mi.ig_username}` : "nessun account collegato alla pagina"}</b></p>
              <p>Account pubblicitario: <b>{mi.ad_account_name ?? "nessuno (le campagne restano spente)"}</b></p>
              <form action={unlinkMeta} className="pt-2"><button className="text-red-600 underline">Scollega</button></form>
            </div>
          ) : meta?.status === "choose" ? (
            <form action={pickMetaPage} className="mt-4 space-y-3 text-sm">
              <label className="block">Quale pagina usare
                <select name="page_id" required className={campo}>
                  {(mi.pages ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}{p.ig_username ? ` (Instagram @${p.ig_username})` : ""}</option>)}
                </select>
              </label>
              <label className="block">Account pubblicitario (per le campagne)
                <select name="ad_account_id" defaultValue="" className={campo}>
                  <option value="">Nessuno</option>
                  {(mi.ad_accounts ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}{a.currency ? ` (${a.currency})` : ""}</option>)}
                </select>
              </label>
              <button className={bottone}>Collega questa pagina</button>
            </form>
          ) : metaConfigured() ? (
            <a href="/api/meta/connect" className={`${bottone} mt-4`}>Collega con Facebook</a>
          ) : (
            <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">In arrivo: il collegamento si attiva appena Meta approva l&apos;app Clarillo.</p>
          )}
        </section>

        <section className={`${scheda} mt-4`}>
          <h2 className="font-semibold">Scheda Google</h2>
          <p className="mt-1 text-sm text-neutral-500">Risposte alle recensioni (le approvi tu) e novità pubblicate sulla tua scheda di Google Maps.</p>
          {google?.status === "connected" ? (
            <div className="mt-3 space-y-1 text-sm">
              <p>Scheda: <b>{gi.title}</b>{gi.address ? `, ${gi.address}` : ""}</p>
              <form action={unlinkGoogle} className="pt-2"><button className="text-red-600 underline">Scollega</button></form>
            </div>
          ) : google?.status === "choose" ? (
            <form action={pickGoogleLocation} className="mt-4 space-y-3 text-sm">
              <label className="block">Quale scheda usare
                <select name="location" required className={campo}>
                  {(gi.locations ?? []).map((l) => <option key={l.name} value={l.name}>{l.title}{l.address ? `, ${l.address}` : ""}</option>)}
                </select>
              </label>
              <button className={bottone}>Collega questa scheda</button>
            </form>
          ) : googleConfigured() ? (
            <a href="/api/google/connect" className={`${bottone} mt-4`}>Collega con Google</a>
          ) : (
            <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">In arrivo: il collegamento si attiva appena Google approva l&apos;accesso alle API.</p>
          )}
        </section>
        <section id="email" className={`${scheda} mt-4 scroll-mt-20`}>
          <h2 className="font-semibold">Newsletter dal tuo indirizzo</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Di base le newsletter partono da Clarillo con il nome della tua attività, e le risposte arrivano a te.
            Se hai un dominio (quello del sito, per esempio <i>tuosalone.it</i>), possono partire dal tuo indirizzo:
            i clienti le riconoscono meglio e finiscono meno spesso nello spam.
          </p>

          {dom?.status === "connected" && di ? (
            <div className="mt-3 space-y-1 text-sm">
              <p>Le newsletter partono da <b>{di.from}</b>.</p>
              <form action={unlinkEmailDomain} className="pt-2"><button className="text-red-600 underline">Torna al mittente di Clarillo</button></form>
            </div>
          ) : dom?.status === "pending" && di ? (
            <div className="mt-4 text-sm">
              <p>
                Ultimo passo per usare <b>{di.from}</b>: aggiungi questi record nel pannello del tuo dominio
                (dove l&apos;hai comprato: Aruba, Register.it, GoDaddy, Cloudflare…), nella sezione <b>DNS</b> o <b>Gestione DNS</b>.
              </p>
              {q.verifica && (
                <p role="status" className="mt-3 rounded-lg border border-amber-300 p-3 text-amber-800 dark:text-amber-200">
                  Non ancora: i record con la ✗ non risultano. Dopo averli aggiunti possono servire da pochi minuti a qualche ora.
                  Li ricontrolliamo anche noi ogni mattina.
                </p>
              )}
              <div className="mt-4 space-y-3">
                {(di.records ?? []).map((r) => (
                  <div key={r.key} className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
                    <p className="flex items-center justify-between gap-2 font-medium">
                      <span>{nomeRecord[r.key] ?? r.key}{r.key.includes("dmarc") ? " (consigliato)" : ""}</span>
                      <span className={r.ok ? "text-green-700" : "text-neutral-500"}>{r.ok ? "✓ a posto" : "✗ da aggiungere"}</span>
                    </p>
                    <dl className="mt-2 grid grid-cols-[5.5rem_1fr] gap-x-2 gap-y-1.5">
                      <dt className="text-neutral-500">Tipo</dt><dd className="font-mono">{r.type}</dd>
                      <dt className="text-neutral-500">Nome</dt>
                      <dd className="flex items-start gap-2">
                        <span className="min-w-0 break-all font-mono">{r.host}</span>
                        <CopyButton text={r.host} />
                      </dd>
                      <dt className="text-neutral-500">Valore</dt>
                      <dd className="flex items-start gap-2">
                        <span className="min-w-0 break-all font-mono text-xs">{r.value}</span>
                        <CopyButton text={r.value} />
                      </dd>
                    </dl>
                  </div>
                ))}
              </div>
              <details className="mt-4 text-neutral-600 dark:text-neutral-400">
                <summary className="cursor-pointer font-medium text-neutral-800 dark:text-neutral-200">Consigli per inserirli</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>Nel campo «Nome» (o «Host») scrivi quello indicato sopra. «@» vuol dire il dominio stesso: in alcuni pannelli si lascia vuoto.</li>
                  <li>Se il pannello aggiunge da solo il dominio in fondo, non ripeterlo: scrivi solo la prima parte (per esempio <span className="font-mono">mail._domainkey</span>).</li>
                  <li>Copia il valore intero, senza spazi in più e senza virgolette, se il pannello non le chiede.</li>
                  <li>Se esiste già un record <span className="font-mono">_dmarc</span>, lascia il tuo e non aggiungerne un secondo.</li>
                  <li>Non togliere i record della posta che già usi (MX): la tua casella continua a funzionare come prima.</li>
                </ul>
              </details>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <form action={verifyEmailDomain}><button className={bottone}>Verifica</button></form>
                <form action={unlinkEmailDomain}><button className="text-red-600 underline">Annulla</button></form>
              </div>
              <p className="mt-3 text-neutral-500">Finché la verifica non è completa, le newsletter partono comunque, dal mittente di Clarillo.</p>
            </div>
          ) : (
            <form action={addEmailDomain} className="mt-4 flex flex-wrap items-end gap-3 text-sm">
              <label className="block min-w-[16rem] flex-1">Indirizzo da cui inviare
                <input name="from" type="email" required placeholder="info@tuodominio.it" className={campo} />
              </label>
              <button className={bottone}>Continua</button>
            </form>
          )}
        </section>
      </main>
    </>
  );
}
