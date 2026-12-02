import crypto from "node:crypto";

const GRAPH = "https://graph.facebook.com/v23.0";

/** Verifica la firma X-Hub-Signature-256 che Meta mette su ogni webhook. */
export function verifySignature(rawBody: string, header: string | null): boolean {
  if (!header || !process.env.WHATSAPP_APP_SECRET) return false;
  const expected =
    "sha256=" + crypto.createHmac("sha256", process.env.WHATSAPP_APP_SECRET).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(header);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Invia un messaggio di testo. Fuori dalla finestra di 24h Meta accetta solo template approvati. */
export async function sendText(phoneNumberId: string, to: string, body: string) {
  const res = await fetch(`${GRAPH}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
  });
  if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${await res.text()}`);
  return res.json();
}

/** Estrae i messaggi di testo in arrivo dal payload del webhook. */
export function parseIncoming(payload: any) {
  const out: { phoneNumberId: string; from: string; name?: string; text: string; id: string }[] = [];
  for (const entry of payload?.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value;
      const phoneNumberId = v?.metadata?.phone_number_id;
      for (const m of v?.messages ?? []) {
        // TODO: vocali (m.audio) -> trascrizione; foto (m.image) -> visione
        if (m.type !== "text") continue;
        const name = v.contacts?.find((c: any) => c.wa_id === m.from)?.profile?.name;
        out.push({ phoneNumberId, from: m.from, name, text: m.text.body, id: m.id });
      }
    }
  }
  return out;
}
