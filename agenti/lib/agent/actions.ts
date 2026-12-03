import { createAdminClient } from "@/lib/supabase/admin";
import { sendTemplate, sendText } from "@/lib/channels/whatsapp";
import { getCredentials } from "@/lib/channels/whatsapp-accounts";
import { sendCampaign, sendSingleEmail } from "@/lib/campaigns";
import { getMetaCredentials, replyToComment, sendSocialMessage } from "@/lib/channels/meta";
import { replyGoogleReview } from "@/lib/channels/google";
import { publishContent } from "@/lib/publish";
import { launchMetaCampaign } from "@/lib/ads/meta-ads";
import { recordOutgoingSocial } from "./social";

/** Salva nello storico un messaggio WhatsApp effettivamente inviato a un cliente. */
export async function recordOutgoingWhatsapp(businessId: string, to: string, text: string) {
  const db = createAdminClient();
  const { data: conv } = await db
    .from("conversations")
    .select("id")
    .eq("business_id", businessId)
    .eq("channel", "whatsapp")
    .eq("external_id", to)
    .maybeSingle();
  if (conv) await db.from("messages").insert({ conversation_id: conv.id, role: "assistant", content: text });
}

/**
 * Dopo un follow-up inviato o rifiutato: toglie la data di ricontatto, così non viene
 * riproposto ogni giorno. Se inviato, un contatto "nuovo" passa a "contattato".
 */
export async function closeFollowUp(contactId: string, sent: boolean) {
  const db = createAdminClient();
  await db.from("contacts").update({ next_follow_up_at: null }).eq("id", contactId);
  if (sent) await db.from("contacts").update({ stage: "contattato" }).eq("id", contactId).eq("stage", "nuovo");
}

/**
 * Esegue un'azione che il titolare ha approvato. Ogni tipo chiama l'integrazione giusta.
 * Le integrazioni non ancora collegate lanciano un errore chiaro e l'azione va in 'failed'.
 */
export async function executeAction(actionId: string) {
  const db = createAdminClient();
  const { data: action, error } = await db
    .from("pending_actions")
    .select("*")
    .eq("id", actionId)
    .single();
  if (error) throw error;
  if (action.status !== "approved") throw new Error(`Azione in stato ${action.status}`);

  try {
    let result: unknown;
    switch (action.type) {
      case "send_whatsapp": {
        const creds = await getCredentials(action.business_id);
        const { to, text, template } = action.payload;
        if (!to || !text) throw new Error("Destinatario o testo mancanti");
        if (template) {
          result = await sendTemplate(creds, to, template.name, template.language, template.params ?? []);
          await recordOutgoingWhatsapp(action.business_id, to, `[modello ${template.name}]`);
        } else {
          result = await sendText(creds, to, text);
          await recordOutgoingWhatsapp(action.business_id, to, text);
        }
        if (action.agent === "follow_up" && action.payload.contact_id) {
          await closeFollowUp(action.payload.contact_id, true);
        }
        if (action.payload.quote_id) {
          await db.from("quotes").update({ status: "inviato" }).eq("id", action.payload.quote_id).eq("status", "bozza");
          if (action.payload.contact_id) {
            await db.from("contacts").update({ stage: "preventivo" }).eq("id", action.payload.contact_id).in("stage", ["nuovo", "contattato"]);
          }
        }
        break;
      }
      case "send_social": {
        const { channel, to, text } = action.payload;
        if (!to || !text || !["instagram", "messenger"].includes(channel)) throw new Error("Destinatario o testo mancanti");
        result = await sendSocialMessage(await getMetaCredentials(action.business_id), to, text);
        await recordOutgoingSocial(action.business_id, channel, to, text);
        break;
      }
      case "reply_comment": {
        const { channel, comment_id, text } = action.payload;
        if (!comment_id || !text || !["instagram", "facebook"].includes(channel)) throw new Error("Commento o testo mancanti");
        result = await replyToComment(await getMetaCredentials(action.business_id), channel, comment_id, text);
        break;
      }
      case "reply_review": {
        const { review_id, text } = action.payload;
        if (!review_id || !text) throw new Error("Recensione o testo mancanti");
        result = await replyGoogleReview(action.business_id, review_id, text);
        break;
      }
      case "publish_post": {
        if (!action.payload.content_id) throw new Error("Manca la bozza da pubblicare");
        result = await publishContent(action.business_id, action.payload.content_id, action.payload.channels);
        break;
      }
      case "launch_campaign": {
        // Il budget e la durata sono nel titolo approvato e salvati nella campagna: qui non si possono cambiare.
        if (!action.payload.ad_campaign_id) throw new Error("Campagna non preparata: chiedi al Manager di proporla di nuovo");
        result = await launchMetaCampaign(action.business_id, action.payload.ad_campaign_id);
        break;
      }
      case "send_email":
        result = action.payload.campaign_id
          ? await sendCampaign(action.business_id, action.payload.campaign_id)
          : await sendSingleEmail(action.business_id, action.payload);
        break;
      default:
        throw new Error(`Tipo di azione sconosciuto: ${action.type}`);
    }
    await db.from("pending_actions").update({ status: "done", result: result ?? null }).eq("id", actionId);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await db.from("pending_actions").update({ status: "failed", result: { error: message } }).eq("id", actionId);
    throw e;
  }
}
