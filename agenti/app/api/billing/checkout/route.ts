import { NextResponse } from "next/server";
import { getSession } from "@/lib/supabase/server";
import { createCheckout } from "@/lib/billing/stripe";

export async function POST(request: Request) {
  const { user, business } = await getSession();
  if (!user || !business) return NextResponse.redirect(new URL("/auth/login", request.url), 303);

  const form = await request.formData();
  const plan = form.get("plan") === "yearly" ? "yearly" : "monthly";
  const session = await createCheckout(business.id, plan, user.email!);
  return NextResponse.redirect(session.url!, 303);
}
