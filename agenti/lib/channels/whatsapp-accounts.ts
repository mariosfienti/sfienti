import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { decrypt, encrypt } from "@/lib/crypto";
import { GRAPH, type WaCredentials } from "./whatsapp";

/**
 * Collegamento del numero WhatsApp di ogni cliente alla piattaforma (Embedded Signup di Meta).
 *
 * La piattaforma ha UNA app Meta (META_APP_ID / WHATSAPP_APP_SECRET), verificata come Tech Provider.
 * Ogni cliente, dalla dashboard, autorizza l'app sul proprio account WhatsApp Business:
 * qui riceviamo un codice, lo scambiamo con un token del cliente e lo salviamo cifrato.
 */

async function graph<T = any>(path: string, token: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${GRAPH}/${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message ?? `Meta ${res.status}`);
  return json as T;
}

/** Credenziali per inviare dal numero di un'attività. */
export async function getCredentials(businessId: string): Promise<WaCredentials> {
  const db = createAdminClient();
  const [{ data: business }, { data: integ }] = await Promise.all([
    db.from("businesses").select("whatsapp_phone_number_id").eq("id", businessId).single(),
    db.from("integrations").select("secret").eq("business_id", businessId).eq("provider", "whatsapp").maybeSingle(),
  ]);
  const phoneNumberId = business?.whatsapp_phone_number_id;
  if (!phoneNumberId) throw new Error("WhatsApp non collegato");

  if (integ?.secret) {
    const { token } = JSON.parse(decrypt(integ.secret)) as { token: string };
    return { phoneNumberId, token };
  }
  // Solo per lo sviluppo: numero di test di Meta impostato a mano, token della piattaforma.
  if (process.env.WHATSAPP_ACCESS_TOKEN) return { phoneNumberId, token: process.env.WHATSAPP_ACCESS_TOKEN };
  throw new Error("Token WhatsApp mancante: ricollega il numero");
}

export async function connectWhatsapp(
  businessId: string,
  input: { code: string; phoneNumberId: string; wabaId: string; coexistence: boolean },
) {
  const appId = process.env.NEXT_PUBLIC_META_APP_ID;
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!appId || !secret) throw new Error("App Meta non configurata");

  // 1. Codice → token del cliente (lo scambio avviene solo lato server, con il segreto dell'app).
  const params = new URLSearchParams({ client_id: appId, client_secret: secret, code: input.code });
  const res = await fetch(`${GRAPH}/oauth/access_token?${params}`);
  const tokenJson = await res.json();
  if (!res.ok || !tokenJson.access_token) throw new Error(tokenJson?.error?.message ?? "Scambio del codice non riuscito");
  const token: string = tokenJson.access_token;

  // 2. Il numero deve appartenere all'account WhatsApp Business che il cliente ha autorizzato.
  const { data: numbers } = await graph<{ data: { id: string; display_phone_number: string; verified_name: string }[] }>(
    `${input.wabaId}/phone_numbers?fields=id,display_phone_number,verified_name`,
    token,
  );
  const number = numbers.find((n) => n.id === input.phoneNumberId);
  if (!number) throw new Error("Il numero scelto non appartiene a questo account WhatsApp Business");

  // 3. Un numero può essere collegato a una sola attività.
  const db = createAdminClient();
  const { data: taken } = await db
    .from("businesses")
    .select("id")
    .eq("whatsapp_phone_number_id", input.phoneNumberId)
    .neq("id", businessId)
    .maybeSingle();
  if (taken) throw new Error("Questo numero è già collegato a un'altra attività");

  // 4. Ricevere i webhook di questo account sulla nostra app.
  await graph(`${input.wabaId}/subscribed_apps`, token, { method: "POST" });

  // 5. Attivare il numero sulla Cloud API con un PIN a due passaggi.
  //    Con la coexistence (numero già usato nell'app WhatsApp Business) la registrazione non serve.
  const pin = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
  if (!input.coexistence) {
    await graph(`${input.phoneNumberId}/register`, token, {
      method: "POST",
      body: { messaging_product: "whatsapp", pin },
    });
  }

  // 6. Salvataggio: token e PIN cifrati, dati pubblici in chiaro per la dashboard.
  const { error: e1 } = await db
    .from("integrations")
    .upsert({
      business_id: businessId,
      provider: "whatsapp",
      status: "connected",
      secret: encrypt(JSON.stringify({ token, pin })),
      meta: {
        waba_id: input.wabaId,
        phone_number_id: input.phoneNumberId,
        display_phone_number: number.display_phone_number,
        verified_name: number.verified_name,
        coexistence: input.coexistence,
      },
      updated_at: new Date().toISOString(),
    });
  if (e1) throw e1;
  const { error: e2 } = await db
    .from("businesses")
    .update({ whatsapp_phone_number_id: input.phoneNumberId })
    .eq("id", businessId);
  if (e2) throw e2;

  return { display_phone_number: number.display_phone_number, verified_name: number.verified_name };
}

export async function disconnectWhatsapp(businessId: string) {
  const db = createAdminClient();
  const { data: integ } = await db
    .from("integrations")
    .select("secret, meta")
    .eq("business_id", businessId)
    .eq("provider", "whatsapp")
    .maybeSingle();

  // Smette di ricevere i webhook dell'account; se il token è già scaduto si va avanti comunque.
  if (integ?.secret && integ.meta?.waba_id) {
    try {
      const { token } = JSON.parse(decrypt(integ.secret)) as { token: string };
      await graph(`${integ.meta.waba_id}/subscribed_apps`, token, { method: "DELETE" });
    } catch (e) {
      console.error("disconnect whatsapp", businessId, e);
    }
  }
  await db.from("integrations").delete().eq("business_id", businessId).eq("provider", "whatsapp");
  await db.from("businesses").update({ whatsapp_phone_number_id: null }).eq("id", businessId);
}
