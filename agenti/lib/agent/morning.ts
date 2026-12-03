import { createAdminClient } from "@/lib/supabase/admin";
import { addDays, endOfTodayIso, formatRome, romeToIso, todayInRome, todayLongInRome } from "@/lib/dates";
import { escapeHtml, sendEmail } from "@/lib/email";
import { isInWhatsappWindow } from "./window";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://clarillo.com";

type Business = { id: string; name: string; notify_email: string | null; daily_digest: boolean };

/**
 * Giro del mattino, una volta al giorno dopo i follow-up:
 * 1. per gli appuntamenti di domani prepara il promemoria al cliente (da approvare);
 * 2. manda al titolare l'email con la giornata: appuntamenti, cose da approvare, ricontatti, contatti nuovi.
 */
export async function runMorning() {
  const db = createAdminClient();
  const summary = { businesses: 0, reminders: 0, emails: 0, errors: 0 };

  const { data: businesses, error } = await db
    .from("businesses")
    .select("id, name, notify_email, daily_digest")
    .neq("plan", "none");
  if (error) throw error;

  const today = todayInRome();
  const tomorrow = addDays(today, 1);

  for (const b of (businesses ?? []) as Business[]) {
    summary.businesses++;
    try {
      summary.reminders += await proposeReminders(b, tomorrow);
      if (b.daily_digest && (await sendDigest(b, today))) summary.emails++;
    } catch (e) {
      summary.errors++;
      console.error("mattino", b.id, e);
    }
  }
  return summary;
}

async function proposeReminders(b: Business, day: string) {
  const db = createAdminClient();
  const { data: appts } = await db
    .from("appointments")
    .select("id, title, starts_at, location, contacts(id, name, phone)")
    .eq("business_id", b.id)
    .eq("status", "confermato")
    .is("reminder_sent_at", null)
    .gte("starts_at", romeToIso(day, "00:00"))
    .lt("starts_at", romeToIso(addDays(day, 1), "00:00"));

  let n = 0;
  for (const a of appts ?? []) {
    const c = a.contacts as unknown as { id: string; name: string | null; phone: string | null } | null;
    if (!c?.phone) continue;
    const quando = formatRome(a.starts_at, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    const nome = c.name?.split(" ")[0];
    const text =
      `${nome ? `Ciao ${nome}` : "Buongiorno"}, ti ricordiamo l'appuntamento con ${b.name} di ${quando}` +
      `${a.location ? ` (${a.location})` : ""}. Se hai un imprevisto, scrivici qui.`;

    const payload: Record<string, unknown> = { to: c.phone, text, contact_id: c.id, appointment_id: a.id };
    if (!(await isInWhatsappWindow(b.id, c.phone))) {
      const name = process.env.WHATSAPP_REMINDER_TEMPLATE;
      if (!name) continue; // fuori dalle 24 ore serve un modello approvato: senza, niente promemoria
      payload.template = { name, language: process.env.WHATSAPP_REMINDER_TEMPLATE_LANG ?? "it", params: [nome || "di nuovo", b.name, quando] };
      payload.text = `Modello WhatsApp "${name}" (il cliente non scrive da più di 24 ore): ${text}`;
    }

    const { error } = await db.from("pending_actions").insert({
      business_id: b.id,
      agent: "calendar",
      type: "send_whatsapp",
      title: `Ricorda a ${c.name || c.phone} l'appuntamento di domani`,
      payload,
    });
    if (error) throw error;
    await db.from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", a.id);
    n++;
  }
  return n;
}

async function recipient(b: Business) {
  if (b.notify_email) return b.notify_email;
  const db = createAdminClient();
  const { data: owner } = await db
    .from("business_members")
    .select("user_id")
    .eq("business_id", b.id)
    .eq("role", "owner")
    .limit(1)
    .maybeSingle();
  if (!owner) return null;
  const { data } = await db.auth.admin.getUserById(owner.user_id);
  return data.user?.email ?? null;
}

async function sendDigest(b: Business, today: string) {
  const db = createAdminClient();
  const [appts, pending, due, fresh] = await Promise.all([
    db.from("appointments").select("title, starts_at, location").eq("business_id", b.id).eq("status", "confermato")
      .gte("starts_at", romeToIso(today, "00:00")).lt("starts_at", romeToIso(addDays(today, 1), "00:00")).order("starts_at"),
    db.from("pending_actions").select("title").eq("business_id", b.id).eq("status", "pending").order("created_at").limit(10),
    db.from("contacts").select("name, phone").eq("business_id", b.id).lte("next_follow_up_at", endOfTodayIso())
      .not("stage", "in", "(vinto,perso)").limit(10),
    db.from("contacts").select("name, phone").eq("business_id", b.id)
      .gte("created_at", new Date(Date.now() - 24 * 3600_000).toISOString()).limit(10),
  ]);

  const A = appts.data ?? [], P = pending.data ?? [], D = due.data ?? [], F = fresh.data ?? [];
  if (!A.length && !P.length && !D.length && !F.length) return false; // giornata vuota: niente email inutili

  const to = await recipient(b);
  if (!to) return false;

  const blocco = (titolo: string, righe: string[]) =>
    righe.length
      ? `<h3 style="margin:24px 0 8px;font-size:16px">${titolo}</h3><ul style="margin:0;padding-left:18px">${righe.map((r) => `<li style="margin:4px 0">${r}</li>`).join("")}</ul>`
      : "";
  const chi = (c: { name: string | null; phone: string | null }) => escapeHtml(c.name || c.phone || "senza nome");

  const html = `<div style="font-family:system-ui,sans-serif;color:#0F1730;max-width:560px">
<p style="color:#566074;margin:0">${escapeHtml(todayLongInRome())}</p>
<h2 style="margin:4px 0 0">Buongiorno da Clarillo</h2>
${blocco(`Appuntamenti di oggi (${A.length})`, A.map((a) => `<b>${formatRome(a.starts_at, { hour: "2-digit", minute: "2-digit" })}</b> ${escapeHtml(a.title)}${a.location ? `, ${escapeHtml(a.location)}` : ""}`))}
${blocco(`Da approvare (${P.length})`, P.map((p) => escapeHtml(p.title)))}
${blocco(`Da ricontattare oggi (${D.length})`, D.map(chi))}
${blocco(`Contatti nuovi da ieri (${F.length})`, F.map(chi))}
<p style="margin-top:28px"><a href="${SITE}/dashboard" style="background:#0A1024;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">Apri Clarillo</a></p>
<p style="color:#8C97B8;font-size:12px;margin-top:24px">Puoi spegnere questa email nella pagina Agenda.</p>
</div>`;

  return sendEmail({ to, subject: `${b.name}: ${A.length} appuntamenti, ${P.length} cose da approvare`, html });
}
