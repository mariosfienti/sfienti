import { createAdminClient } from "@/lib/supabase/admin";
import { getMetaCredentials, graph, type MetaCredentials } from "@/lib/channels/meta";
import { notifyApprovalLater } from "@/lib/push";

/**
 * Campagne su Facebook e Instagram (Marketing API), pagate dal titolare sul suo account pubblicitario.
 * Regole di sicurezza:
 * - l'agente può solo PROPORRE: la campagna parte quando il titolare approva, con budget e durata già scritti nel titolo;
 * - tetto al budget giornaliero (META_ADS_MAX_DAILY_EUR, predefinito 50 €) e alla durata (30 giorni);
 * - tutto viene creato in pausa e attivato solo alla fine: se un passaggio fallisce non si spende nulla.
 */

/** Token per la Marketing API: META_ADS_SYSTEM_TOKEN (utente di sistema del Business Manager) se c'è, altrimenti quello del titolare. */
function adsToken(creds: MetaCredentials) {
  const t = process.env.META_ADS_SYSTEM_TOKEN || creds.userToken;
  if (!t) throw new Error("Accesso alle inserzioni scaduto: ricollega Facebook");
  return t;
}

export const maxDailyBudget = () => Number(process.env.META_ADS_MAX_DAILY_EUR ?? 50);
export const MAX_DAYS = 30;

export type CampaignSettings = {
  text: string;            // testo principale dell'inserzione
  headline: string;        // titolo sotto l'immagine
  link_url: string;        // dove porta il clic (landing page, sito, WhatsApp)
  city: string;            // città al centro della zona
  radius_km: number;
  age_min?: number;
  age_max?: number;
  media_id?: string | null;
  housing?: boolean;       // immobili: Meta impone regole speciali (niente età, raggio minimo)
};

/** Controlla e normalizza la proposta. Restituisce un errore leggibile o le impostazioni pulite. */
export function validateCampaign(input: { daily_budget_eur: number; days: number } & CampaignSettings):
  { ok: true; daily: number; days: number; settings: CampaignSettings } | { ok: false; reason: string } {
  const daily = Math.round(input.daily_budget_eur * 100) / 100;
  if (!(daily >= 1)) return { ok: false, reason: "Il budget giornaliero minimo è 1 €" };
  if (daily > maxDailyBudget()) return { ok: false, reason: `Il budget giornaliero massimo è ${maxDailyBudget()} €` };
  const days = Math.round(input.days);
  if (days < 1 || days > MAX_DAYS) return { ok: false, reason: `La durata va da 1 a ${MAX_DAYS} giorni` };
  if (!/^https:\/\/\S+$/.test(input.link_url)) return { ok: false, reason: "Il link deve iniziare con https://" };
  if (input.text.trim().length < 10) return { ok: false, reason: "Il testo dell'inserzione è troppo corto" };
  if (!input.city.trim()) return { ok: false, reason: "Manca la città" };
  const housing = !!input.housing;
  // Immobili (categoria speciale "HOUSING"): niente età e raggio di almeno 25 km, per legge USA applicata da Meta ovunque.
  const radius = Math.min(80, Math.max(housing ? 25 : 1, Math.round(input.radius_km)));
  const age_min = housing ? undefined : Math.max(18, Math.min(65, input.age_min ?? 18));
  const age_max = housing ? undefined : Math.max(age_min ?? 18, Math.min(65, input.age_max ?? 65));
  return {
    ok: true, daily, days,
    settings: {
      text: input.text.trim().slice(0, 1500), headline: input.headline.trim().slice(0, 80), link_url: input.link_url,
      city: input.city.trim(), radius_km: radius, age_min, age_max, media_id: input.media_id ?? null, housing,
    },
  };
}

export const campaignTitle = (name: string, daily: number, days: number) =>
  `Lancia la campagna "${name}": ${daily.toLocaleString("it-IT")} € al giorno per ${days} giorni (massimo ${(daily * days).toLocaleString("it-IT")} €)`;

export async function proposeMetaCampaign(businessId: string, input: { name: string; daily_budget_eur: number; days: number } & CampaignSettings, agent = "meta_ads") {
  const v = validateCampaign(input);
  if (!v.ok) return v;
  const db = createAdminClient();
  if (v.settings.media_id) {
    const { data: m } = await db.from("media").select("id").eq("id", v.settings.media_id).eq("business_id", businessId).maybeSingle();
    if (!m) return { ok: false as const, reason: "Immagine non trovata" };
  }
  const { data: c, error } = await db
    .from("ad_campaigns")
    .insert({ business_id: businessId, platform: "meta", name: input.name.slice(0, 120), daily_budget: v.daily, days: v.days, settings: v.settings })
    .select("id")
    .single();
  if (error) throw error;
  const { data: a, error: e2 } = await db
    .from("pending_actions")
    .insert({
      business_id: businessId, agent, type: "launch_campaign",
      title: campaignTitle(input.name, v.daily, v.days),
      payload: { ad_campaign_id: c.id, daily_budget_eur: v.daily, days: v.days, text: `${v.settings.headline}\n${v.settings.text}\nZona: ${v.settings.city} + ${v.settings.radius_km} km` },
    })
    .select("id")
    .single();
  if (e2) throw e2;
  notifyApprovalLater(businessId, `Campagna pronta: ${campaignTitle(input.name, v.daily, v.days)}. Parte solo col tuo ok.`);
  return { ok: true as const, campaignId: c.id as string, actionId: a.id as string };
}

/** Crea e avvia la campagna approvata. */
export async function launchMetaCampaign(businessId: string, adCampaignId: string) {
  const db = createAdminClient();
  // Un solo lancio per campagna, anche con due approvazioni contemporanee.
  const { data: row } = await db
    .from("ad_campaigns")
    .update({ status: "in_creazione" })
    .eq("id", adCampaignId).eq("business_id", businessId).eq("status", "proposta")
    .select("*")
    .maybeSingle();
  if (!row) throw new Error("Campagna già lanciata o non trovata");

  const ids: Record<string, string> = {};
  try {
    const creds = await getMetaCredentials(businessId);
    if (!creds.adAccountId) throw new Error("Nessun account pubblicitario collegato: ricollega Facebook scegliendo l'account");
    const token = adsToken(creds);
    const act = creds.adAccountId.startsWith("act_") ? creds.adAccountId : `act_${creds.adAccountId}`;
    const s = row.settings as CampaignSettings;
    const daily = Number(row.daily_budget);

    const geo = await graph<{ data: { key: string; name: string; country_code: string }[] }>(
      `search?type=adgeolocation&location_types=${encodeURIComponent('["city"]')}&country_code=IT&limit=1&q=${encodeURIComponent(s.city)}`, token);
    const city = geo.data[0];
    if (!city) throw new Error(`Città "${s.city}" non trovata da Meta`);

    let imageHash: string | undefined;
    if (s.media_id) {
      const { data: m } = await db.from("media").select("url").eq("id", s.media_id).eq("business_id", businessId).single();
      const bytes = Buffer.from(await (await fetch(m!.url)).arrayBuffer()).toString("base64");
      const up = await graph<{ images: Record<string, { hash: string }> }>(`${act}/adimages`, token, { method: "POST", body: { bytes } });
      imageHash = Object.values(up.images)[0]?.hash;
    }

    const camp = await graph<{ id: string }>(`${act}/campaigns`, token, {
      method: "POST",
      body: { name: row.name, objective: "OUTCOME_TRAFFIC", status: "PAUSED", special_ad_categories: s.housing ? ["HOUSING"] : [], is_adset_budget_sharing_enabled: false },
    });
    ids.campaign_id = camp.id;

    const start = new Date(Date.now() + 10 * 60_000);
    const end = new Date(start.getTime() + Number(row.days) * 86_400_000);
    const adset = await graph<{ id: string }>(`${act}/adsets`, token, {
      method: "POST",
      body: {
        name: `${row.name} - pubblico`, campaign_id: camp.id, status: "PAUSED",
        daily_budget: Math.round(daily * 100), billing_event: "IMPRESSIONS", optimization_goal: "LINK_CLICKS", bid_strategy: "LOWEST_COST_WITHOUT_CAP",
        start_time: start.toISOString(), end_time: end.toISOString(),
        targeting: {
          geo_locations: { cities: [{ key: city.key, radius: s.radius_km, distance_unit: "kilometer" }] },
          ...(s.age_min ? { age_min: s.age_min, age_max: s.age_max } : {}),
          targeting_automation: { advantage_audience: 0 },
        },
      },
    });
    ids.adset_id = adset.id;

    const creative = await graph<{ id: string }>(`${act}/adcreatives`, token, {
      method: "POST",
      body: {
        name: `${row.name} - creatività`,
        object_story_spec: {
          page_id: creds.pageId,
          ...(creds.igId ? { instagram_user_id: creds.igId } : {}),
          link_data: { link: s.link_url, message: s.text, name: s.headline, ...(imageHash ? { image_hash: imageHash } : {}), call_to_action: { type: "LEARN_MORE", value: { link: s.link_url } } },
        },
      },
    });
    ids.creative_id = creative.id;

    const ad = await graph<{ id: string }>(`${act}/ads`, token, {
      method: "POST",
      body: { name: row.name, adset_id: adset.id, creative: { creative_id: creative.id }, status: "PAUSED" },
    });
    ids.ad_id = ad.id;

    for (const id of [ad.id, adset.id, camp.id]) await graph(id, token, { method: "POST", body: { status: "ACTIVE" } });

    await db.from("ad_campaigns").update({ status: "attiva", external_ids: ids, started_at: new Date().toISOString(), error: null }).eq("id", adCampaignId);
    return { ...ids, account: act };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await db.from("ad_campaigns").update({ status: "errore", external_ids: ids, error: message }).eq("id", adCampaignId);
    throw e;
  }
}

/** Mette in pausa una campagna: si può fare subito, senza approvazione, perché ferma la spesa. */
export async function pauseMetaCampaign(businessId: string, adCampaignId: string) {
  const db = createAdminClient();
  const { data: row } = await db.from("ad_campaigns").select("external_ids, status").eq("id", adCampaignId).eq("business_id", businessId).maybeSingle();
  if (!row) throw new Error("Campagna non trovata");
  const campaignId = (row.external_ids as Record<string, string>)?.campaign_id;
  if (!campaignId) throw new Error("La campagna non è mai partita");
  const creds = await getMetaCredentials(businessId);
  await graph(campaignId, adsToken(creds), { method: "POST", body: { status: "PAUSED" } });
  await db.from("ad_campaigns").update({ status: "in_pausa" }).eq("id", adCampaignId);
}

/** Risultati di una campagna: spesa, persone raggiunte, clic. */
export async function metaCampaignResults(businessId: string, adCampaignId: string) {
  const db = createAdminClient();
  const { data: row } = await db.from("ad_campaigns").select("name, external_ids, status").eq("id", adCampaignId).eq("business_id", businessId).maybeSingle();
  const campaignId = (row?.external_ids as Record<string, string> | undefined)?.campaign_id;
  if (!row || !campaignId) return null;
  const creds = await getMetaCredentials(businessId);
  const r = await graph<{ data: { spend?: string; reach?: string; impressions?: string; clicks?: string; cpc?: string }[] }>(
    `${campaignId}/insights?fields=spend,reach,impressions,clicks,cpc&date_preset=maximum`, adsToken(creds));
  const x = r.data[0] ?? {};
  return { nome: row.name, stato: row.status, spesa_eur: Number(x.spend ?? 0), persone_raggiunte: Number(x.reach ?? 0), clic: Number(x.clicks ?? 0), costo_per_clic_eur: x.cpc ? Number(x.cpc) : null };
}
