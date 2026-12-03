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
  /**
   * Indirizzo del mittente. "newsletter" = il nostro indirizzo per le email ai clienti delle attività
   * (NEWSLETTER_SENDER_EMAIL, un sottodominio separato; se manca, BREVO_SENDER_EMAIL).
   * Un indirizzo vero = il dominio autenticato dell'attività: se Brevo lo rifiuta si riprova col nostro.
   */
  senderEmail?: string;
  headers?: Record<string, string>;
}) {
  const { BREVO_API_KEY, BREVO_SENDER_EMAIL } = process.env;
  if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
    console.warn("email non inviata: mancano BREVO_API_KEY o BREVO_SENDER_EMAIL", opts.subject);
    return false;
  }
  const nostro = opts.senderEmail ? process.env.NEWSLETTER_SENDER_EMAIL || BREVO_SENDER_EMAIL : BREVO_SENDER_EMAIL;
  const mittente = opts.senderEmail && opts.senderEmail !== "newsletter" ? opts.senderEmail : nostro;
  const invia = (email: string) =>
    fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { name: opts.senderName ?? process.env.NEXT_PUBLIC_APP_NAME ?? "Clarillo", email },
        to: [{ email: opts.to }],
        replyTo: opts.replyTo,
        subject: opts.subject,
        htmlContent: opts.html,
        headers: opts.headers,
      }),
    });
  let res = await invia(mittente);
  if (!res.ok && res.status === 400 && mittente !== nostro) {
    // Mittente dell'attività non accettato (dominio non più autenticato?): l'email parte comunque, dal nostro indirizzo.
    console.warn("mittente rifiutato, uso il nostro", mittente, await res.text());
    res = await invia(nostro);
  }
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
  return true;
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Indirizzo email plausibile (controllo leggero: la verifica vera la fa il server di posta). */
export const isEmail = (s: string) => /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,}$/i.test(s.trim());
