import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import { readFields } from "@/lib/crm-fields";
import { importContacts } from "./actions";

export default async function Importa({ searchParams }: { searchParams: Promise<{ errore?: string; fatto?: string; saltati?: string }> }) {
  const { user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  const { errore, fatto, saltati } = await searchParams;
  const fields = readFields(business.custom_fields);

  return (
    <>
      <Nav current="/crm" />
      <main className="mx-auto max-w-2xl px-4 py-6 text-sm">
        <Link href="/crm" className="text-neutral-500">← Contatti</Link>
        <h1 className="mt-2 text-2xl font-bold">Importa contatti</h1>
        <p className="mt-1 text-neutral-500">
          Da Excel o Google Fogli: <i>File → Salva con nome / Scarica → CSV</i>. La prima riga deve avere i nomi delle colonne.
        </p>
        {fatto && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-green-800 dark:bg-green-950 dark:text-green-200">Importati {fatto} contatti.{Number(saltati) > 0 ? ` ${saltati} righe saltate (già presenti o vuote).` : ""}</p>}
        {errore && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-950 dark:text-red-200">{errore}</p>}
        <form action={importContacts} className="mt-6 space-y-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <input type="file" name="file" accept=".csv,text/csv" required className="block w-full" />
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-white dark:bg-white dark:text-neutral-900">Importa</button>
        </form>
        <h2 className="mt-8 font-semibold">Colonne che riconosco</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-neutral-600 dark:text-neutral-400">
          <li><b>Nome</b> (anche Nome e Cognome separati), <b>Telefono</b> o Cellulare, <b>Email</b>, <b>Note</b>, <b>Fase</b></li>
          {fields.length > 0 && <li>I tuoi campi: {fields.map((f) => f.label).join(", ")}</li>}
          <li>Le altre colonne finiscono nelle note del contatto.</li>
          <li>Se un numero è già nei contatti, quella riga viene saltata.</li>
        </ul>
      </main>
    </>
  );
}
