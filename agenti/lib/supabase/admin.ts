import { createClient } from "@supabase/supabase-js";

/**
 * Client con service role: salta le RLS. Usarlo SOLO lato server,
 * per webhook, esecuzione delle azioni approvate e crediti.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
}
