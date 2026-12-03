"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { deleteImage, generateImage, isImageFormat } from "@/lib/images";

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
