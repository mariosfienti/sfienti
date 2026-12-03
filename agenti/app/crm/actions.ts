"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { isStage } from "./stages";
import { normalizePhone } from "@/lib/phone";
import { coerce, readFields } from "@/lib/crm-fields";
import { proposeReviewRequest } from "@/lib/agent/reviews";

// Tutte le scritture usano il client dell'utente: le RLS garantiscono
// che si possano toccare solo i contatti della propria attività.

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

export async function createContact(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");

  const phone = text(formData, "phone");
  const { data, error } = await supabase
    .from("contacts")
    .insert({
      business_id: business.id,
      name: text(formData, "name"),
      phone: phone ? normalizePhone(phone) : null,
      email: text(formData, "email"),
      notes: text(formData, "notes"),
      source: "manuale",
    })
    .select("id")
    .single();
  if (error) {
    const msg = error.code === "23505" ? "Esiste già un contatto con questo numero" : error.message;
    redirect(`/crm?errore=${encodeURIComponent(msg)}`);
  }
  revalidatePath("/crm");
  redirect(`/crm/${data.id}`);
}

export async function updateContact(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");

  const id = String(formData.get("id"));
  const stage = formData.get("stage");
  const followUp = text(formData, "next_follow_up_at");

  // Campi personalizzati: si parte dai valori salvati, così quelli di campi tolti non si perdono.
  const fields = readFields(business.custom_fields);
  const { data: prev } = await supabase.from("contacts").select("custom, marketing_consent, unsubscribed_at").eq("id", id).eq("business_id", business.id).maybeSingle();
  const custom: Record<string, unknown> = { ...(prev?.custom ?? {}) };
  for (const f of fields) {
    custom[f.key] = f.type === "si_no" ? formData.get(`custom_${f.key}`) === "on" : coerce(f.type, String(formData.get(`custom_${f.key}`) ?? ""));
  }

  const { error } = await supabase
    .from("contacts")
    .update({
      name: text(formData, "name"),
      email: text(formData, "email"),
      notes: text(formData, "notes"),
      ...(isStage(stage) ? { stage } : {}),
      // Solo il giorno: mezzogiorno UTC evita che il fuso orario lo sposti al giorno prima o dopo.
      next_follow_up_at: followUp ? `${followUp}T12:00:00Z` : null,
      custom,
      ...marketingUpdate(prev, formData.get("marketing_consent") === "on"),
    })
    .eq("id", id)
    .eq("business_id", business.id);
  if (error) throw error;
  if (stage === "vinto") await proposeReviewRequest(business.id, id);
  revalidatePath("/crm");
  revalidatePath(`/crm/${id}`);
}

/**
 * Consenso alle newsletter dichiarato dal titolare. Chi si è disiscritto da solo
 * non può essere reiscritto da qui: deve richiederlo lui (per esempio dal modulo di una landing).
 */
function marketingUpdate(prev: { marketing_consent: boolean; unsubscribed_at: string | null } | null, wanted: boolean) {
  if (!prev || prev.unsubscribed_at || prev.marketing_consent === wanted) return {};
  return { marketing_consent: wanted, marketing_consent_at: wanted ? new Date().toISOString() : null };
}

/** Cambio fase veloce dalla lista. */
export async function setStage(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");

  const id = String(formData.get("id"));
  const stage = formData.get("stage");
  if (!isStage(stage)) return;
  const { error } = await supabase.from("contacts").update({ stage }).eq("id", id);
  if (error) throw error;
  // Cliente soddisfatto: Clarillo prepara la richiesta di recensione (se c'è il link nel Profilo).
  if (stage === "vinto") await proposeReviewRequest(business.id, id);
  revalidatePath("/crm");
}

export async function deleteContact(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");

  const { error } = await supabase.from("contacts").delete().eq("id", String(formData.get("id")));
  if (error) throw error;
  revalidatePath("/crm");
  redirect("/crm");
}
