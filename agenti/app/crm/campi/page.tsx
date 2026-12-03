import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { FIELD_TYPES, readFields } from "@/lib/crm-fields";
import { addField, removeField } from "./actions";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";

export default async function Campi({ searchParams }: { searchParams: Promise<{ errore?: string }> }) {
  const { user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { errore } = await searchParams;
  const fields = readFields(business.custom_fields);

  return (
    <>
      <Nav current="/crm" />
      <main className="mx-auto max-w-2xl px-4 py-6 text-sm">
        <Link href="/crm" className="text-neutral-500">← Contatti</Link>
        <h1 className="mt-2 text-2xl font-bold">Campi della scheda contatto</h1>
        <p className="mt-1 text-neutral-500">
          Aggiungi le informazioni che contano nel tuo lavoro: metri quadri, data del matrimonio, budget, modello dell&apos;auto.
          Gli agenti le compilano dalle conversazioni.
        </p>
        {errore && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-950 dark:text-red-200">{errore}</p>}
        <ul className="mt-6 divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
          {fields.length === 0 && <li className="p-4 text-neutral-500">Nessun campo personalizzato.</li>}
          {fields.map((f) => (
            <li key={f.key} className="flex items-center justify-between p-4">
              <span><span className="font-medium">{f.label}</span> <span className="text-neutral-500">· {FIELD_TYPES.find((t) => t.id === f.type)?.label}</span></span>
              <form action={removeField}><input type="hidden" name="key" value={f.key} /><button className="text-red-600 underline">Togli</button></form>
            </li>
          ))}
        </ul>
        <form action={addField} className="mt-6 grid gap-3 rounded-xl border border-neutral-200 p-4 sm:grid-cols-[1fr_160px_auto] sm:items-end dark:border-neutral-800">
          <label className="block">Nome del campo<input name="label" required maxLength={40} placeholder="Metri quadri" className={campo} /></label>
          <label className="block">Tipo<select name="type" className={campo}>{FIELD_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">Aggiungi</button>
        </form>
        <p className="mt-6 text-neutral-500">Hai già i clienti in un Excel? <Link href="/crm/importa" className="underline">Importali</Link>.</p>
      </main>
    </>
  );
}
