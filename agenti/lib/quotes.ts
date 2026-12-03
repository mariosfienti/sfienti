import { createAdminClient } from "@/lib/supabase/admin";
import { isInWhatsappWindow } from "@/lib/agent/window";
import { notifyApprovalLater } from "@/lib/push";

export type QuoteItem = { descrizione: string; quantita: number; prezzo: number }; // prezzo unitario IVA inclusa

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";
export const quoteUrl = (token: string) => `${SITE}/preventivo/${token}`;

export const euro = (n: number) => n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });

/** Totale IVA inclusa, imponibile e IVA scorporata. */
export function totals(items: QuoteItem[], vatRate: number) {
  const totale = Math.round(items.reduce((s, i) => s + i.quantita * i.prezzo, 0) * 100) / 100;
  const imponibile = Math.round((totale / (1 + vatRate / 100)) * 100) / 100;
  return { totale, imponibile, iva: Math.round((totale - imponibile) * 100) / 100 };
}

export function cleanItems(raw: unknown): QuoteItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((i) => ({
      descrizione: String(i?.descrizione ?? "").trim().slice(0, 500),
      quantita: Math.max(0, Number(i?.quantita) || 0),
      prezzo: Math.round((Number(i?.prezzo) || 0) * 100) / 100,
    }))
    .filter((i) => i.descrizione && i.quantita > 0)
    .slice(0, 50);
}

export async function createQuote(opts: {
  businessId: string;
  title: string;
  items: QuoteItem[];
  contactId?: string | null;
  notes?: string | null;
  validDays?: number;
  vatRate?: number;
}) {
  const db = createAdminClient();
  const valid = new Date(Date.now() + (opts.validDays ?? 30) * 86400_000).toISOString().slice(0, 10);
  // Due preventivi creati nello stesso istante possono prendere lo stesso numero: si riprova.
  for (let tentativo = 0; tentativo < 3; tentativo++) {
    const { data: number, error: e1 } = await db.rpc("next_quote_number", { b: opts.businessId });
    if (e1) throw e1;
    const { data, error } = await db
      .from("quotes")
      .insert({
        business_id: opts.businessId,
        contact_id: opts.contactId ?? null,
        number,
        title: opts.title,
        items: opts.items,
        notes: opts.notes ?? null,
        valid_until: valid,
        vat_rate: opts.vatRate ?? 22,
      })
      .select("id, number, public_token")
      .single();
    if (!error) return data as { id: string; number: number; public_token: string };
    if (error.code !== "23505") throw error;
  }
  throw new Error("Non riesco a numerare il preventivo, riprova");
}

/**
 * Prepara l'invio del preventivo su WhatsApp. Se `approved` è vero (il titolare ha premuto
 * "Manda" nella pagina del preventivo) l'azione nasce già approvata.
 */
export async function proposeSendQuote(businessId: string, quoteId: string, approved = false) {
  const db = createAdminClient();
  const { data: q } = await db
    .from("quotes")
    .select("id, number, title, public_token, contacts(id, name, phone), businesses(name)")
    .eq("id", quoteId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (!q) return { ok: false as const, reason: "Preventivo non trovato" };
  const c = q.contacts as unknown as { id: string; name: string | null; phone: string | null } | null;
  const bizName = (q.businesses as unknown as { name: string }).name;
  if (!c?.phone) return { ok: false as const, reason: "Il preventivo non è collegato a un cliente con WhatsApp" };

  const link = quoteUrl(q.public_token);
  const nome = c.name?.split(" ")[0];
  const text = `${nome ? `Ciao ${nome}` : "Buongiorno"}, ecco il preventivo n. ${q.number} di ${bizName}: ${link}\nDalla pagina puoi anche accettarlo con un tocco. Per qualsiasi dubbio scrivici qui.`;

  const payload: Record<string, unknown> = { to: c.phone, text, contact_id: c.id, quote_id: q.id };
  if (!(await isInWhatsappWindow(businessId, c.phone))) {
    const name = process.env.WHATSAPP_QUOTE_TEMPLATE;
    if (!name) return { ok: false as const, reason: "Il cliente non scrive da più di 24 ore e manca il modello WhatsApp per i preventivi: mandagli il link a mano" };
    payload.template = { name, language: process.env.WHATSAPP_QUOTE_TEMPLATE_LANG ?? "it", params: [nome || "di nuovo", bizName, link] };
  }

  const { data, error } = await db
    .from("pending_actions")
    .insert({
      business_id: businessId,
      agent: "quotes",
      type: "send_whatsapp",
      title: `Manda il preventivo n. ${q.number} a ${c.name || c.phone}`,
      payload,
      ...(approved ? { status: "approved", decided_at: new Date().toISOString() } : {}),
    })
    .select("id")
    .single();
  if (error) throw error;
  if (!approved) notifyApprovalLater(businessId, `Preventivo n. ${q.number} per ${c.name || c.phone}: lo mando su WhatsApp?`);
  return { ok: true as const, actionId: data.id as string };
}
