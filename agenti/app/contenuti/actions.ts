"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { deleteImage, generateImage, isImageFormat } from "@/lib/images";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeAction } from "@/lib/agent/actions";
import { PUBLISH_CHANNELS, type PublishChannel } from "@/lib/publish";

export type ImageState = { status: "idle" } | { status: "ok"; url: string } | { status: "error"; message: string };

export async function createImage(_: ImageState, formData: FormData): Promise<ImageState> {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  const prompt = String(formData.get("prompt") ?? "");
  const format = formData.get("format");
  try {
    const img = await generateImage(business.id, prompt, isImageFormat(format) ? format : "quadrato");
    revalidatePath("/contenuti");
    return { status: "ok", url: img.url };
  } catch (e) {
    return { status: "error", message: e instanceof Error ? e.message : "Generazione non riuscita" };
  }
}

export async function removeImage(formData: FormData) {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  await deleteImage(business.id, String(formData.get("id")));
  revalidatePath("/contenuti");
}

export async function removeDraft(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  await supabase.from("content_items").delete().eq("id", String(formData.get("id"))).eq("business_id", business.id);
  revalidatePath("/contenuti");
}

/** "Pubblica": il titolare ha deciso, quindi l'azione nasce già approvata e parte subito. */
export async function publishNow(formData: FormData) {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  const id = String(formData.get("id"));
  const channels = formData.getAll("channels").map(String).filter((c): c is PublishChannel => (PUBLISH_CHANNELS as readonly string[]).includes(c));
  if (!channels.length) redirect("/contenuti?errore=" + encodeURIComponent("Scegli almeno un canale"));
  const db = createAdminClient();
  const { data: item } = await db.from("content_items").select("id, body").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!item) redirect("/contenuti");
  const { data: action, error } = await db
    .from("pending_actions")
    .insert({
      business_id: business.id, agent: "social_planner", type: "publish_post", status: "approved", decided_at: new Date().toISOString(),
      title: `Pubblica "${(item.body as { title?: string }).title ?? "post"}" su ${channels.join(", ")}`,
      payload: { content_id: id, channels },
    })
    .select("id")
    .single();
  if (error) redirect("/contenuti?errore=" + encodeURIComponent(error.message));
  try {
    await executeAction(action.id);
  } catch (e) {
    redirect("/contenuti?errore=" + encodeURIComponent(e instanceof Error ? e.message : "Pubblicazione non riuscita"));
  }
  revalidatePath("/contenuti");
  redirect("/contenuti?pubblicato=1");
}
