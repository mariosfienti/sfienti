import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Feed iCal in sola lettura: il titolare lo aggiunge a Google Calendar o al Calendario di iPhone
 * ("aggiungi calendario da URL") e vede gli appuntamenti fissati da Clarillo.
 * Il token nell'indirizzo fa da password.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const clean = token.replace(/\.ics$/, "");
  if (!/^[a-f0-9]{36}$/.test(clean)) return new Response("Not found", { status: 404 });

  const db = createAdminClient();
  const { data: business } = await db.from("businesses").select("id, name").eq("calendar_token", clean).maybeSingle();
  if (!business) return new Response("Not found", { status: 404 });

  const since = new Date(Date.now() - 30 * 24 * 3600_000).toISOString();
  const { data: appts } = await db
    .from("appointments")
    .select("id, title, starts_at, ends_at, location, notes, status, created_at, contacts(name, phone)")
    .eq("business_id", business.id)
    .gte("starts_at", since)
    .order("starts_at")
    .limit(1000);

  const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  // Le righe iCal vanno spezzate a 75 caratteri
  const fold = (line: string) => line.match(/.{1,73}/g)!.join("\r\n ");

  const events = (appts ?? []).map((a) => {
    const c = a.contacts as unknown as { name: string | null; phone: string | null } | null;
    const desc = [c?.name && `Cliente: ${c.name}`, c?.phone && `Telefono: +${c.phone}`, a.notes].filter(Boolean).join("\n");
    return [
      "BEGIN:VEVENT",
      `UID:${a.id}@clarillo`,
      `DTSTAMP:${stamp(a.created_at)}`,
      `DTSTART:${stamp(a.starts_at)}`,
      `DTEND:${stamp(a.ends_at)}`,
      `SUMMARY:${esc(a.title)}`,
      a.location && `LOCATION:${esc(a.location)}`,
      desc && `DESCRIPTION:${esc(desc)}`,
      `STATUS:${a.status === "annullato" ? "CANCELLED" : "CONFIRMED"}`,
      "END:VEVENT",
    ].filter(Boolean).map((l) => fold(l as string)).join("\r\n");
  });

  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Clarillo//Agenda//IT",
    "CALSCALE:GREGORIAN",
    fold(`X-WR-CALNAME:${esc(`${business.name} (Clarillo)`)}`),
    "X-WR-TIMEZONE:Europe/Rome",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");

  return new Response(body + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=300" },
  });
}
