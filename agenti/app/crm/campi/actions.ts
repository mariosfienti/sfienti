"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { FIELD_TYPES, fieldKey, readFields, type CustomField } from "@/lib/crm-fields";

export async function addField(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const label = String(formData.get("label") ?? "").trim().slice(0, 40);
  const type = String(formData.get("type")) as CustomField["type"];
  if (!label || !FIELD_TYPES.some((t) => t.id === type)) redirect("/crm/campi?errore=" + encodeURIComponent("Scrivi un nome e scegli il tipo"));
  const fields = readFields(business.custom_fields);
  const key = fieldKey(label);
  if (fields.some((f) => f.key === key)) redirect("/crm/campi?errore=" + encodeURIComponent("Esiste già un campo con questo nome"));
  if (fields.length >= 20) redirect("/crm/campi?errore=" + encodeURIComponent("Massimo 20 campi"));
  const { error } = await supabase.from("businesses").update({ custom_fields: [...fields, { key, label, type }] }).eq("id", business.id);
  if (error) throw error;
  revalidatePath("/crm/campi");
}

/** Toglie il campo dalla scheda. I valori già salvati restano nei contatti, nascosti. */
export async function removeField(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const key = String(formData.get("key"));
  const fields = readFields(business.custom_fields).filter((f) => f.key !== key);
  const { error } = await supabase.from("businesses").update({ custom_fields: fields }).eq("id", business.id);
  if (error) throw error;
  revalidatePath("/crm/campi");
}
