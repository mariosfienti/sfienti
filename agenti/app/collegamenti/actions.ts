"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { chooseMetaPage, disconnectMeta } from "@/lib/channels/meta-accounts";
import { chooseGoogleLocation, disconnectGoogle } from "@/lib/channels/google";
import { checkEmailDomain, removeEmailDomain, startEmailDomain } from "@/lib/email-domain";

const fail = (e: unknown) => redirect("/collegamenti?errore=" + encodeURIComponent(e instanceof Error ? e.message : "Operazione non riuscita"));

export async function pickMetaPage(formData: FormData) {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  try {
    await chooseMetaPage(business.id, String(formData.get("page_id")), String(formData.get("ad_account_id") ?? "") || null);
  } catch (e) {
    fail(e);
  }
  revalidatePath("/collegamenti");
  redirect("/collegamenti?collegato=meta");
}

export async function unlinkMeta() {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  await disconnectMeta(business.id);
  revalidatePath("/collegamenti");
}

export async function pickGoogleLocation(formData: FormData) {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  try {
    await chooseGoogleLocation(business.id, String(formData.get("location")));
  } catch (e) {
    fail(e);
  }
  revalidatePath("/collegamenti");
  redirect("/collegamenti?collegato=google");
}

export async function unlinkGoogle() {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  await disconnectGoogle(business.id);
  revalidatePath("/collegamenti");
}

// ───────────── Newsletter dal dominio dell'attività ─────────────

export async function addEmailDomain(formData: FormData) {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  let connected = false;
  try {
    connected = (await startEmailDomain(business.id, String(formData.get("from") ?? ""))).connected;
  } catch (e) {
    fail(e);
  }
  revalidatePath("/collegamenti");
  redirect(connected ? "/collegamenti?collegato=email" : "/collegamenti#email");
}

export async function verifyEmailDomain() {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  let connected = false;
  try {
    connected = (await checkEmailDomain(business.id)).connected;
  } catch (e) {
    fail(e);
  }
  revalidatePath("/collegamenti");
  redirect(connected ? "/collegamenti?collegato=email" : "/collegamenti?verifica=1#email");
}

export async function unlinkEmailDomain() {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  await removeEmailDomain(business.id);
  revalidatePath("/collegamenti");
}
