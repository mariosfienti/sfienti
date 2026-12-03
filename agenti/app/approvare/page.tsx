import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import Approvazioni from "@/components/Approvazioni";

export const metadata = { title: "Da approvare" };

export default async function DaApprovare() {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { data: actions } = await supabase.from("pending_actions").select("*").eq("business_id", business.id)
    .in("status", ["pending", "failed"]).order("created_at", { ascending: false }).limit(50);

  return (
    <>
      <Nav current="/approvare" />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-bold">Da approvare</h1>
        <p className="mt-1 text-sm text-neutral-500">Messaggi, preventivi e pubblicazioni partono solo quando dici «sì, fallo».</p>
        <Approvazioni actions={actions ?? []} />
      </main>
    </>
  );
}
