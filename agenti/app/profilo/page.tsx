import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { saveProfile } from "./actions";
import { SECTIONS } from "./fields";

export default async function Profilo({ searchParams }: { searchParams: Promise<{ salvato?: string; errore?: string }> }) {
  const { user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");

  const { salvato, errore } = await searchParams;
  const profile = (business.profile ?? {}) as Record<string, string>;
  const value = (id: string) => profile[id] ?? business[id] ?? "";

  return (
    <>
      <Nav current="/profilo" />
      <main className="mx-auto max-w-2xl px-4 py-6">
        <h1 className="text-2xl font-bold">Profilo dell&apos;attività</h1>
        <p className="mt-2 text-sm text-neutral-500">
          È quello che gli agenti sanno di te. Più è preciso, meno inventano: ogni modifica vale dalla risposta successiva.
        </p>

        {salvato && (
          <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
            Salvato. Gli agenti useranno le nuove informazioni da subito.
          </p>
        )}
        {errore === "nome" && <p className="mt-4 text-sm text-red-600">Il nome dell&apos;attività è obbligatorio.</p>}

        <form action={saveProfile} className="mt-6 space-y-10">
          {SECTIONS.map((section) => (
            <fieldset key={section.title} className="space-y-4">
              <legend className="mb-2 font-semibold">{section.title}</legend>
              {section.fields.map((f) => (
                <label key={f.id} className="block">
                  <span className="text-sm font-medium">{f.label}</span>
                  {f.hint && <span className="mt-0.5 block text-xs text-neutral-500">{f.hint}</span>}
                  <textarea
                    name={f.id}
                    rows={f.rows ?? 2}
                    defaultValue={value(f.id)}
                    required={f.id === "name"}
                    maxLength={4000}
                    className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700"
                  />
                </label>
              ))}
            </fieldset>
          ))}
          <div className="sticky bottom-0 -mx-4 border-t border-neutral-200 bg-white px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950">
            <button className="rounded-lg bg-neutral-900 px-5 py-2 text-white dark:bg-white dark:text-neutral-900">Salva</button>
          </div>
        </form>
      </main>
    </>
  );
}
