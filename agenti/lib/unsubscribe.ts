import { createAdminClient } from "@/lib/supabase/admin";

export const isUnsubscribeToken = (t: string) => /^[0-9a-f]{32}$/.test(t);

/** Disiscrive dalle newsletter il contatto con quel token. Restituisce il nome dell'attività. */
export async function unsubscribe(token: string) {
  if (!isUnsubscribeToken(token)) return null;
  const db = createAdminClient();
  const { data } = await db
    .from("contacts")
    .update({ unsubscribed_at: new Date().toISOString(), marketing_consent: false })
    .eq("unsubscribe_token", token)
    .select("businesses(name)")
    .maybeSingle();
  if (!data) return null;
  return (data.businesses as unknown as { name: string } | null)?.name ?? "";
}

export async function unsubscribeInfo(token: string) {
  if (!isUnsubscribeToken(token)) return null;
  const db = createAdminClient();
  const { data } = await db
    .from("contacts")
    .select("unsubscribed_at, businesses(name)")
    .eq("unsubscribe_token", token)
    .maybeSingle();
  if (!data) return null;
  return { business: (data.businesses as unknown as { name: string } | null)?.name ?? "", done: !!data.unsubscribed_at };
}
