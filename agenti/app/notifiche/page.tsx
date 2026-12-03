import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import AttivaNotifiche from "@/components/AttivaNotifiche";
import { PUSH_KINDS, pushConfigured } from "@/lib/push";
import { removeDevice, savePushPrefs } from "./actions";

export const metadata = { title: "Notifiche" };

const scheda = "rounded-xl border border-neutral-200 p-5 dark:border-neutral-800";

export default async function Notifiche() {
  const { supabase, user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { data: devices } = await supabase.from("push_subscriptions").select("endpoint, device, created_at, last_used_at").eq("business_id", business.id).order("created_at");
  const prefs = (business.push_prefs ?? {}) as Record<string, boolean>;

  return (
    <>
      <Nav current="/notifiche" />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-bold">Notifiche</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Un avviso sul telefono quando serve te. Tutto il resto lo trovi nell&apos;email del mattino.
        </p>

        <section className={`${scheda} mt-6`}>
          <h2 className="font-semibold">Questo dispositivo</h2>
          {pushConfigured() ? (
            <AttivaNotifiche chiave={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!} />
          ) : (
            <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">In arrivo: le notifiche si attivano a breve.</p>
          )}
        </section>

        <section className={`${scheda} mt-4`}>
          <h2 className="font-semibold">Cosa ti avvisiamo</h2>
          <form action={savePushPrefs} className="mt-3 space-y-3 text-sm">
            {PUSH_KINDS.map((k) => (
              <label key={k.key} className="flex items-start gap-3">
                <input type="checkbox" name={k.key} defaultChecked={prefs[k.key] !== false} className="mt-0.5 h-5 w-5" />
                <span>
                  <span className="font-medium">{k.label}</span>
                  <span className="block text-neutral-500">{k.esempio}</span>
                </span>
              </label>
            ))}
            <button className="min-h-11 rounded-lg bg-neutral-900 px-4 text-white dark:bg-white dark:text-neutral-900">Salva</button>
          </form>
        </section>

        {(devices ?? []).length > 0 && (
          <section className={`${scheda} mt-4`}>
            <h2 className="font-semibold">I tuoi dispositivi</h2>
            <ul className="mt-3 divide-y divide-neutral-200 text-sm dark:divide-neutral-800">
              {(devices ?? []).map((d) => (
                <li key={d.endpoint} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {d.device ?? "Dispositivo"}
                    <span className="block text-neutral-500">
                      attivato il {new Date(d.created_at).toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}
                    </span>
                  </span>
                  <form action={removeDevice}>
                    <input type="hidden" name="endpoint" value={d.endpoint} />
                    <button className="text-red-600 underline">Togli</button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
