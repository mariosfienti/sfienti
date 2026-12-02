const dateFmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Rome" });
const timeFmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });

export const formatDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : "");
export const formatDateTime = (iso: string) => timeFmt.format(new Date(iso));
/** "2026-12-03T12:00:00Z" → "2026-12-03" per gli <input type="date">. */
export const toDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : "");
/** 393331234567 → +39 333 123 4567 */
export const formatPhone = (p: string | null) =>
  !p ? "" : p.startsWith("39") && p.length === 12 ? `+39 ${p.slice(2, 5)} ${p.slice(5, 8)} ${p.slice(8)}` : `+${p}`;
