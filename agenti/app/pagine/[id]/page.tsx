import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { pageUrl, type ArticleBody, type LandingBody } from "@/lib/pages";
import { deletePage, savePage, setPublished } from "../actions";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";

export default async function Pagina({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ salvato?: string; errore?: string }> }) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { id } = await params;
  const { salvato, errore } = await searchParams;
  const { data: p } = await supabase.from("pages").select("*").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!p) notFound();
  const L = p.body as LandingBody, A = p.body as ArticleBody;

  return (
    <>
      <Nav current="/pagine" />
      <main className="mx-auto max-w-3xl px-4 py-6 text-sm">
        <Link href="/pagine" className="text-neutral-500">← Pagine</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">{p.title}</h1>
          <form action={setPublished} className="flex items-center gap-2">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="value" value={p.published ? "off" : "on"} />
            <span className={p.published ? "text-green-700" : "text-neutral-500"}>{p.published ? "Pubblicata" : "Non pubblicata"}</span>
            <button className="rounded-lg border px-3 py-1.5">{p.published ? "Togli dal web" : "Pubblica"}</button>
          </form>
        </div>
        <p className="mt-1 font-mono text-xs text-neutral-500">
          <a href={pageUrl(p.slug)} target="_blank" className="underline">{pageUrl(p.slug)}</a>
          {!p.published && " (anteprima visibile solo a te finché non pubblichi)"}
        </p>
        {salvato && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-green-800 dark:bg-green-950 dark:text-green-200">Salvato.</p>}
        {errore && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-950 dark:text-red-200">{errore}</p>}

        <form action={savePage} className="mt-6 space-y-4">
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="kind" value={p.kind} />
          <label className="block">Titolo (nella scheda del browser e su Google)<input name="title" defaultValue={p.title} className={campo} /></label>
          <label className="block">Indirizzo<input name="slug" defaultValue={p.slug} className={`${campo} font-mono`} /></label>
          {p.kind === "article" ? (
            <>
              <label className="block">Riassunto<input name="excerpt" defaultValue={A.excerpt ?? ""} className={campo} /></label>
              <label className="block">Testo
                <span className="block text-xs text-neutral-500">## per i titoletti, - per gli elenchi, **testo** per il grassetto.</span>
                <textarea name="markdown" rows={18} defaultValue={A.markdown} className={`${campo} font-mono`} />
              </label>
            </>
          ) : (
            <>
              <label className="block">Titolo grande<input name="headline" defaultValue={L.headline} className={campo} /></label>
              <label className="block">Sottotitolo<textarea name="sub" rows={2} defaultValue={L.sub ?? ""} className={campo} /></label>
              <label className="block">Vantaggi, uno per riga<textarea name="bullets" rows={4} defaultValue={(L.bullets ?? []).join("\n")} className={campo} /></label>
              <label className="block">Offerta (facoltativa)<input name="offer" defaultValue={L.offer ?? ""} className={campo} /></label>
              <label className="block">Testo del bottone<input name="cta" defaultValue={L.cta ?? ""} className={campo} /></label>
            </>
          )}
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">Salva</button>
        </form>
        <form action={deletePage} className="mt-8"><input type="hidden" name="id" value={p.id} /><button className="text-red-600 underline">Elimina pagina</button></form>
      </main>
    </>
  );
}
