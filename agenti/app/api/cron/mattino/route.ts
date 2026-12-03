import { NextResponse } from "next/server";
import { runMorning } from "@/lib/agent/morning";
import { isCronAuthorized } from "@/lib/cron";

export const maxDuration = 300;

/** Giro del mattino (promemoria appuntamenti + email di riepilogo). Da chiamare dopo i follow-up. */
export async function POST(request: Request) {
  if (!isCronAuthorized(request)) return new Response("Unauthorized", { status: 401 });
  return NextResponse.json(await runMorning());
}
