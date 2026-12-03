"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/supabase/server";
import { readFields } from "@/lib/crm-fields";
import { rowsFromCsv } from "@/lib/import-contacts";

export async function importContacts(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) redirect("/crm/importa?errore=" + encodeURIComponent("Scegli un file CSV"));
  if (file.size > 5_000_000) redirect("/crm/importa?errore=" + encodeURIComponent("File troppo grande (massimo 5 MB)"));
  if (/\.xlsx?$/i.test(file.name)) {
    redirect("/crm/importa?errore=" + encodeURIComponent("È un file Excel: aprilo e fai File → Salva con nome → CSV, poi carica quello"));
  }

  const { rows, ignored } = rowsFromCsv(await file.text(), readFields(business.custom_fields));
  if (!rows.length) redirect("/crm/importa?errore=" + encodeURIComponent("Non ho trovato contatti: serve almeno una colonna Nome, Telefono o Email"));

  // Chi ha il telefono: se esiste già non lo tocco. Chi non ce l'ha: lo aggiungo.
  const withPhone = rows.filter((r) => r.phone);
  const without = rows.filter((r) => !r.phone);
  const seen = new Set<string>();
  const unique = withPhone.filter((r) => (seen.has(r.phone!) ? false : (seen.add(r.phone!), true)));
  let added = 0;
  for (let i = 0; i < unique.length; i += 500) {
    const chunk = unique.slice(i, i + 500).map((r) => ({ ...r, business_id: business.id, source: "import" }));
    const { data, error } = await supabase.from("contacts").upsert(chunk, { onConflict: "business_id,phone", ignoreDuplicates: true }).select("id");
    if (error) redirect("/crm/importa?errore=" + encodeURIComponent(error.message));
    added += data?.length ?? 0;
  }
  for (let i = 0; i < without.length; i += 500) {
    const chunk = without.slice(i, i + 500).map((r) => ({ ...r, business_id: business.id, source: "import" }));
    const { data, error } = await supabase.from("contacts").insert(chunk).select("id");
    if (error) redirect("/crm/importa?errore=" + encodeURIComponent(error.message));
    added += data?.length ?? 0;
  }
  const skipped = rows.length - added + ignored;
  revalidatePath("/crm");
  redirect(`/crm/importa?fatto=${added}&saltati=${skipped}`);
}
