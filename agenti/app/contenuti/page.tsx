import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { formatRome } from "@/lib/dates";
import { imagesConfigured } from "@/lib/images";
import { publishNow, removeDraft, removeImage } from "./actions";
import NuovaImmagine from "./NuovaImmagine";

const TIPI: Record<string, string> = { post: "Post", ad: "Annuncio", article: "Articolo", landing: "Landing", email: "Email" };

const CANALI = [
  { id: "facebook", label: "Facebook", needs: "meta" },
  { id: "instagram", label: "Instagram", needs: "meta" },
  { id: "google", label: "Scheda Google", needs: "google" },
] as const;

export default async function Contenuti({ searchParams }: { searchParams: Promise<{ errore?: string; pubblicato?: string }> }) {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");

  const q = await searchParams;
  const [{ data: drafts }, { data: media }, { data: integ }] = await Promise.all([
    supabase.from("content_items").select("id, kind, channel, body, status, scheduled_at, created_at, published_at, external_ids, media(url)")
      .eq("business_id", business.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("media").select("id, url, prompt, format, created_at")
      .eq("business_id", business.id).order("created_at", { ascending: false }).limit(60),
    supabase.from("integrations").select("provider, status, meta").eq("business_id", business.id).eq("status", "connected"),
  ]);
  const meta = integ?.find((i) => i.provider === "meta");
  const canali = CANALI.filter((c) =>
    c.needs === "google" ? integ?.some((i) => i.provider === "google") : c.id === "instagram" ? !!meta?.meta?.ig_id : !!meta);

  return (
    <>
      <Nav current="/contenuti" />
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_340px]">
        <section>
          <h1 className="text-2xl font-bold">Contenuti</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Post, annunci ed email che il Manager ha scritto per te. Copiali dove vuoi: quando collegherai Instagram e Facebook potrà anche pubblicarli, sempre con il tuo ok.
          </p>
          {q.errore && <p role="alert" className="mt-4 rounded-lg border border-red-300 p-3 text-sm text-red-700">{q.errore}</p>}
          {q.pubblicato && <p role="status" className="mt-4 rounded-lg border border-green-300 p-3 text-sm text-green-800">Pubblicato.</p>}
          {!drafts?.length ? (
            <p className="mt-8 rounded-xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-700">
              Nessuna bozza. Chiedi al Manager: «scrivimi i post di questa settimana».
            </p>
          ) : (
            <ul className="mt-6 space-y-4">
              {drafts.map((d) => {
                const body = d.body as { title?: string; text?: string };
                const img = (d.media as unknown as { url: string } | null)?.url;
                return (
                  <li key={d.id} className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium">{body.title || "Senza titolo"}</p>
                      <p className="text-xs text-neutral-500">
                        {TIPI[d.kind] ?? d.kind}{d.channel ? ` per ${d.channel}` : ""} · {formatRome(d.scheduled_at ?? d.created_at, { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <div className="mt-3 flex gap-4">
                      {img && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt="" className="h-28 w-28 shrink-0 rounded-lg object-cover" />
                      )}
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{body.text}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 dark:border-neutral-900">
                      {d.status === "published" ? (
                        <p className="text-xs text-green-700 dark:text-green-400">
                          Pubblicato{d.published_at ? ` il ${formatRome(d.published_at, { day: "numeric", month: "short" })}` : ""} su {Object.keys(d.external_ids ?? {}).join(", ")}
                        </p>
                      ) : canali.length && d.kind !== "email" && d.kind !== "article" && d.kind !== "landing" ? (
                        <form action={publishNow} className="flex flex-wrap items-center gap-3 text-xs">
                          <input type="hidden" name="id" value={d.id} />
                          {canali.map((c) => (
                            <label key={c.id} className="flex items-center gap-1">
                              <input type="checkbox" name="channels" value={c.id} defaultChecked={c.id !== "instagram" || !!img} disabled={c.id === "instagram" && !img} /> {c.label}
                            </label>
                          ))}
                          <button className="rounded-md bg-neutral-900 px-3 py-1 text-white dark:bg-white dark:text-neutral-900">Pubblica</button>
                        </form>
                      ) : <span />}
                      <form action={removeDraft}>
                        <input type="hidden" name="id" value={d.id} />
                        <button className="text-xs text-neutral-500 underline">Elimina</button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <h2 className="mt-10 text-lg font-semibold">Immagini</h2>
          {!media?.length ? (
            <p className="mt-2 text-sm text-neutral-500">Le immagini che crei tu o il Manager finiscono qui.</p>
          ) : (
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {media.map((m) => (
                <li key={m.id} className="group relative">
                  <a href={m.url} target="_blank" rel="noopener" download>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.url} alt={m.prompt ?? ""} className="aspect-square w-full rounded-lg object-cover" loading="lazy" />
                  </a>
                  <p className="mt-1 line-clamp-2 text-xs text-neutral-500">{m.prompt}</p>
                  <form action={removeImage}>
                    <input type="hidden" name="id" value={m.id} />
                    <button className="text-xs text-neutral-500 underline">Elimina</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside>
          <NuovaImmagine attiva={imagesConfigured()} />
        </aside>
      </main>
    </>
  );
}
