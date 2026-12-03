"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { cleanItems, createQuote, proposeSendQuote } from "@/lib/quotes";
import { executeAction } from "@/lib/agent/actions";

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

export async function newQuote(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  let contactId = text(formData, "contact_id");
  if (contactId) {
    const { data } = await supabase.from("contacts").select("id").eq("id", contactId).eq("business_id", business.id).maybeSingle();
    contactId = data?.id ?? null;
  }
  const q = await createQuote({ businessId: business.id, title: text(formData, "title") ?? "Preventivo", items: [], contactId });
  redirect(`/preventivi/${q.id}`);
}

/** Salva voci e dati del preventivo. Le righe arrivano come descrizione_N, quantita_N, prezzo_N. */
export async function saveQuote(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const id = String(formData.get("id"));
  const rows: unknown[] = [];
  for (let i = 0; i < 60; i++) {
    if (!formData.has(`descrizione_${i}`)) break;
    rows.push({
      descrizione: formData.get(`descrizione_${i}`),
      quantita: String(formData.get(`quantita_${i}`) ?? "").replace(",", "."),
      prezzo: String(formData.get(`prezzo_${i}`) ?? "").replace(/\./g, "").replace(",", "."),
    });
  }
  const vat = Number(formData.get("vat_rate"));
  // Il cliente deve essere di questa attività (verificato con il client dell'utente, quindi con le RLS).
  let contactId = text(formData, "contact_id");
  if (contactId) {
    const { data } = await supabase.from("contacts").select("id").eq("id", contactId).eq("business_id", business.id).maybeSingle();
    contactId = data?.id ?? null;
  }
  const { error } = await supabase
    .from("quotes")
    .update({
      title: text(formData, "title") ?? "Preventivo",
      items: cleanItems(rows),
      notes: text(formData, "notes"),
      valid_until: text(formData, "valid_until"),
      vat_rate: [4, 5, 10, 22].includes(vat) ? vat : 22,
      contact_id: contactId,
    })
    .eq("id", id)
    .eq("business_id", business.id);
  if (error) redirect(`/preventivi/${id}?errore=${encodeURIComponent(error.message)}`);
  revalidatePath(`/preventivi/${id}`);
  redirect(`/preventivi/${id}?salvato=1`);
}

/** "Manda su WhatsApp": il titolare ha deciso, quindi l'azione parte subito. */
export async function sendQuote(formData: FormData) {
  const { business } = await getSession();
  if (!business) redirect("/auth/login");
  const id = String(formData.get("id"));
  const r = await proposeSendQuote(business.id, id, true);
  if (!r.ok) redirect(`/preventivi/${id}?errore=${encodeURIComponent(r.reason)}`);
  try {
    await executeAction(r.actionId);
  } catch (e) {
    redirect(`/preventivi/${id}?errore=${encodeURIComponent(e instanceof Error ? e.message : "Invio non riuscito")}`);
  }
  revalidatePath("/preventivi");
  redirect(`/preventivi/${id}?inviato=1`);
}

export async function setQuoteStatus(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  if (!["bozza", "inviato", "accettato", "rifiutato"].includes(status)) return;
  await supabase.from("quotes").update({ status }).eq("id", id).eq("business_id", business.id);
  revalidatePath(`/preventivi/${id}`);
}

export async function deleteQuote(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  await supabase.from("quotes").delete().eq("id", String(formData.get("id"))).eq("business_id", business.id);
  revalidatePath("/preventivi");
  redirect("/preventivi");
}
