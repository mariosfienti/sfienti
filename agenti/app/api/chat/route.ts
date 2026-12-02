import { NextResponse } from "next/server";
import { getSession } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { runAgent } from "@/lib/agent/orchestrator";
import { InsufficientCreditsError } from "@/lib/credits";

export const maxDuration = 120;

/** Chat tra il titolare e il Manager. */
export async function POST(request: Request) {
  const { business } = await getSession();
  if (!business) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });

  const { text } = await request.json();
  if (typeof text !== "string" || !text.trim() || text.length > 4000) {
    return NextResponse.json({ error: "Messaggio non valido" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: conv, error } = await db
    .from("conversations")
    .upsert(
      { business_id: business.id, channel: "manager", external_id: "manager" },
      { onConflict: "business_id,channel,external_id" },
    )
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  try {
    const reply = await runAgent({ businessId: business.id, conversationId: conv.id, mode: "manager", text });
    return NextResponse.json({ reply });
  } catch (e) {
    if (e instanceof InsufficientCreditsError) {
      return NextResponse.json({ error: "Crediti esauriti: attiva un piano o ricarica." }, { status: 402 });
    }
    console.error(e);
    return NextResponse.json({ error: "Il Manager non è riuscito a rispondere, riprova." }, { status: 500 });
  }
}
