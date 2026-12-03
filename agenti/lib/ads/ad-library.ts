import { GRAPH } from "@/lib/channels/whatsapp";

/**
 * Inserzioni dei concorrenti dalla Libreria inserzioni di Meta (Ad Library API).
 * Nell'Unione europea l'API mostra tutte le inserzioni attive. Il token (META_AD_LIBRARY_TOKEN)
 * è quello di un utente che ha confermato la propria identità su facebook.com/ID.
 */
export const adLibraryConfigured = () => !!process.env.META_AD_LIBRARY_TOKEN;

export type CompetitorAd = { pagina: string; testo: string; titolo?: string; dal?: string; piattaforme?: string[]; link: string };

export function summarizeAds(data: any[]): CompetitorAd[] {
  return (data ?? []).map((a) => ({
    pagina: String(a.page_name ?? ""),
    testo: String(a.ad_creative_bodies?.[0] ?? "").slice(0, 500),
    titolo: a.ad_creative_link_titles?.[0],
    dal: a.ad_delivery_start_time?.slice(0, 10),
    piattaforme: a.publisher_platforms,
    // Link pubblico alla Libreria inserzioni: quello dell'API contiene il nostro token, che non deve uscire.
    link: `https://www.facebook.com/ads/library/?id=${encodeURIComponent(String(a.id ?? ""))}`,
  }));
}

export async function searchCompetitorAds(terms: string, limit = 15) {
  const token = process.env.META_AD_LIBRARY_TOKEN;
  if (!token) throw new Error("La ricerca nelle inserzioni dei concorrenti non è ancora attiva");
  const p = new URLSearchParams({
    search_terms: terms.slice(0, 100),
    ad_reached_countries: '["IT"]',
    ad_active_status: "ACTIVE",
    ad_type: "ALL",
    fields: "id,page_name,ad_creative_bodies,ad_creative_link_titles,ad_delivery_start_time,publisher_platforms,ad_snapshot_url",
    limit: String(Math.min(25, limit)),
    access_token: token,
  });
  const res = await fetch(`${GRAPH}/ads_archive?${p}`, { signal: AbortSignal.timeout(30_000) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message ?? `Ad Library ${res.status}`);
  return summarizeAds(json.data);
}
