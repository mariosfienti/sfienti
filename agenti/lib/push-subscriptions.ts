import { createAdminClient } from "@/lib/supabase/admin";

export type SubInput = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

/** Controllo leggero: l'endpoint deve essere https e le chiavi presenti, niente valori enormi. */
export function validSubscription(s: SubInput | null | undefined): s is { endpoint: string; keys: { p256dh: string; auth: string } } {
  if (!s?.endpoint || !s.keys?.p256dh || !s.keys?.auth) return false;
  if (s.endpoint.length > 1000 || s.keys.p256dh.length > 200 || s.keys.auth.length > 100) return false;
  try {
    return new URL(s.endpoint).protocol === "https:";
  } catch {
    return false;
  }
}

/** Salva (o sposta) l'iscrizione di un dispositivo. Lo stesso endpoint appartiene a un solo utente e attività. */
export async function saveSubscription(businessId: string, userId: string, sub: SubInput, device?: string) {
  if (!validSubscription(sub)) throw new Error("Iscrizione alle notifiche non valida");
  const db = createAdminClient();
  const { error } = await db.from("push_subscriptions").upsert(
    { business_id: businessId, user_id: userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, device: device?.slice(0, 40) ?? null },
    { onConflict: "endpoint" },
  );
  if (error) throw error;
}

export async function deleteSubscription(userId: string, endpoint: string) {
  const db = createAdminClient();
  await db.from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", userId);
}
