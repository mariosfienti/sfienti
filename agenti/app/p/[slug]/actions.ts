"use server";

import { ownerEmail } from "@/lib/owner";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/phone";
import { escapeHtml, isEmail, sendEmail } from "@/lib/email";
import { notify } from "@/lib/push";

export type PageLeadState = { status: "idle" } | { status: "ok" } | { status: "error"; message: string };

const schema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2, "Scrivi il tuo nome").max(120),
  phone: z.string().trim().min(6, "Scrivi un numero di telefono valido").max(30),
  message: z.string().trim().max(2000).optional(),
  email: z.string().trim().max(200).refine(isEmail, "L'email non sembra valida").optional(),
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
    email: formData.get("email") || undefined,
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { slug, name, message, email } = parsed.data;
  const newsletter = formData.get("newsletter") === "on";
  const phone = normalizePhone(parsed.data.phone);
  if (!/^\d{8,15}$/.test(phone)) return { status: "error", message: "Il numero di telefono non sembra valido." };

  const db = createAdminClient();
  const { data: page } = await db.from("pages").select("business_id, title, published").eq("slug", slug).maybeSingle();
  if (!page?.published) return { status: "error", message: "Questa pagina non è più attiva." };

  const nota = `Dal modulo "${page.title}" (${new Date().toLocaleDateString("it-IT")})${message ? `: ${message}` : ""}`;
  // Il consenso alle email si aggiunge, non si toglie: chi si è disiscritto resta fuori finché non lo richiede di nuovo qui.
  const consent = newsletter && email ? { marketing_consent: true, marketing_consent_at: new Date().toISOString(), unsubscribed_at: null } : {};
  const { data: existing } = await db.from("contacts").select("id, notes, email").eq("business_id", page.business_id).eq("phone", phone).maybeSingle();
  if (existing) {
    await db.from("contacts")
      .update({ notes: [existing.notes, nota].filter(Boolean).join("\n"), ...(email && !existing.email ? { email } : {}), ...consent })
      .eq("id", existing.id);
  } else {
    await db.from("contacts").insert({ business_id: page.business_id, name, phone, email: email ?? null, notes: nota, source: `pagina:${slug}`, ...consent });
  }
  await notify(page.business_id, "contatti", { title: `Nuovo contatto dalla pagina «${page.title}»`, body: `${name}, +${phone}${message ? `: ${message}` : ""}`, url: "/crm" });

  const { data: b } = await db.from("businesses").select("notify_email").eq("id", page.business_id).single();
  const to = await ownerEmail(page.business_id, b?.notify_email);
  if (to) {
    await sendEmail({
      to,
      subject: `Nuovo contatto da "${page.title}"`,
      html: `<p><b>${escapeHtml(name)}</b>, +${phone}</p>${message ? `<p>${escapeHtml(message)}</p>` : ""}<p>Lo trovi in Clarillo, nei Contatti.</p>`,
    }).catch((e) => console.error("email lead pagina", e));
  }
  return { status: "ok" };
}
