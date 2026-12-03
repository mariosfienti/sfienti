import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import { spendCredits } from "@/lib/credits";
import { getMetaCredentials, sendSocialMessage, socialProfileName, type MetaEvent, type SocialChannel } from "@/lib/channels/meta";
import { runAgent } from "./orchestrator";
import { notifyApprovalLater } from "@/lib/push";
import { notify } from "@/lib/push";

const client = new Anthropic();

/** Salva nello storico una risposta mandata davvero su Instagram o Messenger. */
export async function recordOutgoingSocial(businessId: string, channel: SocialChannel, to: string, text: string) {
  const db = createAdminClient();
  const { data: conv } = await db.from("conversations").select("id").eq("business_id", businessId).eq("channel", channel).eq("external_id", to).maybeSingle();
  if (conv) await db.from("messages").insert({ conversation_id: conv.id, role: "assistant", content: text });
}

/** Messaggio in arrivo da Instagram Direct o Messenger: scheda, conversazione, risposta dell'agente. */
export async function handleSocialMessage(ev: Extract<MetaEvent, { kind: "message" }>) {
  const db = createAdminClient();
  const col = ev.channel === "instagram" ? "instagram_account_id" : "meta_page_id";
  const { data: business } = await db.from("businesses").select("id, auto_reply").eq(col, ev.accountId).maybeSingle();
  if (!business) return;
  const creds = await getMetaCredentials(business.id);

  const idCol = ev.channel === "instagram" ? "ig_user_id" : "fb_user_id";
  let { data: contact } = await db.from("contacts").select("id").eq("business_id", business.id).eq(idCol, ev.senderId).maybeSingle();
  if (!contact) {
    const name = await socialProfileName(creds, ev.channel, ev.senderId);
    const { data, error } = await db
      .from("contacts")
      .upsert({ business_id: business.id, [idCol]: ev.senderId, name, source: ev.channel }, { onConflict: `business_id,${idCol}`, ignoreDuplicates: false })
      .select("id")
      .single();
    if (error) throw error;
    contact = data;
    void notify(business.id, "contatti", { title: `Nuovo contatto su ${ev.channel === "instagram" ? "Instagram" : "Messenger"}${name ? `: ${name}` : ""}`, body: ev.text, url: "/crm" });
  }

  const { data: conv, error: e2 } = await db
    .from("conversations")
    .upsert({ business_id: business.id, channel: ev.channel, external_id: ev.senderId, contact_id: contact.id }, { onConflict: "business_id,channel,external_id" })
    .select("id")
    .single();
  if (e2) throw e2;

  const reply = await runAgent({
    businessId: business.id, conversationId: conv.id, mode: "customer", text: ev.text,
    contactId: contact.id, channel: ev.channel, persistReply: false,
  });
  if (!reply) return;

  if (business.auto_reply) {
    await sendSocialMessage(creds, ev.senderId, reply);
    await recordOutgoingSocial(business.id, ev.channel, ev.senderId, reply);
  } else {
    const { data: c } = await db.from("contacts").select("name").eq("id", contact.id).single();
    await db.from("pending_actions").insert({
      business_id: business.id,
      agent: ev.channel === "instagram" ? "instagram_reply" : "messenger_reply",
      type: "send_social",
      title: `Rispondi su ${ev.channel === "instagram" ? "Instagram" : "Messenger"} a ${c?.name ?? "un cliente"}`,
      payload: { channel: ev.channel, to: ev.senderId, text: reply, contact_id: contact.id },
    });
    notifyApprovalLater(business.id, `Risposta pronta per ${c?.name ?? "un cliente"} su ${ev.channel === "instagram" ? "Instagram" : "Messenger"}.`);
  }
}

/**
 * Bozza di una risposta pubblica (commento social o recensione Google), con il tono dell'attività.
 * Restituisce null se è meglio non rispondere (spam, insulti, messaggi senza senso).
 */
export async function draftPublicReply(businessId: string, opts: { where: string; author?: string | null; text: string; rating?: number | null }) {
  const db = createAdminClient();
  const { data: b } = await db.from("businesses").select("name, sector, tone, profile").eq("id", businessId).single();
  await spendCredits(businessId, "customer_turn");
  const res = await client.messages.create({
    model: process.env.AGENT_MODEL_CUSTOMER ?? "claude-haiku-5-5",
    max_tokens: 400,
    system:
      `Scrivi risposte pubbliche per conto di un'attività italiana: ${b?.name ?? ""} (${b?.sector ?? ""}). Tono: ${b?.tone ?? "cordiale e professionale"}.\n` +
      `Profilo dell'attività (usa solo queste informazioni, non inventare prezzi o promesse): ${JSON.stringify(b?.profile ?? {}).slice(0, 4000)}\n` +
      "Regole: massimo 2-3 frasi; ringrazia; se è una critica riconoscila senza discutere e invita a scrivere in privato; " +
      "se chiede prezzi o dettagli personali invita a scrivere in privato o su WhatsApp. " +
      "Se il testo è spam, offensivo o non merita risposta, scrivi solo: SALTA. Scrivi solo il testo della risposta.",
    messages: [{
      role: "user",
      content: `${opts.where}${opts.rating ? ` (${opts.rating} stelle su 5)` : ""}${opts.author ? ` di ${opts.author}` : ""}:\n"""${opts.text.slice(0, 3000)}"""`,
    }],
  });
  const reply = res.content.filter((c): c is Anthropic.TextBlock => c.type === "text").map((c) => c.text).join("\n").trim();
  if (!reply || /^SALTA\b/i.test(reply)) return null;
  return reply;
}

/** Commento nuovo su Facebook o Instagram: prepara la risposta da approvare. */
export async function handleComment(ev: Extract<MetaEvent, { kind: "comment" }>) {
  const db = createAdminClient();
  const col = ev.channel === "instagram" ? "instagram_account_id" : "meta_page_id";
  const { data: business } = await db.from("businesses").select("id").eq(col, ev.accountId).maybeSingle();
  if (!business) return;
  const reply = await draftPublicReply(business.id, { where: `Commento su ${ev.channel === "instagram" ? "Instagram" : "Facebook"}`, author: ev.authorName, text: ev.text });
  if (!reply) return;
  await db.from("pending_actions").insert({
    business_id: business.id,
    agent: "comment_reply",
    type: "reply_comment",
    title: `Rispondi al commento di ${ev.authorName ?? "un utente"} su ${ev.channel === "instagram" ? "Instagram" : "Facebook"}`,
    payload: { channel: ev.channel, comment_id: ev.commentId, text: reply, original: ev.text.slice(0, 500), author: ev.authorName ?? null },
  });
  notifyApprovalLater(business.id, `Nuovo commento di ${ev.authorName ?? "un utente"}: la risposta è pronta.`);
}
