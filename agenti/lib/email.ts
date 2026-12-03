/**
 * Email transazionali via Brevo (riepiloghi, avvisi). Se mancano le chiavi non fa nulla
 * e lo dice nel log: in sviluppo si può lavorare senza.
 */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: { email: string; name?: string };
  /** Nome del mittente: per le newsletter è il nome dell'attività. */
  senderName?: string;
  headers?: Record<string, string>;
}) {
  const { BREVO_API_KEY, BREVO_SENDER_EMAIL } = process.env;
  if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
    console.warn("email non inviata: mancano BREVO_API_KEY o BREVO_SENDER_EMAIL", opts.subject);
    return false;
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: { name: opts.senderName ?? process.env.NEXT_PUBLIC_APP_NAME ?? "Clarillo", email: BREVO_SENDER_EMAIL },
      to: [{ email: opts.to }],
      replyTo: opts.replyTo,
      subject: opts.subject,
      htmlContent: opts.html,
      headers: opts.headers,
    }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
  return true;
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Indirizzo email plausibile (controllo leggero: la verifica vera la fa il server di posta). */
export const isEmail = (s: string) => /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,}$/i.test(s.trim());
