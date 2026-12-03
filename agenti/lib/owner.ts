import { createAdminClient } from "@/lib/supabase/admin";

/** Email a cui scrivere al titolare: quella scelta in Agenda, altrimenti quella di chi ha creato l'attività. */
export async function ownerEmail(businessId: string, notifyEmail?: string | null) {
  if (notifyEmail) return notifyEmail;
  const db = createAdminClient();
  const { data: owner } = await db
    .from("business_members")
    .select("user_id")
    .eq("business_id", businessId)
    .eq("role", "owner")
    .limit(1)
    .maybeSingle();
  if (!owner) return null;
  const { data } = await db.auth.admin.getUserById(owner.user_id);
  return data.user?.email ?? null;
}
