"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { ALL_FIELDS, COLUMN_FIELDS } from "./fields";

const MAX_LEN = 4000;

export async function saveProfile(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");

  const values = Object.fromEntries(
    ALL_FIELDS.map((id) => [id, String(formData.get(id) ?? "").trim().slice(0, MAX_LEN)]),
  ) as Record<string, string>;
  if (!values.name) redirect("/profilo?errore=nome");

  // Le colonne servono a liste e filtri; il profilo completo è quello che leggono gli agenti.
  // Le chiavi già presenti nel profilo e non mostrate qui restano intatte.
  const { error } = await supabase
    .from("businesses")
    .update({
      ...Object.fromEntries(COLUMN_FIELDS.map((k) => [k, values[k] || null])),
      name: values.name,
      profile: { ...(business.profile ?? {}), ...values },
    })
    .eq("id", business.id);
  if (error) throw error;

  revalidatePath("/profilo");
  revalidatePath("/dashboard");
  redirect("/profilo?salvato=1");
}
