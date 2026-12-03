import { NextResponse } from "next/server";
import { getSession } from "@/lib/supabase/server";
import { handleGoogleCallback } from "@/lib/channels/google";
import { checkOAuthState } from "@/lib/oauth-state";

// Dietro il proxy di Coolify request.url ha l'indirizzo interno: i redirect partono da quello pubblico.
const base = (r: Request) => process.env.NEXT_PUBLIC_SITE_URL || r.url;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const back = (q: string) => NextResponse.redirect(new URL(`/collegamenti?${q}`, base(request)));
  const { business } = await getSession();
  if (!business) return NextResponse.redirect(new URL("/auth/login", base(request)));
  if (!(await checkOAuthState("google", url.searchParams.get("state")))) return back("errore=" + encodeURIComponent("Collegamento scaduto, riprova"));
  const code = url.searchParams.get("code");
  if (!code) return back("errore=" + encodeURIComponent("Collegamento annullato"));
  try {
    await handleGoogleCallback(business.id, code);
  } catch (e) {
    console.error("google callback", business.id, e);
    return back("errore=" + encodeURIComponent(e instanceof Error ? e.message : "Collegamento non riuscito"));
  }
  return back("collegato=google");
}
