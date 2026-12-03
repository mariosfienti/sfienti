"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";

export async function setWeeklyReport(formData: FormData) {
  const { supabase, business } = await getSession();
  if (!business) redirect("/auth/login");
  await supabase.from("businesses").update({ weekly_report: formData.get("value") === "on" }).eq("id", business.id);
  revalidatePath("/numeri");
}
