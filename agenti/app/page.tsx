import Link from "next/link";

const name = process.env.NEXT_PUBLIC_APP_NAME ?? "Agenti";

const steps = [
  ["Raccontaci la tua attività", "Dieci domande, due minuti: prodotti, clienti, zona, tono."],
  ["Il Manager fa un piano", "Studia la concorrenza locale e propone 4 settimane di azioni."],
  ["Tu dici \"sì, fallo\"", "Niente parte senza il tuo ok, soprattutto se costa."],
  ["Il team lavora", "Risponde su WhatsApp, aggiorna il CRM, prepara post e follow-up."],
];

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-16">
      <nav className="mb-16 flex items-center justify-between">
        <span className="text-lg font-semibold">{name}</span>
        <Link href="/auth/login" className="text-sm underline">Accedi</Link>
      </nav>

      <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
        Un team di agenti IA che risponde subito ai tuoi clienti e ti porta nuovi contatti.
      </h1>
      <p className="mt-6 text-lg text-neutral-600 dark:text-neutral-400">
        Per le piccole attività senza un reparto marketing. Parli con il Manager, lui coordina il resto.
      </p>
      <Link href="/auth/login" className="mt-8 inline-block rounded-lg bg-neutral-900 px-5 py-3 text-white dark:bg-white dark:text-neutral-900">
        Inizia ora
      </Link>

      <section className="mt-20 grid gap-6 sm:grid-cols-2">
        {steps.map(([title, text], i) => (
          <div key={title} className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
            <div className="text-sm text-neutral-500">Passo {i + 1}</div>
            <h2 className="mt-1 font-semibold">{title}</h2>
            <p className="mt-2 text-neutral-600 dark:text-neutral-400">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-20 grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 p-6 dark:border-neutral-800">
          <h2 className="font-semibold">Mensile</h2>
          <p className="mt-2 text-3xl font-bold">99 €<span className="text-base font-normal">/mese</span></p>
          <p className="mt-2 text-sm text-neutral-500">1.000 crediti al mese, disdici quando vuoi.</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-6 dark:border-neutral-800">
          <h2 className="font-semibold">Annuale</h2>
          <p className="mt-2 text-3xl font-bold">799 €<span className="text-base font-normal">/anno</span></p>
          <p className="mt-2 text-sm text-neutral-500">Quattro mesi gratis.</p>
        </div>
      </section>
    </main>
  );
}
