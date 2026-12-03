"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, sendEmail } from "@/lib/email";

/** Il cliente accetta dalla pagina pubblica: basta il link segreto, nessun login. */
export async function acceptQuote(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!/^[a-f0-9]{32}$/.test(token)) return;
  const db = createAdminClient();
  const { data: q } = await db
    .from("quotes")
    .update({ status: "accettato", accepted_at: new Date().toISOString() })
    .eq("public_token", token)
    .in("status", ["bozza", "inviato"])
    .select("id, number, title, business_id, contact_id, contacts(name, phone)")
    .maybeSingle();
  if (!q) return;

  if (q.contact_id) await db.from("contacts").update({ stage: "vinto" }).eq("id", q.contact_id);

  // Avvisa subito il titolare
  const c = q.contacts as unknown as { name: string | null; phone: string | null } | null;
  const { data: b } = await db.from("businesses").select("name, notify_email").eq("id", q.business_id).single();
  let to = b?.notify_email as string | null;
  if (!to) {
    const { data: owner } = await db.from("business_members").select("user_id").eq("business_id", q.business_id).eq("role", "owner").limit(1).maybeSingle();
    if (owner) to = (await db.auth.admin.getUserById(owner.user_id)).data.user?.email ?? null;
  }
  if (to) {
    const chi = escapeHtml(c?.name || (c?.phone ? `+${c.phone}` : "Un cliente"));
    await sendEmail({
      to,
      subject: `Preventivo n. ${q.number} accettato`,
      html: `<p><b>${chi}</b> ha accettato il preventivo n. ${q.number} (${escapeHtml(q.title)}).</p><p>Il contatto ora è segnato come "Vinto".</p>`,
    }).catch((e) => console.error("email accettazione", e));
  }
  revalidatePath(`/preventivo/${token}`);
}
