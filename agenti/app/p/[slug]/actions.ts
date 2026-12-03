"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/phone";
import { escapeHtml, sendEmail } from "@/lib/email";

export type PageLeadState = { status: "idle" } | { status: "ok" } | { status: "error"; message: string };

const schema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2, "Scrivi il tuo nome").max(120),
  phone: z.string().trim().min(6, "Scrivi un numero di telefono valido").max(30),
  message: z.string().trim().max(2000).optional(),
});

/** Modulo di una landing page: il visitatore diventa un contatto dell'attività. */
export async function submitPageLead(_: PageLeadState, formData: FormData): Promise<PageLeadState> {
  if (String(formData.get("sito_web") ?? "")) return { status: "ok" }; // trappola per bot
  if (formData.get("privacy") !== "on") return { status: "error", message: "Serve il consenso per essere ricontattato." };
  const parsed = schema.safeParse({
    slug: formData.get("slug"),
    name: formData.get("name"),
    phone: formData.get("phone"),
    message: formData.get("message") || undefined,
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { slug, name, message } = parsed.data;
  const phone = normalizePhone(parsed.data.phone);
  if (!/^\d{8,15}$/.test(phone)) return { status: "error", message: "Il numero di telefono non sembra valido." };

  const db = createAdminClient();
  const { data: page } = await db.from("pages").select("business_id, title, published").eq("slug", slug).maybeSingle();
  if (!page?.published) return { status: "error", message: "Questa pagina non è più attiva." };

  const nota = `Dal modulo "${page.title}" (${new Date().toLocaleDateString("it-IT")})${message ? `: ${message}` : ""}`;
  const { data: existing } = await db.from("contacts").select("id, notes").eq("business_id", page.business_id).eq("phone", phone).maybeSingle();
  if (existing) {
    await db.from("contacts").update({ notes: [existing.notes, nota].filter(Boolean).join("\n") }).eq("id", existing.id);
  } else {
    await db.from("contacts").insert({ business_id: page.business_id, name, phone, notes: nota, source: `pagina:${slug}` });
  }

  const { data: b } = await db.from("businesses").select("notify_email").eq("id", page.business_id).single();
  let to = b?.notify_email as string | null;
  if (!to) {
    const { data: owner } = await db.from("business_members").select("user_id").eq("business_id", page.business_id).eq("role", "owner").limit(1).maybeSingle();
    if (owner) to = (await db.auth.admin.getUserById(owner.user_id)).data.user?.email ?? null;
  }
  if (to) {
    await sendEmail({
      to,
      subject: `Nuovo contatto da "${page.title}"`,
      html: `<p><b>${escapeHtml(name)}</b>, +${phone}</p>${message ? `<p>${escapeHtml(message)}</p>` : ""}<p>Lo trovi in Clarillo, nei Contatti.</p>`,
    }).catch((e) => console.error("email lead pagina", e));
  }
  return { status: "ok" };
}
