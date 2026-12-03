"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendCampaign } from "@/lib/campaigns";
import { isStage } from "@/app/crm/stages";

function fields(formData: FormData) {
  const subject = String(formData.get("subject") ?? "").trim().slice(0, 200);
  const body = String(formData.get("body") ?? "").trim().slice(0, 20000);
  const stages = formData.getAll("stages").map(String).filter(isStage);
  return { subject, body, stages };
}

export async function newCampaign(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const f = fields(formData);
  if (!f.subject || !f.body) redirect("/email?errore=" + encodeURIComponent("Scrivi oggetto e testo"));
  const { data, error } = await supabase
    .from("email_campaigns")
    .insert({ business_id: business.id, ...f })
    .select("id")
    .single();
  if (error) redirect("/email?errore=" + encodeURIComponent(error.message));
  revalidatePath("/email");
  redirect(`/email/${data.id}`);
}

export async function saveCampaign(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const id = String(formData.get("id"));
  const f = fields(formData);
  if (!f.subject || !f.body) redirect(`/email/${id}?errore=` + encodeURIComponent("Scrivi oggetto e testo"));
  const { error } = await supabase.from("email_campaigns").update(f).eq("id", id).eq("business_id", business.id).eq("status", "bozza");
  if (error) redirect(`/email/${id}?errore=` + encodeURIComponent(error.message));
  revalidatePath(`/email/${id}`);
  redirect(`/email/${id}?salvato=1`);
}

/** "Invia ora": il titolare ha deciso. Chiude anche l'eventuale proposta del Manager per la stessa newsletter. */
export async function sendCampaignNow(formData: FormData) {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  const id = String(formData.get("id"));
  let r;
  try {
    r = await sendCampaign(business.id, id);
  } catch (e) {
    redirect(`/email/${id}?errore=` + encodeURIComponent(e instanceof Error ? e.message : "Invio non riuscito"));
  }
  await createAdminClient()
    .from("pending_actions")
    .update({ status: "done", result: r, decided_at: new Date().toISOString() })
    .eq("business_id", business.id)
    .eq("status", "pending")
    .eq("payload->>campaign_id", id);
  revalidatePath("/email");
  revalidatePath("/dashboard");
  redirect(`/email/${id}?inviata=1`);
}

export async function deleteCampaign(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const id = String(formData.get("id"));
  await supabase.from("email_campaigns").delete().eq("id", id).eq("business_id", business.id).eq("status", "bozza");
  await createAdminClient()
    .from("pending_actions")
    .update({ status: "rejected", decided_at: new Date().toISOString() })
    .eq("business_id", business.id)
    .eq("status", "pending")
    .eq("payload->>campaign_id", id);
  revalidatePath("/email");
  redirect("/email");
}
