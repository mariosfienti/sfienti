import { createAdminClient } from "@/lib/supabase/admin";
import { addDays, formatRome, isoToRome, romeToIso, todayInRome } from "@/lib/dates";

export type Appointment = {
  id: string;
  contact_id: string | null;
  title: string;
  starts_at: string;
  ends_at: string;
  location: string | null;
  notes: string | null;
  status: string;
};

/** Appuntamenti confermati tra due giorni italiani (inclusi). */
export async function listAppointments(businessId: string, from = todayInRome(), days = 14) {
  const db = createAdminClient();
  const { data, error } = await db
    .from("appointments")
    .select("id, contact_id, title, starts_at, ends_at, location, notes, status")
    .eq("business_id", businessId)
    .eq("status", "confermato")
    .gte("starts_at", romeToIso(from, "00:00"))
    .lt("starts_at", romeToIso(addDays(from, days), "00:00"))
    .order("starts_at");
  if (error) throw error;
  return (data ?? []) as Appointment[];
}

export class SlotTakenError extends Error {
  constructor(public conflict: Appointment | null) {
    super(conflict ? `Orario occupato: c'è già "${conflict.title}" (${formatRome(conflict.starts_at)})` : "Orario appena occupato da un altro appuntamento");
  }
}

/**
 * Fissa un appuntamento. Rifiuta se si sovrappone a uno già confermato:
 * l'agente deve proporre un altro orario invece di creare doppioni.
 */
export async function bookAppointment(opts: {
  businessId: string;
  date: string; // YYYY-MM-DD, ora italiana
  time: string; // HH:MM
  durationMinutes: number;
  title: string;
  contactId?: string | null;
  location?: string | null;
  notes?: string | null;
  createdBy: string;
}) {
  const db = createAdminClient();
  const starts = romeToIso(opts.date, opts.time);
  const ends = new Date(new Date(starts).getTime() + opts.durationMinutes * 60_000).toISOString();
  if (new Date(starts).getTime() < Date.now() - 5 * 60_000) throw new Error("Non si può fissare un appuntamento nel passato");

  const { data: overlap, error: e1 } = await db
    .from("appointments")
    .select("id, contact_id, title, starts_at, ends_at, location, notes, status")
    .eq("business_id", opts.businessId)
    .eq("status", "confermato")
    .lt("starts_at", ends)
    .gt("ends_at", starts)
    .limit(1);
  if (e1) throw e1;
  if (overlap?.length) throw new SlotTakenError(overlap[0] as Appointment);

  const { data, error } = await db
    .from("appointments")
    .insert({
      business_id: opts.businessId,
      contact_id: opts.contactId ?? null,
      title: opts.title,
      starts_at: starts,
      ends_at: ends,
      location: opts.location ?? null,
      notes: opts.notes ?? null,
      created_by: opts.createdBy,
    })
    .select("id")
    .single();
  if (error?.code === "23P01") throw new SlotTakenError(null);
  if (error) throw error;
  return { id: data.id as string, starts_at: starts, ends_at: ends };
}

/** Riassunto leggibile per l'agente: giorno, ora, durata. */
export function describeSlot(a: { starts_at: string; ends_at: string }) {
  const s = isoToRome(a.starts_at), e = isoToRome(a.ends_at);
  return `${s.date} ${s.time}-${e.time}`;
}
