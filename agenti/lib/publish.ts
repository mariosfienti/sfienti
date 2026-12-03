import { createAdminClient } from "@/lib/supabase/admin";
import { getMetaCredentials, publishFacebook, publishInstagram } from "@/lib/channels/meta";
import { publishGooglePost } from "@/lib/channels/google";

export const PUBLISH_CHANNELS = ["facebook", "instagram", "google"] as const;
export type PublishChannel = (typeof PUBLISH_CHANNELS)[number];

/** Canali su cui pubblicare una bozza: quelli chiesti, altrimenti dedotti dal canale della bozza. */
export function channelsFor(requested: unknown, draftChannel: string | null): PublishChannel[] {
  const list = Array.isArray(requested) ? requested : [];
  const valid = list.filter((c): c is PublishChannel => PUBLISH_CHANNELS.includes(c));
  if (valid.length) return [...new Set(valid)];
  const c = (draftChannel ?? "").toLowerCase();
  if (c.includes("instagram") && c.includes("facebook")) return ["facebook", "instagram"];
  if (c.includes("instagram")) return ["instagram"];
  if (c.includes("google")) return ["google"];
  return ["facebook"];
}

/**
 * Pubblica una bozza approvata. Se un canale fallisce gli altri restano pubblicati
 * e l'errore dice quale non è andato.
 */
export async function publishContent(businessId: string, contentId: string, requested?: unknown) {
  const db = createAdminClient();
  const { data: item, error } = await db
    .from("content_items")
    .select("id, channel, body, external_ids, media(url)")
    .eq("id", contentId)
    .eq("business_id", businessId)
    .single();
  if (error) throw error;
  const body = item.body as { title?: string; text?: string };
  const text = (body.text ?? "").trim();
  if (!text) throw new Error("La bozza è vuota");
  const image = (item.media as unknown as { url: string } | null)?.url ?? null;
  const done: Record<string, string> = { ...((item.external_ids ?? {}) as Record<string, string>) };
  const errors: string[] = [];

  for (const ch of channelsFor(requested, item.channel)) {
    if (done[ch]) continue; // già pubblicata lì: niente doppioni se si riprova
    try {
      if (ch === "google") done[ch] = await publishGooglePost(businessId, text, image);
      else {
        const creds = await getMetaCredentials(businessId);
        if (ch === "instagram") {
          if (!image) throw new Error("Instagram vuole un'immagine: creane una e allegala alla bozza");
          done[ch] = await publishInstagram(creds, text, image);
        } else done[ch] = await publishFacebook(creds, text, image);
      }
    } catch (e) {
      errors.push(`${ch}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  await db.from("content_items").update({
    external_ids: done,
    ...(Object.keys(done).length ? { status: "published", published_at: new Date().toISOString() } : {}),
  }).eq("id", contentId);
  if (errors.length) throw new Error(`Pubblicazione non riuscita su ${errors.join("; ")}`);
  return done;
}
