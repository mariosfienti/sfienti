import { randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { CREDIT_COST, grantCredits, spendCredits } from "@/lib/credits";

/**
 * Immagini per post e annunci. Il fornitore è fal.ai (modelli FLUX, pochi centesimi a immagine):
 * basta la chiave IMAGE_API_KEY. Il modello si cambia con IMAGE_MODEL senza toccare il codice.
 * L'immagine viene copiata nel nostro storage, così il link non scade.
 */
export { IMAGE_FORMATS, isImageFormat, type ImageFormat } from "@/lib/images-formats";
import { IMAGE_FORMATS, type ImageFormat } from "@/lib/images-formats";

export const imagesConfigured = () => !!process.env.IMAGE_API_KEY;

const MAX_BYTES = 15 * 1024 * 1024;

export class ImagesNotConfiguredError extends Error {
  constructor() {
    super("La generazione di immagini non è ancora attiva (manca IMAGE_API_KEY)");
  }
}

/** Chiede l'immagine al fornitore e restituisce l'indirizzo temporaneo del file. */
async function callProvider(prompt: string, format: ImageFormat) {
  const model = process.env.IMAGE_MODEL ?? "fal-ai/flux/schnell";
  const res = await fetch(`https://fal.run/${model}`, {
    method: "POST",
    headers: { Authorization: `Key ${process.env.IMAGE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, image_size: IMAGE_FORMATS[format].size, num_images: 1, output_format: "jpeg", enable_safety_checker: true }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`Generazione immagine non riuscita (${res.status})`);
  const json = (await res.json()) as { images?: { url?: string }[]; has_nsfw_concepts?: boolean[] };
  if (json.has_nsfw_concepts?.[0]) throw new Error("L'immagine è stata bloccata dal filtro dei contenuti: prova a descriverla diversamente");
  const url = json.images?.[0]?.url;
  if (!url || !/^https:\/\//.test(url)) throw new Error("Il fornitore non ha restituito un'immagine");
  return url;
}

/**
 * Genera un'immagine, scala i crediti (restituiti se qualcosa va storto), la salva
 * nello storage e nella libreria dell'attività.
 */
export async function generateImage(businessId: string, prompt: string, format: ImageFormat = "quadrato") {
  if (!imagesConfigured()) throw new ImagesNotConfiguredError();
  const clean = prompt.trim().slice(0, 1500);
  if (clean.length < 5) throw new Error("Descrivi l'immagine in qualche parola in più");

  await spendCredits(businessId, "image");
  try {
    const remote = await callProvider(clean, format);
    const file = await fetch(remote, { signal: AbortSignal.timeout(60_000) });
    if (!file.ok) throw new Error("Download dell'immagine non riuscito");
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length > MAX_BYTES) throw new Error("Immagine troppo grande");
    const type = file.headers.get("content-type")?.split(";")[0] ?? "image/jpeg";
    if (!type.startsWith("image/")) throw new Error("Il file ricevuto non è un'immagine");

    const db = createAdminClient();
    const path = `${businessId}/${randomUUID()}.${type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg"}`;
    const up = await db.storage.from("media").upload(path, bytes, { contentType: type, upsert: false });
    if (up.error) throw up.error;
    const url = db.storage.from("media").getPublicUrl(path).data.publicUrl;

    const { data, error } = await db
      .from("media")
      .insert({ business_id: businessId, kind: "image", prompt: clean, url, path, format })
      .select("id, url")
      .single();
    if (error) throw error;
    return data as { id: string; url: string };
  } catch (e) {
    await grantCredits(businessId, CREDIT_COST.image, "rimborso immagine non riuscita").catch((err) => console.error("rimborso", err));
    throw e;
  }
}

/** Elimina un'immagine dalla libreria e dallo storage. */
export async function deleteImage(businessId: string, mediaId: string) {
  const db = createAdminClient();
  const { data } = await db.from("media").select("path").eq("id", mediaId).eq("business_id", businessId).maybeSingle();
  if (!data) return;
  if (data.path) await db.storage.from("media").remove([data.path]);
  await db.from("media").delete().eq("id", mediaId).eq("business_id", businessId);
}
