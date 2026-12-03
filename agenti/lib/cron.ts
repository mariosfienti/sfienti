import crypto from "node:crypto";

/** Le chiamate pianificate (Coolify) si autenticano con "Authorization: Bearer $CRON_SECRET". */
export function isCronAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  return !!secret && given.length === expected.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
