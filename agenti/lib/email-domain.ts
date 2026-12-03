import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail } from "@/lib/email";

/**
 * Newsletter dal dominio del cliente (es. info@salonecarla.it).
 * Il dominio si autentica sul nostro account Brevo: il cliente aggiunge i record DNS che Brevo indica
 * (codice di verifica, DKIM, DMARC) e noi chiediamo a Brevo di controllarli. Finché il dominio non è
 * autenticato le email partono dal nostro indirizzo, con il nome dell'attività: non si blocca nulla.
 * Integrazione salvata in integrations con provider "email_domain".
 */

const BREVO = "https://api.brevo.com/v3";

/** Caselle gratuite: non si possono usare come mittente (il dominio non è del cliente). */
const WEBMAIL = new Set([
  "gmail.com", "googlemail.com", "libero.it", "virgilio.it", "hotmail.com", "hotmail.it", "outlook.com", "outlook.it",
  "live.com", "live.it", "msn.com", "yahoo.com", "yahoo.it", "ymail.com", "icloud.com", "me.com", "mac.com",
  "tiscali.it", "alice.it", "tim.it", "fastwebnet.it", "aruba.it", "pec.it", "legalmail.it", "email.it", "inwind.it",
  "iol.it", "katamail.com", "proton.me", "protonmail.com", "gmx.com", "gmx.it", "aol.com", "tin.it", "teletu.it",
]);

export type DnsRecord = { key: string; type: string; host: string; fullHost: string; value: string; ok: boolean };
export type EmailDomainInfo = {
  domain: string;
  from: string;
  records?: DnsRecord[];
  checked_at?: string;
  error?: string;
};

/** Controlla l'indirizzo scelto e ne ricava il dominio. Errori in italiano, da mostrare al titolare. */
export function parseSenderAddress(raw: string) {
  const email = raw.trim().toLowerCase();
  if (!isEmail(email)) throw new Error("Scrivi un indirizzo email valido, per esempio info@tuodominio.it");
  const domain = email.split("@")[1];
  if (WEBMAIL.has(domain) || domain.startsWith("pec.") || domain.includes(".pec.")) {
    throw new Error(`Con un indirizzo @${domain} non si può: serve un dominio tuo, come quello del sito. Intanto le newsletter partono da Clarillo con il nome della tua attività.`);
  }
  return { email, domain };
}

/**
 * I record DNS dalla risposta di Brevo, in una forma unica. Prende ogni voce con tipo e valore
 * (oggi brevo_code, dkim_record, dmarc_record; se Brevo ne aggiunge altri, compaiono da soli).
 */
export function normalizeRecords(domain: string, dns: unknown): DnsRecord[] {
  const out: DnsRecord[] = [];
  if (!dns || typeof dns !== "object") return out;
  for (const [key, r] of Object.entries(dns as Record<string, any>)) {
    if (!r || typeof r !== "object" || !r.type || !r.value) continue;
    const host = String(r.host_name ?? "@").trim() || "@";
    const fullHost = host === "@" ? domain : host.endsWith(domain) ? host : `${host}.${domain}`;
    out.push({ key, type: String(r.type).toUpperCase(), host, fullHost, value: String(r.value), ok: r.status === true });
  }
  // Prima il codice di verifica, poi DKIM, poi DMARC: l'ordine in cui conviene aggiungerli.
  const peso = (k: string) => (k.includes("brevo") ? 0 : k.includes("dkim") ? 1 : k.includes("dmarc") ? 3 : 2);
  return out.sort((a, b) => peso(a.key) - peso(b.key));
}

/** DMARC è consigliato ma non indispensabile per autenticare: contano codice e DKIM. */
export const requiredOk = (records: DnsRecord[]) =>
  records.length > 0 && records.filter((r) => !r.key.includes("dmarc")).every((r) => r.ok);

async function brevo<T = any>(path: string, init?: { method?: string; body?: unknown }): Promise<{ status: number; json: T }> {
  const key = process.env.BREVO_API_KEY;
  if (!key) throw new Error("Email non configurata: manca la chiave Brevo");
  const res = await fetch(`${BREVO}${path}`, {
    method: init?.method ?? "GET",
    headers: { "api-key": key, "Content-Type": "application/json", Accept: "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
  const json = (await res.json().catch(() => ({}))) as T;
  return { status: res.status, json };
}

const brevoError = (json: any, fallback: string) => new Error(json?.message ? `Brevo: ${json.message}` : fallback);

async function getConfig(domain: string) {
  const { status, json } = await brevo<any>(`/senders/domains/${encodeURIComponent(domain)}`);
  if (status === 404) return null;
  if (status >= 400) throw brevoError(json, `Brevo ${status}`);
  return json as { domain: string; verified?: boolean; authenticated?: boolean; dns_records?: unknown };
}

async function save(businessId: string, status: "pending" | "connected", meta: EmailDomainInfo) {
  const db = createAdminClient();
  const { error } = await db.from("integrations").upsert({
    business_id: businessId, provider: "email_domain", status, meta, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

/** I domini da cui inviamo noi: non si possono collegare né, soprattutto, cancellare da Brevo. */
export function isOurDomain(domain: string) {
  const ours = ["clarillo.com", process.env.BREVO_SENDER_EMAIL, process.env.NEWSLETTER_SENDER_EMAIL]
    .filter(Boolean)
    .map((x) => String(x).split("@").pop()!.toLowerCase());
  return ours.some((o) => domain === o || domain.endsWith("." + o) || o.endsWith("." + domain));
}

/** Il titolare sceglie l'indirizzo: aggiungiamo il dominio su Brevo e salviamo i record da mostrargli. */
export async function startEmailDomain(businessId: string, address: string) {
  const { email, domain } = parseSenderAddress(address);
  if (isOurDomain(domain)) throw new Error("Questo è un dominio di Clarillo: scrivi l'indirizzo della tua attività.");
  const db = createAdminClient();

  // Un dominio appartiene a una sola attività.
  const { data: others } = await db.from("integrations").select("business_id, meta").eq("provider", "email_domain").neq("business_id", businessId);
  if ((others ?? []).some((o) => (o.meta as EmailDomainInfo | null)?.domain === domain)) {
    throw new Error("Questo dominio è già usato da un'altra attività su Clarillo. Se è tuo, scrivici.");
  }

  let config = await getConfig(domain);
  if (!config) {
    const { status, json } = await brevo<any>("/senders/domains", { method: "POST", body: { name: domain } });
    if (status >= 400 && !String(json?.message ?? json?.code ?? "").toLowerCase().includes("already")) {
      throw brevoError(json, "Brevo non ha accettato il dominio");
    }
    config = (await getConfig(domain)) ?? { domain, dns_records: json?.dns_records };
  }
  const records = normalizeRecords(domain, config.dns_records);
  const info: EmailDomainInfo = { domain, from: email, records, checked_at: new Date().toISOString() };
  if (config.authenticated) {
    await registerSender(email);
    await save(businessId, "connected", info);
    return { connected: true };
  }
  await save(businessId, "pending", info);
  return { connected: false };
}

/** Chiede a Brevo di controllare i record. Se sono a posto il dominio diventa il mittente delle newsletter. */
export async function checkEmailDomain(businessId: string) {
  const db = createAdminClient();
  const { data } = await db.from("integrations").select("status, meta").eq("business_id", businessId).eq("provider", "email_domain").maybeSingle();
  const info = data?.meta as EmailDomainInfo | undefined;
  if (!info?.domain) throw new Error("Nessun dominio da verificare");

  let config = await getConfig(info.domain);
  if (!config) {
    // Il dominio è sparito da Brevo (cancellato a mano?): lo si riaggiunge.
    return startEmailDomain(businessId, info.from);
  }
  if (!config.authenticated) {
    // Brevo ricontrolla i DNS solo quando glielo chiediamo.
    await brevo(`/senders/domains/${encodeURIComponent(info.domain)}/authenticate`, { method: "PUT" });
    config = (await getConfig(info.domain)) ?? config;
  }
  const records = normalizeRecords(info.domain, config.dns_records);
  const next: EmailDomainInfo = { ...info, records, checked_at: new Date().toISOString(), error: undefined };
  if (config.authenticated) {
    await registerSender(info.from);
    await save(businessId, "connected", next);
    return { connected: true, records };
  }
  await save(businessId, "pending", next);
  return { connected: false, records };
}

/** Crea il mittente su Brevo; se esiste già va bene così. Non blocca: l'invio ha comunque il ripiego. */
async function registerSender(email: string) {
  try {
    await brevo("/senders", { method: "POST", body: { name: email.split("@")[0], email } });
  } catch (e) {
    console.warn("mittente brevo", email, e);
  }
}

/** Il titolare torna al mittente di Clarillo. Il dominio su Brevo si toglie solo se nessun'altra attività lo usa. */
export async function removeEmailDomain(businessId: string) {
  const db = createAdminClient();
  const { data } = await db.from("integrations").select("meta").eq("business_id", businessId).eq("provider", "email_domain").maybeSingle();
  await db.from("integrations").delete().eq("business_id", businessId).eq("provider", "email_domain");
  const domain = (data?.meta as EmailDomainInfo | undefined)?.domain;
  if (domain && !isOurDomain(domain) && process.env.BREVO_API_KEY) {
    await brevo(`/senders/domains/${encodeURIComponent(domain)}`, { method: "DELETE" }).catch((e) => console.warn("dominio brevo", domain, e));
  }
}

/** Mittente delle email ai clienti di un'attività: il suo indirizzo se il dominio è autenticato, altrimenti null. */
export async function customSender(businessId: string): Promise<string | null> {
  const db = createAdminClient();
  const { data } = await db.from("integrations").select("status, meta").eq("business_id", businessId).eq("provider", "email_domain").maybeSingle();
  if (data?.status !== "connected") return null;
  return (data.meta as EmailDomainInfo | null)?.from ?? null;
}

/** Giro del mattino: ricontrolla i domini in attesa, così chi ha messo i DNS e si è dimenticato di premere «Verifica» è servito lo stesso. */
export async function recheckPendingDomains() {
  if (!process.env.BREVO_API_KEY) return 0;
  const db = createAdminClient();
  const { data } = await db.from("integrations").select("business_id").eq("provider", "email_domain").eq("status", "pending");
  let ok = 0;
  for (const r of data ?? []) {
    try {
      if ((await checkEmailDomain(r.business_id)).connected) ok++;
    } catch (e) {
      console.error("dominio email", r.business_id, e);
    }
  }
  return ok;
}
