import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { createBusiness } from "./actions";
import { QUESTIONS } from "./questions";

export default async function Onboarding() {
  const { user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (business) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-2xl font-bold">Raccontaci la tua attività</h1>
      <p className="mt-2 text-neutral-500">Due minuti. Puoi sempre cambiare le risposte dopo.</p>
      <form action={createBusiness} className="mt-8 space-y-5">
        {QUESTIONS.map((q) => (
          <label key={q.id} className="block">
            <span className="text-sm font-medium">{q.label}</span>
            <textarea
              name={q.id} rows={q.id === "name" ? 1 : 2} required={q.id === "name"}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700"
            />
          </label>
        ))}
        <button className="rounded-lg bg-neutral-900 px-5 py-2 text-white dark:bg-white dark:text-neutral-900">
          Fatto, presentami il team
        </button>
      </form>
    </main>
  );
}
