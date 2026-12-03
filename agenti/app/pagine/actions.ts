"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { createPage, slugify } from "@/lib/pages";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function newPage(formData: FormData) {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  const kind = formData.get("kind") === "article" ? "article" : "landing";
  const title = text(formData, "title") || (kind === "article" ? "Nuovo articolo" : "Nuova pagina");
  const p = await createPage({
    businessId: business.id,
    kind,
    title,
    body: kind === "article" ? { markdown: "" } : { headline: title, bullets: [], cta: "Contattaci" },
  });
  redirect(`/pagine/${p.id}`);
}

export async function savePage(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const id = text(formData, "id");
  const kind = text(formData, "kind");
  const body =
    kind === "article"
      ? { markdown: text(formData, "markdown").slice(0, 40000), excerpt: text(formData, "excerpt").slice(0, 300) }
      : {
          headline: text(formData, "headline").slice(0, 200),
          sub: text(formData, "sub").slice(0, 500),
          bullets: text(formData, "bullets").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 6),
          offer: text(formData, "offer").slice(0, 300),
          cta: text(formData, "cta").slice(0, 60) || "Contattaci",
        };
  const slug = slugify(text(formData, "slug") || text(formData, "title"));
  const { error } = await supabase
    .from("pages")
    .update({ title: text(formData, "title").slice(0, 200) || "Senza titolo", slug, body, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("business_id", business.id);
  if (error) {
    const msg = error.code === "23505" ? "Questo indirizzo è già usato da un'altra pagina: scegline un altro" : error.message;
    redirect(`/pagine/${id}?errore=${encodeURIComponent(msg)}`);
  }
  revalidatePath(`/pagine/${id}`);
  redirect(`/pagine/${id}?salvato=1`);
}

export async function setPublished(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const id = text(formData, "id");
  await supabase.from("pages").update({ published: formData.get("value") === "on" }).eq("id", id).eq("business_id", business.id);
  revalidatePath(`/pagine/${id}`);
  revalidatePath("/pagine");
}

export async function deletePage(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  await supabase.from("pages").delete().eq("id", text(formData, "id")).eq("business_id", business.id);
  revalidatePath("/pagine");
  redirect("/pagine");
}
