import { createAdminClient } from "@/lib/supabase/admin";

/** Listino crediti per azione (stessa logica a consumo del modello analizzato). */
export const CREDIT_COST = {
  customer_turn: 0.1,   // una risposta a un cliente (Haiku, costo ~0,003 €)
  manager_turn: 1,      // un messaggio al Manager (Sonnet, costo ~0,02–0,05 €)
  image: 5,
  video_15s: 100,
  article: 2,
  phone_minute: 4,
} as const;

export const PLAN_CREDITS = { monthly: 1000, yearly: 1000 } as const;

export type CreditReason = keyof typeof CREDIT_COST;

export class InsufficientCreditsError extends Error {
  constructor() {
    super("Crediti esauriti");
  }
}

export async function spendCredits(businessId: string, reason: CreditReason, ref?: string) {
  const db = createAdminClient();
  const { data, error } = await db.rpc("spend_credits", {
    b: businessId,
    amount: CREDIT_COST[reason],
    why: reason,
    r: ref ?? null,
  });
  if (error) {
    if (error.message.includes("insufficient_credits")) throw new InsufficientCreditsError();
    throw error;
  }
  return data as number;
}

export async function grantCredits(businessId: string, amount: number, reason: string, ref?: string) {
  const db = createAdminClient();
  const { error } = await db.rpc("grant_credits", { b: businessId, amount, why: reason, r: ref ?? null });
  if (error) throw error;
}
