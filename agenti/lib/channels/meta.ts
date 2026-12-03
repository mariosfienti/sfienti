import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { decrypt } from "@/lib/crypto";
import { GRAPH } from "./whatsapp";

/**
 * Facebook e Instagram dell'attività, tramite la stessa app Meta di WhatsApp.
 * Il titolare collega la sua Pagina Facebook (e l'account Instagram professionale collegato a quella pagina)
 * con Facebook Login for Business: salviamo cifrato il token della pagina, che non scade.
 */

export const appSecret = () => process.env.META_APP_SECRET || process.env.WHATSAPP_APP_SECRET || "";

export function verifyMetaSignature(rawBody: string, header: string | null) {
  const secret = appSecret();
  if (!header || !secret) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(header);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function graph<T = any>(path: string, token: string, init?: { method?: string; body?: Record<string, unknown> }): Promise<T> {
  const res = await fetch(`${GRAPH}/${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.error_user_msg ?? json?.error?.message ?? `Meta ${res.status}`);
  return json as T;
}

export type MetaCredentials = {
  pageId: string;
  pageToken: string;
  /** Token dell'utente (60 giorni): serve per le inserzioni, che non accettano il token della pagina. */
  userToken?: string;
  pageName?: string;
  igId?: string;
  igUsername?: string;
  adAccountId?: string;   // act_123...
};

/** Credenziali Meta di un'attività; errore chiaro se non ha collegato Facebook. */
export async function getMetaCredentials(businessId: string): Promise<MetaCredentials> {
  const db = createAdminClient();
  const { data } = await db
    .from("integrations")
    .select("status, secret, meta")
    .eq("business_id", businessId)
    .eq("provider", "meta")
    .maybeSingle();
  if (!data?.secret || data.status !== "connected") throw new Error("Facebook e Instagram non sono collegati: collegali dal Profilo");
  const { pageToken, userToken } = JSON.parse(decrypt(data.secret)) as { pageToken: string; userToken?: string };
  const m = (data.meta ?? {}) as Record<string, string | undefined>;
  if (!m.page_id || !pageToken) throw new Error("Pagina Facebook non scelta: completa il collegamento dal Profilo");
  return { pageId: m.page_id, pageToken, userToken, pageName: m.page_name, igId: m.ig_id, igUsername: m.ig_username, adAccountId: m.ad_account_id };
}

// ───────────── Webhook ─────────────

export type SocialChannel = "instagram" | "messenger";

export type MetaEvent =
  | { kind: "message"; channel: SocialChannel; accountId: string; senderId: string; text: string; mid: string }
  | { kind: "comment"; channel: "instagram" | "facebook"; accountId: string; commentId: string; text: string; authorId: string; authorName?: string; postId?: string };

/**
 * Estrae messaggi e commenti nuovi dal corpo del webhook di Meta (oggetti "page" e "instagram").
 * Ignora le copie dei messaggi mandati dalla pagina stessa (echo), i messaggi senza testo
 * e i commenti scritti dalla pagina o dall'account dell'attività.
 */
export function parseMetaWebhook(body: any): MetaEvent[] {
  const out: MetaEvent[] = [];
  const object = body?.object;
  if (object !== "page" && object !== "instagram") return out;
  const channel: SocialChannel = object === "instagram" ? "instagram" : "messenger";

  for (const entry of Array.isArray(body.entry) ? body.entry : []) {
    const accountId = String(entry?.id ?? "");
    if (!accountId) continue;

    for (const m of Array.isArray(entry.messaging) ? entry.messaging : []) {
      const text = m?.message?.text;
      if (!text || m.message.is_echo || !m.sender?.id || m.sender.id === accountId) continue;
      out.push({ kind: "message", channel, accountId, senderId: String(m.sender.id), text: String(text), mid: String(m.message.mid ?? "") });
    }

    for (const ch of Array.isArray(entry.changes) ? entry.changes : []) {
      const v = ch?.value ?? {};
      if (object === "page" && ch.field === "feed" && v.item === "comment" && v.verb === "add" && v.message) {
        if (!v.from?.id || String(v.from.id) === accountId) continue;
        out.push({ kind: "comment", channel: "facebook", accountId, commentId: String(v.comment_id), text: String(v.message), authorId: String(v.from.id), authorName: v.from.name, postId: v.post_id });
      }
      if (object === "instagram" && ch.field === "comments" && v.id && v.text) {
        if (!v.from?.id || String(v.from.id) === accountId) continue;
        out.push({ kind: "comment", channel: "instagram", accountId, commentId: String(v.id), text: String(v.text), authorId: String(v.from.id), authorName: v.from.username, postId: v.media?.id });
      }
    }
  }
  return out;
}

// ───────────── Messaggi e commenti ─────────────

/** Risposta in Messenger o Instagram Direct (entro 24 ore dall'ultimo messaggio del cliente). */
export function sendSocialMessage(creds: MetaCredentials, recipientId: string, text: string) {
  return graph(`${creds.pageId}/messages`, creds.pageToken, {
    method: "POST",
    body: { recipient: { id: recipientId }, messaging_type: "RESPONSE", message: { text: text.slice(0, 1000) } },
  });
}

/** Nome del cliente, se Meta lo concede (serve solo per riconoscerlo nel CRM). */
export async function socialProfileName(creds: MetaCredentials, channel: SocialChannel, userId: string) {
  try {
    if (channel === "messenger") {
      const p = await graph<{ first_name?: string; last_name?: string }>(`${userId}?fields=first_name,last_name`, creds.pageToken);
      return [p.first_name, p.last_name].filter(Boolean).join(" ") || null;
    }
    const p = await graph<{ name?: string; username?: string }>(`${userId}?fields=name,username`, creds.pageToken);
    return p.name || (p.username ? `@${p.username}` : null);
  } catch {
    return null;
  }
}

export function replyToComment(creds: MetaCredentials, channel: "instagram" | "facebook", commentId: string, text: string) {
  return channel === "instagram"
    ? graph(`${commentId}/replies`, creds.pageToken, { method: "POST", body: { message: text } })
    : graph(`${commentId}/comments`, creds.pageToken, { method: "POST", body: { message: text } });
}

// ───────────── Pubblicazione ─────────────

export async function publishFacebook(creds: MetaCredentials, text: string, imageUrl?: string | null): Promise<string> {
  const r = imageUrl
    ? await graph<{ id: string; post_id?: string }>(`${creds.pageId}/photos`, creds.pageToken, { method: "POST", body: { url: imageUrl, caption: text } })
    : await graph<{ id: string; post_id?: string }>(`${creds.pageId}/feed`, creds.pageToken, { method: "POST", body: { message: text } });
  return r.post_id ?? r.id;
}

/** Instagram vuole sempre un'immagine: prima si crea il contenitore, poi lo si pubblica quando è pronto. */
export async function publishInstagram(creds: MetaCredentials, text: string, imageUrl: string) {
  if (!creds.igId) throw new Error("Nessun account Instagram professionale collegato alla pagina");
  const { id: creation } = await graph<{ id: string }>(`${creds.igId}/media`, creds.pageToken, {
    method: "POST",
    body: { image_url: imageUrl, caption: text.slice(0, 2200) },
  });
  for (let i = 0; i < 10; i++) {
    const s = await graph<{ status_code?: string }>(`${creation}?fields=status_code`, creds.pageToken);
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error("Instagram non ha accettato l'immagine");
    await new Promise((r) => setTimeout(r, 1500));
  }
  const { id } = await graph<{ id: string }>(`${creds.igId}/media_publish`, creds.pageToken, { method: "POST", body: { creation_id: creation } });
  return id;
}
