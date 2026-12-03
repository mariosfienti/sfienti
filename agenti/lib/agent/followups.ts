import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import { spendCredits, InsufficientCreditsError } from "@/lib/credits";
import { WINDOW_MS } from "@/lib/channels/whatsapp";
import { endOfTodayIso } from "@/lib/dates";
import { notifyApprovalLater } from "@/lib/push";

const client = new Anthropic();
const MODEL = process.env.AGENT_MODEL_CUSTOMER ?? "claude-haiku-5-5";
const MAX_PER_BUSINESS = 20; // tetto giornaliero per attività, tiene sotto controllo costi e spam

const SYSTEM = `Scrivi un messaggio WhatsApp di ricontatto per conto di una piccola attività italiana.
- Usa solo le informazioni fornite (profilo dell'attività, note sul contatto, conversazione): non inventare prezzi, sconti o disponibilità.
- Rispetta sempre le "rules" del profilo.
- Riprendi il punto in cui si era rimasti, in modo naturale e non insistente.
- 2-3 frasi al massimo, tono del profilo, chiudi con una domanda semplice.
- Rispondi solo con il testo del messaggio, senza virgolette né commenti.`;

type Business = { id: string; name: string; sector: string | null; area: string | null; tone: string | null; profile: unknown };
type Contact = { id: string; name: string | null; phone: string; stage: string; notes: string | null };
type Msg = { role: string; content: unknown; created_at: string };

async function draftMessage(business: Business, contact: Contact, history: Msg[]) {
  const transcript = history
    .map((m) => `${m.role === "customer" ? "Cliente" : "Attività"}: ${typeof m.content === "string" ? m.content : ""}`)
    .join("\n");

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "low" },
    system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content: [
          `Attività: ${JSON.stringify({ name: business.name, sector: business.sector, area: business.area, tone: business.tone, profile: business.profile })}`,
          `Contatto: ${JSON.stringify({ name: contact.name, stage: contact.stage, notes: contact.notes })}`,
          `Conversazione recente:\n${transcript || "(nessun messaggio)"}`,
        ].join("\n\n"),
      },
    ],
  });
  if (response.stop_reason === "refusal") return null;
  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}

/**
 * Giro giornaliero dei follow-up: per ogni attività attiva trova i contatti da ricontattare
 * e prepara un messaggio da approvare. Non invia nulla da solo.
 *
 * - Cliente che ha scritto nelle ultime 24 ore → testo libero scritto dall'agente.
 * - Altrimenti → modello WhatsApp approvato da Meta (obbligatorio fuori finestra).
 */
export async function runFollowUps() {
  const db = createAdminClient();
  const summary = { businesses: 0, proposed: 0, skipped: 0, errors: 0 };

  const { data: businesses, error } = await db
    .from("businesses")
    .select("id, name, sector, area, tone, profile")
    .neq("plan", "none");
  if (error) throw error;

  for (const business of businesses ?? []) {
    summary.businesses++;

    const { data: due } = await db
      .from("contacts")
      .select("id, name, phone, stage, notes")
      .eq("business_id", business.id)
      .lte("next_follow_up_at", endOfTodayIso())
      .not("stage", "in", "(vinto,perso)")
      .not("phone", "is", null)
      .order("next_follow_up_at", { ascending: true })
      .limit(MAX_PER_BUSINESS);
    if (!due?.length) continue;

    // Niente doppioni: salta chi ha già un follow-up in attesa di approvazione.
    const { data: open } = await db
      .from("pending_actions")
      .select("payload")
      .eq("business_id", business.id)
      .eq("agent", "follow_up")
      .eq("status", "pending");
    const already = new Set((open ?? []).map((a) => a.payload?.contact_id));

    for (const contact of due as Contact[]) {
      if (already.has(contact.id)) {
        summary.skipped++;
        continue;
      }
      try {
        const { data: conv } = await db
          .from("conversations")
          .select("id")
          .eq("business_id", business.id)
          .eq("channel", "whatsapp")
          .eq("external_id", contact.phone)
          .maybeSingle();
        const { data: rows } = conv
          ? await db
              .from("messages")
              .select("role, content, created_at")
              .eq("conversation_id", conv.id)
              .order("created_at", { ascending: false })
              .limit(20)
          : { data: [] as Msg[] };
        const history = (rows ?? []).reverse();

        const lastFromCustomer = [...history].reverse().find((m) => m.role === "customer");
        const inWindow = !!lastFromCustomer && Date.now() - new Date(lastFromCustomer.created_at).getTime() < WINDOW_MS;
        const who = contact.name || contact.phone;

        let payload: Record<string, unknown>;
        if (inWindow) {
          await spendCredits(business.id, "customer_turn", contact.id);
          const text = await draftMessage(business, contact, history);
          if (!text) {
            summary.skipped++;
            continue;
          }
          payload = { to: contact.phone, text, contact_id: contact.id };
        } else {
          const name = process.env.WHATSAPP_FOLLOWUP_TEMPLATE ?? "ricontatto";
          // Meta rifiuta parametri vuoti: senza nome il modello diventa "Ciao di nuovo, sono ..."
          const params = [contact.name?.split(" ")[0] || "di nuovo", business.name];
          payload = {
            to: contact.phone,
            contact_id: contact.id,
            template: { name, language: process.env.WHATSAPP_FOLLOWUP_TEMPLATE_LANG ?? "it", params },
            text: `Modello WhatsApp "${name}" (il cliente non scrive da più di 24 ore), con: ${params.join(", ")}`,
          };
        }

        const { error: insErr } = await db.from("pending_actions").insert({
          business_id: business.id,
          agent: "follow_up",
          type: "send_whatsapp",
          title: `Ricontatta ${who}`,
          payload,
        });
        if (insErr) throw insErr;
        notifyApprovalLater(business.id, `Ricontatta ${who}: il messaggio è pronto.`);
        summary.proposed++;
      } catch (e) {
        if (e instanceof InsufficientCreditsError) break; // crediti finiti: passa all'attività successiva
        summary.errors++;
        console.error("follow-up", business.id, contact.id, e);
      }
    }
  }
  return summary;
}
