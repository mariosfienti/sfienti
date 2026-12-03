import { createAdminClient } from "@/lib/supabase/admin";
import { isInWhatsappWindow } from "./window";
import { notifyApprovalLater } from "@/lib/push";

/**
 * Quando un cliente diventa "vinto", prepara la richiesta di recensione da approvare.
 * Una sola richiesta per contatto, e solo se nel profilo c'è il link alle recensioni.
 * Restituisce un motivo leggibile se non propone niente.
 */
export async function proposeReviewRequest(businessId: string, contactId: string): Promise<{ ok: true; actionId: string } | { ok: false; reason: string }> {
  const db = createAdminClient();
  const { data: contact } = await db
    .from("contacts")
    .select("id, business_id, name, phone, review_requested_at")
    .eq("id", contactId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (!contact) return { ok: false, reason: "Contatto non trovato" };
  if (!contact.phone) return { ok: false, reason: "Il contatto non ha un numero WhatsApp" };
  if (contact.review_requested_at) return { ok: false, reason: "Recensione già chiesta a questo contatto" };

  const { data: business } = await db.from("businesses").select("name, profile").eq("id", businessId).single();
  const link = String((business?.profile as Record<string, unknown>)?.review_link ?? "").trim();
  if (!link) return { ok: false, reason: "Manca il link per le recensioni nel Profilo" };

  const nome = contact.name?.split(" ")[0];
  const text =
    `${nome ? `Ciao ${nome}` : "Buongiorno"}, grazie per aver scelto ${business!.name}! ` +
    `Se ti sei trovato bene, ci aiuteresti con una recensione? Bastano 30 secondi: ${link}`;

  const inWindow = await isInWhatsappWindow(businessId, contact.phone);
  const templateName = process.env.WHATSAPP_REVIEW_TEMPLATE;
  const payload: Record<string, unknown> = { to: contact.phone, text, contact_id: contact.id };
  if (!inWindow) {
    if (!templateName) return { ok: false, reason: "Il cliente non scrive da più di 24 ore e manca il modello WhatsApp per le recensioni" };
    payload.template = {
      name: templateName,
      language: process.env.WHATSAPP_REVIEW_TEMPLATE_LANG ?? "it",
      params: [nome || "di nuovo", business!.name, link],
    };
    payload.text = `Modello WhatsApp "${templateName}" (il cliente non scrive da più di 24 ore): ${text}`;
  }

  const { data, error } = await db
    .from("pending_actions")
    .insert({
      business_id: businessId,
      agent: "reviews",
      type: "send_whatsapp",
      title: `Chiedi una recensione a ${contact.name || contact.phone}`,
      payload,
    })
    .select("id")
    .single();
  if (error) throw error;
  await db.from("contacts").update({ review_requested_at: new Date().toISOString() }).eq("id", contact.id);
  notifyApprovalLater(businessId, `${contact.name || contact.phone} è un cliente contento: chiedo una recensione su Google?`);
  return { ok: true, actionId: data.id };
}
