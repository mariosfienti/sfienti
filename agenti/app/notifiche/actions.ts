"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/supabase/server";
import { deleteSubscription, saveSubscription, type SubInput } from "@/lib/push-subscriptions";
import { notify, PUSH_KINDS } from "@/lib/push";

export async function subscribePush(sub: SubInput, device: string) {
  const { user, business } = await getSession();
  if (!user || !business) throw new Error("Non autorizzato");
  await saveSubscription(business.id, user.id, sub, device);
  revalidatePath("/notifiche");
  return { ok: true };
}

export async function unsubscribePush(endpoint: string) {
  const { user } = await getSession();
  if (!user) throw new Error("Non autorizzato");
  await deleteSubscription(user.id, endpoint);
  revalidatePath("/notifiche");
  return { ok: true };
}

export async function testPush() {
  const { business } = await getSession();
  if (!business) throw new Error("Non autorizzato");
  const n = await notify(business.id, "prova", { title: "Le notifiche funzionano", body: "Qui ti avviseremo quando c'è qualcosa da approvare.", url: "/approvare", tag: "prova" });
  return { sent: n };
}

export async function savePushPrefs(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) throw new Error("Non autorizzato");
  const prefs = Object.fromEntries(PUSH_KINDS.map((k) => [k.key, formData.get(k.key) === "on"]));
  const { error } = await supabase.from("businesses").update({ push_prefs: prefs }).eq("id", business.id);
  if (error) throw error;
  revalidatePath("/notifiche");
}

export async function removeDevice(formData: FormData) {
  const { user } = await getSession();
  if (!user) throw new Error("Non autorizzato");
  await deleteSubscription(user.id, String(formData.get("endpoint") ?? ""));
  revalidatePath("/notifiche");
}
