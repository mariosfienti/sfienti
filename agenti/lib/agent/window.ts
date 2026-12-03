import { createAdminClient } from "@/lib/supabase/admin";
import { WINDOW_MS } from "@/lib/channels/whatsapp";

/**
 * WhatsApp permette testo libero solo entro 24 ore dall'ultimo messaggio del cliente.
 * Fuori da questa finestra serve un modello approvato da Meta.
 */
export async function isInWhatsappWindow(businessId: string, phone: string) {
  const db = createAdminClient();
  const { data: conv } = await db
    .from("conversations")
    .select("id")
    .eq("business_id", businessId)
    .eq("channel", "whatsapp")
    .eq("external_id", phone)
    .maybeSingle();
  if (!conv) return false;
  const { data: last } = await db
    .from("messages")
    .select("created_at")
    .eq("conversation_id", conv.id)
    .eq("role", "customer")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return !!last && Date.now() - new Date(last.created_at).getTime() < WINDOW_MS;
}
