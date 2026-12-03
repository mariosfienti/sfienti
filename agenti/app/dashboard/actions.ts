"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { closeFollowUp, executeAction } from "@/lib/agent/actions";
import { disconnectWhatsapp } from "@/lib/channels/whatsapp-accounts";

/** "Sì, fallo" o "No": registra la decisione e, se approvata, esegue l'azione. */
export async function decideAction(formData: FormData) {
  const id = String(formData.get("id"));
  const approve = formData.get("decision") === "approve";
  const { business } = await getSession();
  if (!business) throw new Error("Non autorizzato");

  const db = createAdminClient();
  const { data, error } = await db
    .from("pending_actions")
    .update({ status: approve ? "approved" : "rejected", decided_at: new Date().toISOString() })
    .eq("id", id)
    .eq("business_id", business.id) // l'azione deve appartenere alla tua attività
    .eq("status", "pending")
    .select("id, agent, payload")
    .maybeSingle();
  if (error) throw error;

  if (data && !approve && data.agent === "follow_up" && data.payload?.contact_id) {
    await closeFollowUp(data.payload.contact_id, false);
  }

  if (data && approve) {
    try {
      await executeAction(id);
    } catch {
      // l'errore è già salvato nell'azione (status 'failed') e si vede in dashboard
    }
  }
  // Anche il contatore nel menu in basso, che sta in tutte le pagine.
  revalidatePath("/", "layout");
}

/** Accende o spegne la risposta automatica su WhatsApp. */
export async function setAutoReply(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) throw new Error("Non autorizzato");
  const { error } = await supabase
    .from("businesses")
    .update({ auto_reply: formData.get("value") === "on" })
    .eq("id", business.id);
  if (error) throw error;
  revalidatePath("/dashboard");
}

/** Scollega il numero WhatsApp dell'attività. */
export async function disconnectWhatsappAction() {
  const { business } = await getSession();
  if (!business) throw new Error("Non autorizzato");
  await disconnectWhatsapp(business.id);
  revalidatePath("/dashboard");
}
