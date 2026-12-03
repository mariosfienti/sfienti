import { after, NextResponse } from "next/server";
import { parseMetaWebhook, verifyMetaSignature } from "@/lib/channels/meta";
import { handleComment, handleSocialMessage } from "@/lib/agent/social";

export const maxDuration = 120;

/** Verifica del webhook (prodotti Messenger e Instagram dell'app Meta). */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const token = process.env.META_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN;
  if (token && p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === token) {
    return new Response(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

/** Messaggi Instagram/Messenger e commenti: risposta immediata a Meta, lavoro dopo. */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyMetaSignature(raw, request.headers.get("x-hub-signature-256"))) {
    return new Response("Bad signature", { status: 401 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const events = parseMetaWebhook(body);

  after(async () => {
    for (const ev of events) {
      try {
        if (ev.kind === "message") await handleSocialMessage(ev);
        else await handleComment(ev);
      } catch (e) {
        console.error("meta webhook", ev.kind, ev.channel, e);
      }
    }
  });
  return NextResponse.json({ ok: true });
}
