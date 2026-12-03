/** Formati delle immagini e misure chieste al fornitore. Senza codice server: si usa anche nei moduli. */
export const IMAGE_FORMATS = {
  quadrato: { label: "Quadrato (post)", size: "square_hd" },
  verticale: { label: "Verticale (storie, reel)", size: { width: 768, height: 1344 } },
  orizzontale: { label: "Orizzontale (annunci, blog)", size: "landscape_16_9" },
} as const;
export type ImageFormat = keyof typeof IMAGE_FORMATS;
export const isImageFormat = (f: unknown): f is ImageFormat => typeof f === "string" && Object.hasOwn(IMAGE_FORMATS, f);
