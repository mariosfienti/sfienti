/**
 * Simula un messaggio WhatsApp in arrivo, senza Meta.
 * Manda al webhook lo stesso JSON (firmato) che manderebbe Meta.
 *
 * Uso:
 *   npm run simula -- "Buongiorno, quanto costa una finestra in PVC?"
 *   npm run simula -- "Ciao" --da 393331112222 --nome "Mario Bianchi"
 *
 * Prima, una volta sola: nell'SQL editor di Supabase collega un numero finto alla tua attività
 *   update businesses set whatsapp_phone_number_id = 'TEST' where id = '<id attività>';
 *
 * Con la risposta automatica SPENTA la risposta dell'agente compare in dashboard tra le azioni
 * da approvare (approvarla darà errore di invio: il numero è finto, ed è normale).
 */
import crypto from "node:crypto";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args.splice(i, 2)[1] : fallback;
};

const from = opt("da", "393330000001");
const name = opt("nome", "Cliente di prova");
const phoneNumberId = opt("numero", process.env.SIMULA_PHONE_NUMBER_ID ?? "TEST");
const url = opt("url", `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001"}/api/webhooks/whatsapp`);
const text = args.join(" ").trim();

const secret = process.env.WHATSAPP_APP_SECRET;
if (!secret) {
  console.error("Manca WHATSAPP_APP_SECRET in .env.local (per le prove va bene una stringa qualsiasi).");
  process.exit(1);
}
if (!text) {
  console.error('Scrivi il messaggio, es.: npm run simula -- "Buongiorno, fate sopralluoghi?"');
  process.exit(1);
}

const body = JSON.stringify({
  object: "whatsapp_business_account",
  entry: [
    {
      id: "SIMULATO",
      changes: [
        {
          field: "messages",
          value: {
            messaging_product: "whatsapp",
            metadata: { phone_number_id: phoneNumberId },
            contacts: [{ wa_id: from, profile: { name } }],
            messages: [
              { id: `wamid.sim.${Date.now()}`, from, timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body: text } },
            ],
          },
        },
      ],
    },
  ],
});

const signature = "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");
const res = await fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-Hub-Signature-256": signature },
  body,
});

console.log(`${res.status} ${await res.text()}`);
if (res.ok) console.log("Inviato. Tra qualche secondo guarda la dashboard (o il contatto nel CRM).");
