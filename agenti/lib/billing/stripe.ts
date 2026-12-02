import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "");

export const PRICES = {
  monthly: process.env.STRIPE_PRICE_MONTHLY!,
  yearly: process.env.STRIPE_PRICE_YEARLY!,
} as const;

export async function createCheckout(businessId: string, plan: keyof typeof PRICES, email: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return stripe.checkout.sessions.create({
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
