"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

export type LeadState = { status: "idle" | "ok" | "error"; message?: string };

const Lead = z.object({
  name: z.string().trim().min(2, "Scrivi il tuo nome.").max(120),
  business_name: z.string().trim().min(2, "Scrivi il nome della tua attività.").max(160),
  sector: z.string().trim().max(120).optional(),
  email: z.string().trim().email("Controlla l'indirizzo email."),
  phone: z.string().trim().max(40).optional(),
  message: z.string().trim().max(2000).optional(),
});

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function submitLead(_prev: LeadState, formData: FormData): Promise<LeadState> {
  // Campo nascosto: le persone lo lasciano vuoto, i bot spesso no.
  if (String(formData.get("sito_web") ?? "")) return { status: "ok" };

  if (formData.get("privacy") !== "on") {
    return { status: "error", message: "Per inviare la candidatura serve il consenso al trattamento dei dati." };
  }

  const parsed = Lead.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Controlla i campi del modulo." };
  }
  const lead = parsed.data;

  const db = createAdminClient();
  const { error } = await db.from("leads").insert({ ...lead, consent_at: new Date().toISOString() });
  if (error) {
    console.error("lead", error);
    return { status: "error", message: "Invio non riuscito. Riprova tra qualche minuto o scrivici via email." };
  }

  // Avviso via email, se Brevo è configurato. Se fallisce la candidatura resta comunque salvata.
  const { BREVO_API_KEY, BREVO_SENDER_EMAIL, LEAD_NOTIFY_EMAIL } = process.env;
  if (BREVO_API_KEY && BREVO_SENDER_EMAIL && LEAD_NOTIFY_EMAIL) {
    const rows = Object.entries(lead)
      .filter(([, v]) => v)
      .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#566074">${k}</td><td>${escape(String(v))}</td></tr>`)
      .join("");
    await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { name: "Clarillo", email: BREVO_SENDER_EMAIL },
        to: [{ email: LEAD_NOTIFY_EMAIL }],
        replyTo: { email: lead.email, name: lead.name },
        subject: `Nuova candidatura: ${lead.business_name}`,
        htmlContent: `<p>Nuova candidatura alla fase pilota.</p><table>${rows}</table>`,
      }),
    }).catch((e) => console.error("lead email", e));
  }

  return { status: "ok" };
}
