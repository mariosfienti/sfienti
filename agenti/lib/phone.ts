/** Normalizza un numero italiano nel formato usato da WhatsApp: 393331234567. */
export function normalizePhone(raw: string) {
  let p = raw.replace(/[^\d+]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  else if (p.startsWith("00")) p = p.slice(2);
  else if (p.startsWith("3") && p.length === 10) p = "39" + p; // cellulare italiano senza prefisso
  return p;
}
