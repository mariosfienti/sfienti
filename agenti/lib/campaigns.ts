import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, isEmail, sendEmail } from "@/lib/email";
import { markdownToHtml } from "@/lib/markdown";
import { ownerEmail } from "@/lib/owner";
import { customSender } from "@/lib/email-domain";
import { notifyApprovalLater } from "@/lib/push";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://clarillo.com";
/** Tetto per singola campagna: oltre serve un servizio di invio massivo dedicato. */
export const MAX_RECIPIENTS = 2000;

export const unsubscribeUrl = (token: string) => `${SITE}/disiscrizione/${token}`;
/** Indirizzo per la disiscrizione con un clic dei programmi di posta (RFC 8058, POST). */
export const oneClickUnsubscribeUrl = (token: string) => `${SITE}/api/disiscrizione/${token}`;

type Recipient = { id: string; name: string | null; email: string; unsubscribe_token: string };

/**
 * Contatti che possono ricevere la newsletter: email valida, consenso dato, non disiscritti,
 * eventualmente solo in alcune fasi del CRM.
 */
export async function campaignRecipients(businessId: string, stages: string[] = []) {
  const db = createAdminClient();
  let q = db
    .from("contacts")
    .select("id, name, email, unsubscribe_token")
    .eq("business_id", businessId)
    .eq("marketing_consent", true)
    .is("unsubscribed_at", null)
    .not("email", "is", null)
    .limit(MAX_RECIPIENTS);
  if (stages.length) q = q.in("stage", stages);
  const { data, error } = await q;
  if (error) throw error;
  return dedupeRecipients((data ?? []) as Recipient[]);
}

/** Una sola email per indirizzo, anche se due contatti hanno la stessa. */
export function dedupeRecipients<T extends { email: string | null }>(rows: T[]) {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const e = r.email?.trim().toLowerCase();
    if (!e || !isEmail(e) || seen.has(e)) return false;
    seen.add(e);
    return true;
  });
}

/** Sostituisce {nome} con il nome di battesimo del destinatario (vuoto se non lo conosciamo). */
export function personalize(text: string, name: string | null) {
  const first = name?.trim().split(/\s+/)[0];
  return text.replace(/\{nome\}/gi, first || "");
}

/** HTML della newsletter: testo dell'attività, poi chi la manda e il link per disiscriversi. */
export function campaignHtml(opts: { body: string; businessName: string; unsubscribe: string; name: string | null }) {
  const body = markdownToHtml(personalize(opts.body, opts.name));
  return `<div style="font-family:system-ui,sans-serif;color:#0F1730;max-width:600px;line-height:1.55;font-size:16px">
${body}
<hr style="border:none;border-top:1px solid #E3E7F0;margin:32px 0 16px">
<p style="color:#8C97B8;font-size:12px;margin:0">Ricevi questa email da ${escapeHtml(opts.businessName)} perché hai chiesto di ricevere offerte e novità.
<a href="${opts.unsubscribe}" style="color:#8C97B8">Non voglio più riceverle</a>.</p>
</div>`;
}

/** Prepara una campagna (bozza) e la mette tra le azioni da approvare. */
export async function proposeCampaign(opts: { businessId: string; subject: string; body: string; stages?: string[]; createdBy: string }) {
  const db = createAdminClient();
  const recipients = await campaignRecipients(opts.businessId, opts.stages);
  const { data: c, error } = await db
    .from("email_campaigns")
    .insert({ business_id: opts.businessId, subject: opts.subject, body: opts.body, stages: opts.stages ?? [], created_by: opts.createdBy, recipients: recipients.length })
    .select("id")
    .single();
  if (error) throw error;
  const { data: a, error: e2 } = await db
    .from("pending_actions")
    .insert({
      business_id: opts.businessId,
      agent: "email_marketing",
      type: "send_email",
      title: `Invia la newsletter "${opts.subject}" a ${recipients.length} contatti`,
      payload: { campaign_id: c.id, text: opts.body.slice(0, 600) },
    })
    .select("id")
    .single();
  if (e2) throw e2;
  notifyApprovalLater(opts.businessId, `Newsletter «${opts.subject}» pronta per ${recipients.length} contatti.`);
  return { campaignId: c.id as string, actionId: a.id as string, recipients: recipients.length };
}

/**
 * Invia davvero una campagna. Il passaggio bozza → in_invio avviene una sola volta
 * (claim_campaign), quindi due approvazioni contemporanee non mandano doppie email.
 */
export async function sendCampaign(businessId: string, campaignId: string) {
  const db = createAdminClient();
  const { data: c, error } = await db
    .from("email_campaigns")
    .select("id, subject, body, stages, status")
    .eq("id", campaignId)
    .eq("business_id", businessId)
    .single();
  if (error) throw error;
  if (c.status !== "bozza") throw new Error("Questa newsletter è già stata inviata");
  if (!process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) throw new Error("Email non configurata: mancano le chiavi Brevo");

  const { data: claimed, error: e1 } = await db.rpc("claim_campaign", { c: campaignId });
  if (e1) throw e1;
  if (!claimed) throw new Error("Questa newsletter è già in invio");

  const { data: b } = await db.from("businesses").select("name, notify_email").eq("id", businessId).single();
  const replyTo = await ownerEmail(businessId, b?.notify_email);
  const from = (await customSender(businessId)) ?? "newsletter";
  const recipients = await campaignRecipients(businessId, c.stages ?? []);

  let sent = 0, failed = 0;
  const queue = [...recipients];
  const worker = async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const unsub = unsubscribeUrl(r.unsubscribe_token);
      try {
        await sendEmail({
          to: r.email,
          subject: personalize(c.subject, r.name),
          html: campaignHtml({ body: c.body, businessName: b?.name ?? "", unsubscribe: unsub, name: r.name }),
          senderName: b?.name,
          senderEmail: from,
          replyTo: replyTo ? { email: replyTo, name: b?.name } : undefined,
          headers: { "List-Unsubscribe": `<${oneClickUnsubscribeUrl(r.unsubscribe_token)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        });
        sent++;
      } catch (e) {
        failed++;
        console.error("newsletter", campaignId, e);
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);

  await db
    .from("email_campaigns")
    .update({ status: "inviata", recipients: recipients.length, sent, failed, sent_at: new Date().toISOString() })
    .eq("id", campaignId);
  return { recipients: recipients.length, sent, failed };
}

/** Email singola a un contatto (proposta dal Manager e approvata dal titolare). */
export async function sendSingleEmail(businessId: string, payload: { to?: string; subject?: string; text?: string }) {
  if (!payload.to || !isEmail(payload.to)) throw new Error("Indirizzo email mancante o non valido");
  if (!payload.text) throw new Error("Testo dell'email mancante");
  const db = createAdminClient();
  const { data: b } = await db.from("businesses").select("name, notify_email").eq("id", businessId).single();
  const replyTo = await ownerEmail(businessId, b?.notify_email);
  const ok = await sendEmail({
    senderEmail: (await customSender(businessId)) ?? "newsletter",
    to: payload.to,
    subject: payload.subject || `Messaggio da ${b?.name ?? ""}`,
    html: `<div style="font-family:system-ui,sans-serif;color:#0F1730;max-width:600px;line-height:1.55;font-size:16px">${markdownToHtml(payload.text)}</div>`,
    senderName: b?.name,
    replyTo: replyTo ? { email: replyTo, name: b?.name } : undefined,
  });
  if (!ok) throw new Error("Email non configurata: mancano le chiavi Brevo");
  return { to: payload.to };
}
