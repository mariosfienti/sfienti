import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/supabase/server";
import { connectWhatsapp } from "@/lib/channels/whatsapp-accounts";

const Body = z.object({
  code: z.string().min(1),
  phoneNumberId: z.string().regex(/^\d+$/),
  wabaId: z.string().regex(/^\d+$/),
  coexistence: z.boolean().default(false),
});

/** Riceve dal browser l'esito dell'Embedded Signup e completa il collegamento lato server. */
export async function POST(request: Request) {
  const { business } = await getSession();
  if (!business) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dati del collegamento non validi" }, { status: 400 });

  try {
    const number = await connectWhatsapp(business.id, parsed.data);
    return NextResponse.json({ ok: true, number });
  } catch (e) {
    console.error("connect whatsapp", business.id, e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Collegamento non riuscito" }, { status: 400 });
  }
}
