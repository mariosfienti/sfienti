import { createAdminClient } from "@/lib/supabase/admin";

export type LandingBody = { headline: string; sub?: string; bullets?: string[]; offer?: string; cta?: string };
export type ArticleBody = { markdown: string; excerpt?: string };

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";
export const pageUrl = (slug: string) => `${SITE}/p/${slug}`;

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "pagina";
}

/** Crea una pagina NON pubblicata: la pubblica il titolare. Lo slug è unico su tutto Clarillo. */
export async function createPage(opts: { businessId: string; kind: "landing" | "article"; title: string; body: LandingBody | ArticleBody }) {
  const db = createAdminClient();
  const base = slugify(opts.title);
  for (let i = 0; i < 20; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    const { data, error } = await db
      .from("pages")
      .insert({ business_id: opts.businessId, kind: opts.kind, slug, title: opts.title, body: opts.body })
      .select("id, slug")
      .single();
    if (!error) return data as { id: string; slug: string };
    if (error.code !== "23505") throw error;
  }
  throw new Error("Non trovo un indirizzo libero per la pagina");
}
