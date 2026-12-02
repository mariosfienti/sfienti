import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Client legato all'utente loggato: rispetta le policy RLS. */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // chiamato da un Server Component: i cookie si aggiornano al prossimo request
          }
        },
      },
    },
  );
}

/** Utente corrente e la sua attività (null se non loggato o senza onboarding). */
export async function getSession() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, business: null };
  const { data: member } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (!member) return { supabase, user, business: null };
  const { data: business } = await supabase
    .from("businesses")
    .select("*")
    .eq("id", member.business_id)
    .single();
  return { supabase, user, business };
}
