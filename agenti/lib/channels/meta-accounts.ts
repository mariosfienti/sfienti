import { createAdminClient } from "@/lib/supabase/admin";
import { decrypt, encrypt } from "@/lib/crypto";
import { GRAPH } from "./whatsapp";
import { appSecret, graph } from "./meta";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://clarillo.com";
export const META_REDIRECT = `${SITE}/api/meta/callback`;

/** Permessi chiesti al titolare. Ognuno va approvato da Meta nella App Review prima di funzionare con i clienti. */
export const META_SCOPES = [
  "pages_show_list", "pages_messaging", "pages_manage_metadata", "pages_read_engagement",
  "pages_manage_posts", "pages_manage_engagement", "business_management",
  "instagram_basic", "instagram_manage_messages", "instagram_manage_comments", "instagram_content_publish",
  "ads_management", "ads_read",
];

export const metaConfigured = () => !!process.env.NEXT_PUBLIC_META_APP_ID && !!appSecret();

export function metaLoginUrl(state: string) {
  const p = new URLSearchParams({ client_id: process.env.NEXT_PUBLIC_META_APP_ID ?? "", redirect_uri: META_REDIRECT, state, response_type: "code" });
  // Con Facebook Login for Business si usa una configurazione creata sul pannello Meta; altrimenti la lista dei permessi.
  if (process.env.META_SOCIAL_CONFIG_ID) p.set("config_id", process.env.META_SOCIAL_CONFIG_ID);
  else p.set("scope", META_SCOPES.join(","));
  return `https://www.facebook.com/v23.0/dialog/oauth?${p}`;
}

type PageOption = { id: string; name: string; ig_id?: string; ig_username?: string };
type AdAccountOption = { id: string; name: string; currency?: string };

/** Ritorno dal login di Facebook: scambia il codice e salva le pagine tra cui scegliere. */
export async function handleMetaCallback(businessId: string, code: string) {
  const id = process.env.NEXT_PUBLIC_META_APP_ID, secret = appSecret();
  if (!id || !secret) throw new Error("App Meta non configurata");

  const short = await fetch(`${GRAPH}/oauth/access_token?${new URLSearchParams({ client_id: id, client_secret: secret, redirect_uri: META_REDIRECT, code })}`).then((r) => r.json());
  if (!short.access_token) throw new Error(short?.error?.message ?? "Accesso a Facebook non riuscito");
  // Token utente di lunga durata (60 giorni): da questo i token delle pagine non scadono.
  const long = await fetch(`${GRAPH}/oauth/access_token?${new URLSearchParams({ grant_type: "fb_exchange_token", client_id: id, client_secret: secret, fb_exchange_token: short.access_token })}`).then((r) => r.json());
  const userToken: string = long.access_token ?? short.access_token;

  const pages = await graph<{ data: { id: string; name: string; instagram_business_account?: { id: string; username?: string } }[] }>(
    "me/accounts?fields=id,name,instagram_business_account{id,username}&limit=100", userToken);
  const options: PageOption[] = pages.data.map((p) => ({ id: p.id, name: p.name, ig_id: p.instagram_business_account?.id, ig_username: p.instagram_business_account?.username }));
  let adAccounts: AdAccountOption[] = [];
  try {
    const a = await graph<{ data: { id: string; name: string; currency?: string; account_status?: number }[] }>("me/adaccounts?fields=id,name,currency,account_status&limit=50", userToken);
    adAccounts = a.data.filter((x) => x.account_status === 1).map(({ id, name, currency }) => ({ id, name, currency }));
  } catch {
    // Senza il permesso per le inserzioni si va avanti: pubblicità disattivata.
  }
  if (!options.length) throw new Error("Il tuo profilo Facebook non gestisce nessuna Pagina: creane una o fatti aggiungere come amministratore");

  const db = createAdminClient();
  const { error } = await db.from("integrations").upsert({
    business_id: businessId,
    provider: "meta",
    status: "choose",
    secret: encrypt(JSON.stringify({ userToken })),
    meta: { pages: options, ad_accounts: adAccounts },
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;

  if (options.length === 1) await chooseMetaPage(businessId, options[0].id, adAccounts.length === 1 ? adAccounts[0].id : null);
}

/** Collega la pagina scelta: token della pagina, iscrizione ai webhook, instradamento verso l'attività. */
export async function chooseMetaPage(businessId: string, pageId: string, adAccountId: string | null) {
  const db = createAdminClient();
  const { data: integ } = await db.from("integrations").select("secret, meta").eq("business_id", businessId).eq("provider", "meta").maybeSingle();
  if (!integ?.secret) throw new Error("Ricollega Facebook");
  const { userToken } = JSON.parse(decrypt(integ.secret)) as { userToken: string };
  const meta = (integ.meta ?? {}) as { pages?: PageOption[]; ad_accounts?: AdAccountOption[] };
  if (!meta.pages?.some((p) => p.id === pageId)) throw new Error("Pagina non valida");
  if (adAccountId && !meta.ad_accounts?.some((a) => a.id === adAccountId)) throw new Error("Account pubblicitario non valido");

  const page = await graph<{ id: string; name: string; access_token: string; instagram_business_account?: { id: string; username?: string } }>(
    `${pageId}?fields=id,name,access_token,instagram_business_account{id,username}`, userToken);

  const { data: taken } = await db.from("businesses").select("id").eq("meta_page_id", page.id).neq("id", businessId).maybeSingle();
  if (taken) throw new Error("Questa pagina è già collegata a un'altra attività");

  await graph(`${page.id}/subscribed_apps`, page.access_token, { method: "POST", body: { subscribed_fields: ["messages", "feed"] } });

  const ig = page.instagram_business_account;
  const { error } = await db.from("integrations").upsert({
    business_id: businessId,
    provider: "meta",
    status: "connected",
    secret: encrypt(JSON.stringify({ userToken, pageToken: page.access_token })),
    meta: {
      ...meta,
      page_id: page.id, page_name: page.name,
      ig_id: ig?.id ?? null, ig_username: ig?.username ?? null,
      ad_account_id: adAccountId,
      ad_account_name: meta.ad_accounts?.find((a) => a.id === adAccountId)?.name ?? null,
    },
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  const { error: e2 } = await db.from("businesses").update({ meta_page_id: page.id, instagram_account_id: ig?.id ?? null }).eq("id", businessId);
  if (e2) throw e2;
}

export async function disconnectMeta(businessId: string) {
  const db = createAdminClient();
  const { data: integ } = await db.from("integrations").select("secret, meta").eq("business_id", businessId).eq("provider", "meta").maybeSingle();
  if (integ?.secret && integ.meta?.page_id) {
    try {
      const { pageToken } = JSON.parse(decrypt(integ.secret)) as { pageToken?: string };
      if (pageToken) await graph(`${integ.meta.page_id}/subscribed_apps`, pageToken, { method: "DELETE" });
    } catch (e) {
      console.error("disconnect meta", businessId, e);
    }
  }
  await db.from("integrations").delete().eq("business_id", businessId).eq("provider", "meta");
  await db.from("businesses").update({ meta_page_id: null, instagram_account_id: null }).eq("id", businessId);
}
