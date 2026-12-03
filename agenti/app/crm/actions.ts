"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { isStage } from "./stages";
import { proposeReviewRequest } from "@/lib/agent/reviews";

// Tutte le scritture usano il client dell'utente: le RLS garantiscono
// che si possano toccare solo i contatti della propria attività.

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

/** Normalizza un numero italiano nel formato usato da WhatsApp: 393331234567. */
function normalizePhone(raw: string) {
  let p = raw.replace(/[^\d+]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  else if (p.startsWith("00")) p = p.slice(2);
  else if (p.startsWith("3") && p.length === 10) p = "39" + p; // cellulare italiano senza prefisso
  return p;
}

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

  const { error } = await supabase
    .from("contacts")
    .update({
      name: text(formData, "name"),
      email: text(formData, "email"),
      notes: text(formData, "notes"),
      ...(isStage(stage) ? { stage } : {}),
      // Solo il giorno: mezzogiorno UTC evita che il fuso orario lo sposti al giorno prima o dopo.
      next_follow_up_at: followUp ? `${followUp}T12:00:00Z` : null,
    })
    .eq("id", id);
  if (error) throw error;
  if (stage === "vinto") await proposeReviewRequest(business.id, id);
  revalidatePath("/crm");
  revalidatePath(`/crm/${id}`);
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
