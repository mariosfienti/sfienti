import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Notifiche push sul telefono del titolare (Clarillo aggiunto alla schermata Home) e sul computer.
 * Chiavi VAPID su Coolify: NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:...).
 * Senza chiavi non fa nulla: l'email del mattino resta il riepilogo di tutto.
 */

export type PushKind = "approvazioni" | "contatti" | "appuntamenti" | "preventivi" | "prova";
export const PUSH_KINDS: { key: Exclude<PushKind, "prova">; label: string; esempio: string }[] = [
  { key: "approvazioni", label: "Cose da approvare", esempio: "«Il preventivo per Luca è pronto. Lo mando?»" },
  { key: "contatti", label: "Clienti nuovi", esempio: "«Nuovo contatto su WhatsApp: Giulia»" },
  { key: "appuntamenti", label: "Appuntamenti presi o annullati dai clienti", esempio: "«Sabato 11:30, Giulia: colore e piega»" },
  { key: "preventivi", label: "Preventivi accettati", esempio: "«Luca ha accettato il preventivo n. 12»" },
];

export type PushMessage = { title: string; body: string; url?: string; tag?: string };

export const pushConfigured = () =>
  !!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && !!process.env.VAPID_PRIVATE_KEY;

let ready = false;
function setup() {
  if (ready) return true;
  if (!pushConfigured()) return false;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:info@clarillo.com",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  ready = true;
  return true;
}

/** Testo della notifica: corto, perché il telefono taglia. */
export const clip = (s: string, n = 140) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

/**
 * Manda una notifica a tutti i dispositivi dell'attività, se il titolare vuole quel tipo.
 * Non lancia mai: una notifica persa non deve fermare il lavoro degli agenti.
 */
export async function notify(businessId: string, kind: PushKind, msg: PushMessage) {
  try {
    if (!setup()) return 0;
    const db = createAdminClient();
    if (kind !== "prova") {
      const { data: b } = await db.from("businesses").select("push_prefs").eq("id", businessId).maybeSingle();
      const prefs = (b?.push_prefs ?? {}) as Record<string, boolean>;
      if (prefs[kind] === false) return 0;
    }
    const { data: subs } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("business_id", businessId);
    if (!subs?.length) return 0;

    const payload = JSON.stringify({ title: clip(msg.title, 80), body: clip(msg.body), url: msg.url ?? "/dashboard", tag: msg.tag ?? kind });
    let sent = 0;
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24, urgency: "high" });
          sent++;
          await db.from("push_subscriptions").update({ last_used_at: new Date().toISOString() }).eq("id", s.id);
        } catch (e: any) {
          // 404/410: il dispositivo ha tolto il permesso o l'app: l'iscrizione non vale più.
          if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("push_subscriptions").delete().eq("id", s.id);
          else console.error("push", businessId, e?.statusCode ?? e);
        }
      }),
    );
    return sent;
  } catch (e) {
    console.error("push", businessId, e);
    return 0;
  }
}

/**
 * Dopo una nuova cosa da approvare. Tutte con lo stesso tag: sul telefono resta una sola notifica,
 * aggiornata con il conteggio, invece di dieci di fila quando il giro del mattino ne prepara tante.
 */
export async function notifyApproval(businessId: string, title: string) {
  try {
    const db = createAdminClient();
    const { count } = await db.from("pending_actions").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("status", "pending");
    const n = count ?? 1;
    return await notify(businessId, "approvazioni", {
      title: n > 1 ? `${n} cose da approvare` : "Una cosa da approvare",
      body: title,
      url: "/approvare",
      tag: "approvazioni",
    });
  } catch (e) {
    console.error("push approvazione", e);
    return 0;
  }
}

/** Per chiamarla subito dopo un insert senza aspettarla e senza rischiare eccezioni. */
export function notifyApprovalLater(businessId: string, title: string) {
  void notifyApproval(businessId, title);
}
