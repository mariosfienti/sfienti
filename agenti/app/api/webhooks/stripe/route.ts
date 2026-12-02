import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/billing/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { grantCredits, PLAN_CREDITS } from "@/lib/credits";

/**
 * Eventi Stripe:
 * - checkout.session.completed → collega il cliente Stripe all'attività e attiva il piano
 * - invoice.paid               → ricarica i crediti del periodo (primo pagamento e rinnovi)
 * - customer.subscription.deleted → disattiva il piano
 */
export async function POST(request: Request) {
  const raw = await request.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(raw, request.headers.get("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  const db = createAdminClient();

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      const businessId = s.metadata?.businessId;
      const plan = s.metadata?.plan;
      if (businessId && (plan === "monthly" || plan === "yearly")) {
        await db.from("businesses").update({ plan, stripe_customer_id: String(s.customer) }).eq("id", businessId);
      }
      break;
    }
    case "invoice.paid": {
      const inv = event.data.object;
      // I metadati dell'abbonamento arrivano anche se questo evento precede checkout.session.completed.
      const meta = inv.parent?.subscription_details?.metadata;
      const businessId = meta?.businessId;
      const plan = meta?.plan;
      if (!businessId || (plan !== "monthly" && plan !== "yearly")) break;

      // Stripe può ripetere un evento: la stessa fattura non deve ricaricare due volte.
      const { count } = await db.from("credit_ledger").select("id", { count: "exact", head: true })
        .eq("business_id", businessId).eq("reason", "plan_grant").eq("ref", inv.id);
      if (count) break;

      await db.from("businesses").update({ plan, stripe_customer_id: String(inv.customer) }).eq("id", businessId);
      // TODO: per l'annuale, ricaricare 1.000 crediti ogni mese con un job pianificato, non solo al pagamento.
      await grantCredits(businessId, PLAN_CREDITS[plan], "plan_grant", inv.id ?? undefined);
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      await db.from("businesses").update({ plan: "none" }).eq("stripe_customer_id", String(sub.customer));
      break;
    }
  }
  return NextResponse.json({ received: true });
}
