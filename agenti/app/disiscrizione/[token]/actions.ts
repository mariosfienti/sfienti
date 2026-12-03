"use server";

import { revalidatePath } from "next/cache";
import { unsubscribe } from "@/lib/unsubscribe";

export async function confirmUnsubscribe(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  await unsubscribe(token);
  revalidatePath(`/disiscrizione/${token}`);
}
