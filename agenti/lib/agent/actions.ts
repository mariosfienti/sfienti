import { createAdminClient } from "@/lib/supabase/admin";
import { sendText } from "@/lib/channels/whatsapp";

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
 * Esegue un'azione che il titolare ha approvato. Ogni tipo chiama l'integrazione giusta.
 * Le integrazioni non ancora collegate lanciano un errore chiaro e l'azione va in 'failed'.
 */
export async function executeAction(actionId: string) {
  const db = createAdminClient();
  const { data: action, error } = await db
    .from("pending_actions")
    .select("*, businesses(whatsapp_phone_number_id)")
    .eq("id", actionId)
    .single();
  if (error) throw error;
  if (action.status !== "approved") throw new Error(`Azione in stato ${action.status}`);

  try {
    let result: unknown;
    switch (action.type) {
      case "send_whatsapp": {
        const phoneId = action.businesses?.whatsapp_phone_number_id;
        if (!phoneId) throw new Error("WhatsApp non collegato");
        if (!action.payload.to || !action.payload.text) throw new Error("Destinatario o testo mancanti");
        result = await sendText(phoneId, action.payload.to, action.payload.text);
        await recordOutgoingWhatsapp(action.business_id, action.payload.to, action.payload.text);
        break;
      }
      case "publish_post":
        // TODO: Meta Graph API (Instagram/Facebook) o API del CMS collegato
        throw new Error("Pubblicazione social non ancora collegata");
      case "launch_campaign":
        // TODO: Meta Marketing API / Google Ads API. Il budget va confermato due volte.
        throw new Error("Campagne non ancora collegate");
      case "send_email":
        // TODO: Gmail/Outlook via OAuth oppure un servizio transazionale
        throw new Error("Email non ancora collegata");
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
