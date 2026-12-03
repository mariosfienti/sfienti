import { after, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseIncoming, sendText, verifySignature } from "@/lib/channels/whatsapp";
import { runAgent } from "@/lib/agent/orchestrator";
import { recordOutgoingWhatsapp } from "@/lib/agent/actions";
import { getCredentials } from "@/lib/channels/whatsapp-accounts";
import { notifyApprovalLater } from "@/lib/push";
import { notify } from "@/lib/push";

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
          .select("id, auto_reply")
          .eq("whatsapp_phone_number_id", msg.phoneNumberId)
          .maybeSingle();
        if (!business) continue;

        // Crea il contatto solo se è nuovo: non sovrascrive nome e note scritti dal titolare nel CRM.
        const { data: nuovo } = await db
          .from("contacts")
          .upsert(
            { business_id: business.id, phone: msg.from, name: msg.name, source: "whatsapp" },
            { onConflict: "business_id,phone", ignoreDuplicates: true },
          )
          .select("id");
        if (nuovo?.length) {
          void notify(business.id, "contatti", { title: `Nuovo contatto su WhatsApp: ${msg.name ?? "+" + msg.from}`, body: msg.text, url: "/crm", tag: `contatto-${msg.from}` });
        }
        const { data: contact } = await db
          .from("contacts")
          .select("id")
          .eq("business_id", business.id)
          .eq("phone", msg.from)
          .single();

        // Il cliente si è fatto vivo: un follow-up ancora in attesa non ha più senso.
        if (contact) {
          await db
            .from("pending_actions")
            .update({ status: "rejected", result: { reason: "il cliente ha scritto prima" }, decided_at: new Date().toISOString() })
            .eq("business_id", business.id)
            .eq("agent", "follow_up")
            .eq("status", "pending")
            .eq("payload->>contact_id", contact.id);
        }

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
          persistReply: false,
        });
        if (!reply) continue;

        // Risposta automatica se il titolare l'ha attivata, altrimenti finisce tra le azioni da approvare.
        if (business.auto_reply) {
          await sendText(await getCredentials(business.id), msg.from, reply);
          await recordOutgoingWhatsapp(business.id, msg.from, reply);
        } else {
          await db.from("pending_actions").insert({
            business_id: business.id,
            agent: "whatsapp_reply",
            type: "send_whatsapp",
            title: `Rispondi a ${msg.name ?? msg.from}`,
            payload: { to: msg.from, text: reply },
          });
          notifyApprovalLater(business.id, `${msg.name ?? "+" + msg.from} ti ha scritto: la risposta è pronta.`);
        }
      } catch (e) {
        // TODO: coda con retry (es. Inngest) invece di loggare e basta
        console.error("whatsapp webhook", msg.id, e);
      }
    }
  });

  return NextResponse.json({ ok: true });
}
