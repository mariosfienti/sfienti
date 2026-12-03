import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { metaConfigured } from "@/lib/channels/meta-accounts";
import { googleConfigured } from "@/lib/channels/google";
import { pickGoogleLocation, pickMetaPage, unlinkGoogle, unlinkMeta } from "./actions";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";
const scheda = "rounded-xl border border-neutral-200 p-5 dark:border-neutral-800";
const bottone = "inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white dark:bg-white dark:text-neutral-900";

type MetaInfo = {
  pages?: { id: string; name: string; ig_username?: string }[];
  ad_accounts?: { id: string; name: string; currency?: string }[];
  page_name?: string; ig_username?: string | null; ad_account_name?: string | null;
};
type GoogleInfo = { locations?: { name: string; title: string; address?: string }[]; title?: string; address?: string };

export default async function Collegamenti({ searchParams }: { searchParams: Promise<{ errore?: string; collegato?: string }> }) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const q = await searchParams;

  const { data: rows } = await supabase.from("integrations").select("provider, status, meta").eq("business_id", business.id);
  const meta = rows?.find((r) => r.provider === "meta");
  const google = rows?.find((r) => r.provider === "google");
  const wa = rows?.find((r) => r.provider === "whatsapp");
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
      </main>
    </>
  );
}
