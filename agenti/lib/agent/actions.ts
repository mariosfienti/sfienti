import { createAdminClient } from "@/lib/supabase/admin";
import { sendTemplate, sendText } from "@/lib/channels/whatsapp";
import { getCredentials } from "@/lib/channels/whatsapp-accounts";
import { sendCampaign, sendSingleEmail } from "@/lib/campaigns";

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
      case "publish_post":
        // TODO: Meta Graph API (Instagram/Facebook) o API del CMS collegato
        throw new Error("Pubblicazione social non ancora collegata");
      case "launch_campaign":
        // TODO: Meta Marketing API / Google Ads API. Il budget va confermato due volte.
        throw new Error("Campagne non ancora collegate");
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
