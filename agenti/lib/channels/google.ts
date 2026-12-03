import { createAdminClient } from "@/lib/supabase/admin";
import { decrypt, encrypt } from "@/lib/crypto";

/**
 * Scheda Google (Google Business Profile): recensioni e post.
 * Serve un progetto Google Cloud con le API di Business Profile abilitate (Google le concede su richiesta)
 * e un client OAuth (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).
 */
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://clarillo.com";
export const GOOGLE_REDIRECT = `${SITE}/api/google/callback`;
const V4 = "https://mybusiness.googleapis.com/v4";

export const googleConfigured = () => !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;

export function googleLoginUrl(state: string) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: GOOGLE_REDIRECT,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/business.manage",
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

async function tokenRequest(params: Record<string, string>) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID ?? "", client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "", ...params }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) throw new Error(json.error_description ?? json.error ?? `Google ${res.status}`);
  return json as { access_token: string; refresh_token?: string; expires_in: number };
}

async function gapi<T = any>(url: string, token: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message ?? `Google ${res.status}`);
  return json as T;
}

type LocationOption = { name: string; title: string; address?: string };

/** Ritorno dal login Google: salva il refresh token cifrato e le schede tra cui scegliere. */
export async function handleGoogleCallback(businessId: string, code: string) {
  if (!googleConfigured()) throw new Error("Collegamento Google non configurato");
  const t = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: GOOGLE_REDIRECT });
  if (!t.refresh_token) throw new Error("Google non ha concesso l'accesso permanente: riprova");

  const accounts = await gapi<{ accounts?: { name: string }[] }>("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", t.access_token);
  const locations: LocationOption[] = [];
  for (const a of accounts.accounts ?? []) {
    const l = await gapi<{ locations?: { name: string; title: string; storefrontAddress?: { addressLines?: string[]; locality?: string } }[] }>(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${a.name}/locations?readMask=name,title,storefrontAddress&pageSize=100`, t.access_token);
    for (const x of l.locations ?? []) {
      // Le API v4 (recensioni, post) vogliono il percorso completo accounts/…/locations/…
      locations.push({ name: `${a.name}/${x.name}`, title: x.title, address: [x.storefrontAddress?.addressLines?.join(" "), x.storefrontAddress?.locality].filter(Boolean).join(", ") });
    }
  }
  if (!locations.length) throw new Error("Questo account Google non gestisce nessuna scheda attività");

  const db = createAdminClient();
  const { error } = await db.from("integrations").upsert({
    business_id: businessId, provider: "google", status: "choose",
    secret: encrypt(JSON.stringify({ refreshToken: t.refresh_token })),
    meta: { locations }, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  if (locations.length === 1) await chooseGoogleLocation(businessId, locations[0].name);
}

export async function chooseGoogleLocation(businessId: string, location: string) {
  const db = createAdminClient();
  const { data: integ } = await db.from("integrations").select("meta").eq("business_id", businessId).eq("provider", "google").maybeSingle();
  const opts = ((integ?.meta ?? {}) as { locations?: LocationOption[] }).locations ?? [];
  const loc = opts.find((l) => l.name === location);
  if (!loc) throw new Error("Scheda non valida");
  const { data: taken } = await db.from("businesses").select("id").eq("google_location", location).neq("id", businessId).maybeSingle();
  if (taken) throw new Error("Questa scheda è già collegata a un'altra attività");
  await db.from("integrations").update({ status: "connected", meta: { locations: opts, location: loc.name, title: loc.title, address: loc.address }, updated_at: new Date().toISOString() })
    .eq("business_id", businessId).eq("provider", "google");
  await db.from("businesses").update({ google_location: location }).eq("id", businessId);
}

export async function disconnectGoogle(businessId: string) {
  const db = createAdminClient();
  await db.from("integrations").delete().eq("business_id", businessId).eq("provider", "google");
  await db.from("businesses").update({ google_location: null }).eq("id", businessId);
}

/** Token valido per un'ora, dal refresh token salvato. */
async function googleAccess(businessId: string) {
  const db = createAdminClient();
  const { data } = await db.from("integrations").select("status, secret, meta").eq("business_id", businessId).eq("provider", "google").maybeSingle();
  if (!data?.secret || data.status !== "connected") throw new Error("Scheda Google non collegata");
  const { refreshToken } = JSON.parse(decrypt(data.secret)) as { refreshToken: string };
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
  return { token: t.access_token, location: String((data.meta as Record<string, unknown>).location) };
}

// ───────────── Recensioni ─────────────

export type GoogleReview = { reviewId: string; reviewer?: { displayName?: string }; starRating?: string; comment?: string; createTime?: string; reviewReply?: { comment: string } };

const STARS: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
export const starsToNumber = (s?: string) => (s ? STARS[s] ?? null : null);

/** Recensioni a cui rispondere: senza risposta e non già viste. Anche quelle senza testo meritano un grazie. */
export function reviewsToAnswer(reviews: GoogleReview[], seen: Set<string>) {
  return reviews.filter((r) => r.reviewId && !r.reviewReply && !seen.has(r.reviewId));
}

export async function listGoogleReviews(businessId: string) {
  const { token, location } = await googleAccess(businessId);
  const r = await gapi<{ reviews?: GoogleReview[] }>(`${V4}/${location}/reviews?pageSize=50&orderBy=updateTime%20desc`, token);
  return r.reviews ?? [];
}

export async function replyGoogleReview(businessId: string, reviewId: string, text: string) {
  const { token, location } = await googleAccess(businessId);
  return gapi(`${V4}/${location}/reviews/${encodeURIComponent(reviewId)}/reply`, token, { method: "PUT", body: { comment: text.slice(0, 4000) } });
}

/** Post sulla scheda Google ("Novità"), con immagine facoltativa. */
export async function publishGooglePost(businessId: string, text: string, imageUrl?: string | null) {
  const { token, location } = await googleAccess(businessId);
  const r = await gapi<{ name: string }>(`${V4}/${location}/localPosts`, token, {
    method: "POST",
    body: { languageCode: "it", topicType: "STANDARD", summary: text.slice(0, 1500), ...(imageUrl ? { media: [{ mediaFormat: "PHOTO", sourceUrl: imageUrl }] } : {}) },
  });
  return r.name;
}
