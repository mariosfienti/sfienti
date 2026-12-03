import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSession } from "@/lib/supabase/server";
import { markdownToHtml } from "@/lib/markdown";
import type { ArticleBody, LandingBody } from "@/lib/pages";
import { formatRome } from "@/lib/dates";
import ModuloContatto from "./ModuloContatto";

async function load(slug: string) {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const db = createAdminClient();
  const { data } = await db
    .from("pages")
    .select("id, business_id, kind, slug, title, body, published, updated_at, businesses(name, area)")
    .eq("slug", slug)
    .maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return {};
  const b = p.businesses as unknown as { name: string };
  const desc = p.kind === "article" ? (p.body as ArticleBody).excerpt : (p.body as LandingBody).sub;
  return { title: { absolute: `${p.title} | ${b.name}` }, description: desc, robots: p.published ? undefined : { index: false } };
}

export default async function PaginaPubblica({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug);
  if (!p) notFound();

  // Le bozze le vede solo chi lavora nell'attività
  if (!p.published) {
    const { business } = await getSession().catch(() => ({ business: null }));
    if (business?.id !== p.business_id) notFound();
  } else {
    const db = createAdminClient();
    const { data: v } = await db.from("pages").select("views").eq("id", p.id).single();
    await db.from("pages").update({ views: (v?.views ?? 0) + 1 }).eq("id", p.id);
  }

  const b = p.businesses as unknown as { name: string; area: string | null };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 [color-scheme:light]">
      {!p.published && <p className="bg-amber-200 px-4 py-2 text-center text-sm">Anteprima: questa pagina non è ancora pubblicata.</p>}
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
        <p className="text-lg font-bold">{b.name}</p>
        {b.area && <p className="text-sm text-neutral-500">{b.area}</p>}
      </header>
      {p.kind === "article" ? <Articolo p={p} /> : <Landing p={p} business={b.name} />}
      <footer className="mx-auto max-w-5xl px-4 py-10 text-xs text-neutral-400">© {b.name} · Pagina creata con Clarillo</footer>
    </div>
  );
}

function Landing({ p, business }: { p: { slug: string; body: unknown }; business: string }) {
  const L = p.body as LandingBody;
  return (
    <main className="mx-auto grid max-w-5xl gap-10 px-4 pb-10 pt-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-14">
      <div>
        <h1 className="text-[2.4rem] font-extrabold leading-[1.05] tracking-tight sm:text-[3.2rem]">{L.headline}</h1>
        {L.sub && <p className="mt-5 max-w-xl text-lg leading-relaxed text-neutral-600">{L.sub}</p>}
        {!!L.bullets?.length && (
          <ul className="mt-8 space-y-3">
            {L.bullets.map((x) => (
              <li key={x} className="flex gap-3 text-lg">
                <svg viewBox="0 0 16 16" className="mt-1.5 h-4 w-4 shrink-0 text-green-600" fill="none" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {x}
              </li>
            ))}
          </ul>
        )}
        {L.offer && <p className="mt-8 inline-block rounded-xl bg-amber-100 px-4 py-3 font-semibold text-amber-900">{L.offer}</p>}
      </div>
      <div className="lg:pt-2"><ModuloContatto slug={p.slug} cta={L.cta || "Contattaci"} business={business} /></div>
    </main>
  );
}

function Articolo({ p }: { p: { title: string; body: unknown; updated_at: string } }) {
  const A = p.body as ArticleBody;
  return (
    <main className="mx-auto max-w-2xl px-4 pb-10 pt-6">
      <p className="text-sm text-neutral-500">{formatRome(p.updated_at, { day: "numeric", month: "long", year: "numeric" })}</p>
      <h1 className="mt-2 text-[2.2rem] font-extrabold leading-tight tracking-tight">{p.title}</h1>
      {A.excerpt && <p className="mt-4 text-lg text-neutral-600">{A.excerpt}</p>}
      <article
        className="mt-8 space-y-4 text-[1.08rem] leading-relaxed [&_a]:underline [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc"
        dangerouslySetInnerHTML={{ __html: markdownToHtml(A.markdown) }}
      />
    </main>
  );
}
