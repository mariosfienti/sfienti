import { NextResponse } from "next/server";
import { getSession } from "@/lib/supabase/server";
import { googleConfigured, googleLoginUrl } from "@/lib/channels/google";
import { newOAuthState } from "@/lib/oauth-state";

// Dietro il proxy di Coolify request.url ha l'indirizzo interno: i redirect partono da quello pubblico.
const base = (r: Request) => process.env.NEXT_PUBLIC_SITE_URL || r.url;

export async function GET(request: Request) {
  const { business } = await getSession();
  if (!business) return NextResponse.redirect(new URL("/auth/login", base(request)));
  if (!googleConfigured()) return NextResponse.redirect(new URL("/collegamenti?errore=" + encodeURIComponent("Collegamento a Google non ancora attivo"), base(request)));
  return NextResponse.redirect(googleLoginUrl(await newOAuthState("google")));
}
