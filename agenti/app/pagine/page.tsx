import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { newPage } from "./actions";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";

export default async function Pagine() {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { data: pages } = await supabase
    .from("pages").select("id, kind, slug, title, published, views, updated_at")
    .eq("business_id", business.id).order("updated_at", { ascending: false });

  return (
    <>
      <Nav current="/pagine" />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_320px]">
        <section>
          <h1 className="text-2xl font-bold">Pagine</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Landing page con modulo contatti e articoli, pubblicati su Clarillo. Chi compila il modulo finisce nei Contatti.
            Chiedi al Manager: «fammi una pagina per i sopralluoghi gratuiti».
          </p>
          {!pages?.length ? (
            <p className="mt-8 rounded-xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-700">Nessuna pagina ancora.</p>
          ) : (
            <ul className="mt-6 divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {pages.map((p) => (
                <li key={p.id}>
                  <Link href={`/pagine/${p.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                    <div className="min-w-0">
                      <p className="font-medium">{p.title}</p>
                      <p className="truncate font-mono text-xs text-neutral-500">/p/{p.slug}</p>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-neutral-500">{p.kind === "article" ? "Articolo" : "Landing"} · {p.views} visite</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${p.published ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-200" : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"}`}>
                        {p.published ? "Pubblicata" : "Bozza"}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside>
          <form action={newPage} className="space-y-3 rounded-xl border border-neutral-200 p-4 text-sm dark:border-neutral-800">
            <h2 className="font-semibold">Nuova pagina</h2>
            <label className="block">Titolo<input name="title" required placeholder="Sopralluogo gratuito a Perugia" className={campo} /></label>
            <label className="block">Tipo
              <select name="kind" className={campo}><option value="landing">Landing page con modulo</option><option value="article">Articolo</option></select>
            </label>
            <button className="w-full rounded-lg bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">Crea</button>
          </form>
        </aside>
      </main>
    </>
  );
}
