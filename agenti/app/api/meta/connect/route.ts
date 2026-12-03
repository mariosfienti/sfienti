import { NextResponse } from "next/server";
import { getSession } from "@/lib/supabase/server";
import { metaConfigured, metaLoginUrl } from "@/lib/channels/meta-accounts";
import { newOAuthState } from "@/lib/oauth-state";

// Dietro il proxy di Coolify request.url ha l'indirizzo interno: i redirect partono da quello pubblico.
const base = (r: Request) => process.env.NEXT_PUBLIC_SITE_URL || r.url;

/** Porta il titolare al login di Facebook per collegare Pagina, Instagram e account pubblicitario. */
export async function GET(request: Request) {
  const { business } = await getSession();
  if (!business) return NextResponse.redirect(new URL("/auth/login", base(request)));
  if (!metaConfigured()) return NextResponse.redirect(new URL("/collegamenti?errore=" + encodeURIComponent("Collegamento a Facebook non ancora attivo"), base(request)));
  return NextResponse.redirect(metaLoginUrl(await newOAuthState("meta")));
}
