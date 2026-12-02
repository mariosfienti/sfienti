import { after, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseIncoming, sendText, verifySignature } from "@/lib/channels/whatsapp";
import { runAgent } from "@/lib/agent/orchestrator";

export const maxDuration = 120;

/** Verifica del webhook richiesta da Meta in fase di configurazione. */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  if (p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

/** Messaggi in arrivo: risponde subito a Meta (200) e lavora dopo, con after(). */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get("x-hub-signature-256"))) {
    return new Response("Bad signature", { status: 401 });
  }
  const incoming = parseIncoming(JSON.parse(raw));

  after(async () => {
    const db = createAdminClient();
    for (const msg of incoming) {
      try {
        const { data: business } = await db
          .from("businesses")
          .select("id, profile")
          .eq("whatsapp_phone_number_id", msg.phoneNumberId)
          .maybeSingle();
        if (!business) continue;

        const { data: contact } = await db
          .from("contacts")
          .upsert(
            { business_id: business.id, phone: msg.from, name: msg.name, source: "whatsapp" },
            { onConflict: "business_id,phone", ignoreDuplicates: false },
          )
          .select("id")
          .single();

        const { data: conv } = await db
          .from("conversations")
          .upsert(
            { business_id: business.id, channel: "whatsapp", external_id: msg.from, contact_id: contact?.id },
            { onConflict: "business_id,channel,external_id" },
          )
          .select("id")
          .single();
        if (!conv) continue;

        const reply = await runAgent({
          businessId: business.id,
          conversationId: conv.id,
          mode: "customer",
          text: msg.text,
          customerPhone: msg.from,
        });
        if (!reply) continue;

        // Risposta automatica se il titolare l'ha attivata, altrimenti finisce tra le azioni da approvare.
        if (business.profile?.autoReply === true) {
          await sendText(msg.phoneNumberId, msg.from, reply);
        } else {
          await db.from("pending_actions").insert({
            business_id: business.id,
            agent: "whatsapp_reply",
            type: "send_whatsapp",
            title: `Rispondi a ${msg.name ?? msg.from}`,
            payload: { to: msg.from, text: reply },
          });
        }
      } catch (e) {
        // TODO: coda con retry (es. Inngest) invece di loggare e basta
        console.error("whatsapp webhook", msg.id, e);
      }
    }
  });

  return NextResponse.json({ ok: true });
}
