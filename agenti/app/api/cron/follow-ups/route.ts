import { NextResponse } from "next/server";
import { runFollowUps } from "@/lib/agent/followups";
import { isCronAuthorized } from "@/lib/cron";

export const maxDuration = 300;

/**
 * Da chiamare una volta al giorno (es. alle 8:30) da un pianificatore:
 *   curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<dominio>/api/cron/follow-ups
 */
export async function POST(request: Request) {
  if (!isCronAuthorized(request)) return new Response("Unauthorized", { status: 401 });
  return NextResponse.json(await runFollowUps());
}
