"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { bookAppointment, SlotTakenError } from "@/lib/agent/agenda";

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

export async function createAppointment(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");

  const date = text(formData, "date"), time = text(formData, "time"), title = text(formData, "title");
  if (!date || !time || !title) redirect("/agenda?errore=" + encodeURIComponent("Servono giorno, ora e titolo"));

  // Il contatto scelto deve essere di questa attività: lo verifico con il client dell'utente (RLS).
  let contactId = text(formData, "contact_id");
  if (contactId) {
    const { data } = await supabase.from("contacts").select("id").eq("id", contactId).eq("business_id", business.id).maybeSingle();
    contactId = data?.id ?? null;
  }

  try {
    await bookAppointment({
      businessId: business.id,
      date: date!,
      time: time!,
      durationMinutes: Math.min(600, Math.max(10, Number(formData.get("duration")) || 60)),
      title: title!,
      contactId,
      location: text(formData, "location"),
      notes: text(formData, "notes"),
      createdBy: "titolare",
    });
  } catch (e) {
    const msg = e instanceof SlotTakenError || e instanceof Error ? e.message : "Errore";
    redirect("/agenda?errore=" + encodeURIComponent(msg));
  }
  revalidatePath("/agenda");
  redirect("/agenda?salvato=1");
}

export async function cancelAppointment(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const { error } = await supabase.from("appointments").update({ status: "annullato" }).eq("id", String(formData.get("id")));
  if (error) throw error;
  revalidatePath("/agenda");
}

export async function saveDigest(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const email = text(formData, "notify_email");
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect("/agenda?errore=" + encodeURIComponent("Email non valida"));
  const { error } = await supabase
    .from("businesses")
    .update({ notify_email: email, daily_digest: formData.get("daily_digest") === "on" })
    .eq("id", business.id);
  if (error) throw error;
  revalidatePath("/agenda");
  redirect("/agenda?salvato=1");
}

/** Nuovo link del calendario: quello vecchio smette di funzionare (se l'hai condiviso per sbaglio). */
export async function rotateCalendarToken() {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  const db = createAdminClient();
  await db.from("businesses").update({ calendar_token: crypto.randomBytes(18).toString("hex") }).eq("id", business.id);
  revalidatePath("/agenda");
}
