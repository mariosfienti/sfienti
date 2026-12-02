import Stripe from "stripe";

// Creato al primo uso, non all'avvio: così la build funziona anche senza le chiavi.
let client: Stripe | null = null;
export function getStripe() {
  if (!client) {
    if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY mancante");
    client = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return client;
}

export const PRICES = {
  monthly: process.env.STRIPE_PRICE_MONTHLY!,
  yearly: process.env.STRIPE_PRICE_YEARLY!,
} as const;

export async function createCheckout(businessId: string, plan: keyof typeof PRICES, email: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return getStripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: PRICES[plan], quantity: 1 }],
    customer_email: email,
    client_reference_id: businessId,
    metadata: { businessId, plan },
    subscription_data: { metadata: { businessId, plan } },
    success_url: `${site}/dashboard?attivato=1`,
    cancel_url: `${site}/dashboard`,
  });
}
