"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { QUESTIONS } from "./questions";

export async function createBusiness(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const field = (k: string) => String(formData.get(k) ?? "").trim();
  const profile = Object.fromEntries(QUESTIONS.map((q) => [q.id, field(q.id)]));

  // L'attività si crea con il service role: le RLS non permettono insert dal client.
  const db = createAdminClient();
  const { data: existing } = await db.from("business_members").select("business_id").eq("user_id", user.id).maybeSingle();
  if (!existing) {
    const { data: business, error } = await db
      .from("businesses")
      .insert({ name: field("name"), sector: field("sector"), area: field("area"), tone: field("tone"), profile })
      .select("id")
      .single();
    if (error) throw error;
    await db.from("business_members").insert({ business_id: business.id, user_id: user.id, role: "owner" });
  }
  redirect("/dashboard");
}
