import { escapeHtml, sendEmail } from "@/lib/email";
import { ownerEmail } from "@/lib/owner";
import { euro } from "@/lib/quotes";
import { buildReport, reportRows, type Report } from "@/lib/stats";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://clarillo.com";

/** Lunedì in Italia (il cron gira ogni mattina: il report parte solo il lunedì). */
export function isMondayInRome(d = new Date()) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", weekday: "short" }).format(d) === "Mon";
}

const freccia = (d: number | null) => (d === null ? "" : d > 0 ? ` <span style="color:#1F9D5B">+${d}%</span>` : d < 0 ? ` <span style="color:#C2410C">${d}%</span>` : " =");

export function weeklyHtml(name: string, r: Report) {
  const righe = reportRows(r)
    .map((x) => `<tr><td style="padding:6px 0">${x.label}</td><td style="padding:6px 0;text-align:right;font-weight:600">${x.now}${freccia(x.delta)}</td></tr>`)
    .join("");
  const valore = r.current.valoreAccettato
    ? `<p style="margin:16px 0 0">Lavori accettati per <b>${euro(r.current.valoreAccettato)}</b>.</p>`
    : "";
  const consigli = r.consigli.length
    ? `<h3 style="margin:28px 0 8px;font-size:16px">Cosa farei questa settimana</h3><ol style="margin:0;padding-left:18px">${r.consigli.map((c) => `<li style="margin:6px 0">${escapeHtml(c)}</li>`).join("")}</ol>`
    : "";
  return `<div style="font-family:system-ui,sans-serif;color:#0F1730;max-width:560px">
<h2 style="margin:0">La settimana di ${escapeHtml(name)}</h2>
<p style="color:#566074;margin:4px 0 16px">Ultimi 7 giorni, confrontati con i 7 precedenti.</p>
<table style="width:100%;border-collapse:collapse;font-size:15px">${righe}</table>
${valore}
${consigli}
<p style="margin-top:28px"><a href="${SITE}/numeri" style="background:#0A1024;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">Vedi tutti i numeri</a></p>
<p style="color:#8C97B8;font-size:12px;margin-top:24px">Puoi spegnere questa email nella pagina Numeri.</p>
</div>`;
}

/** Report settimanale al titolare. Se la settimana è stata vuota non manda niente. */
export async function sendWeeklyReport(b: { id: string; name: string; notify_email: string | null }) {
  const r = await buildReport(b.id, 7);
  const c = r.current;
  const vuota = !c.nuoviContatti && !c.conversazioni && !c.preventiviCreati && !c.appuntamenti && !r.consigli.length;
  if (vuota) return false;
  const to = await ownerEmail(b.id, b.notify_email);
  if (!to) return false;
  return sendEmail({ to, subject: `${b.name}: ${c.nuoviContatti} contatti nuovi questa settimana`, html: weeklyHtml(b.name, r) });
}
