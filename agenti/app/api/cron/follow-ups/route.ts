import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { runFollowUps } from "@/lib/agent/followups";

export const maxDuration = 300;

/**
 * Da chiamare una volta al giorno (es. alle 8:30) da un pianificatore:
 *   curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<dominio>/api/cron/follow-ups
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const ok =
    !!secret &&
    given.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!ok) return new Response("Unauthorized", { status: 401 });

  const summary = await runFollowUps();
  return NextResponse.json(summary);
}
