import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { unsubscribeInfo } from "@/lib/unsubscribe";
import { confirmUnsubscribe } from "./actions";

export const metadata: Metadata = { title: "Disiscrizione", robots: { index: false } };

/**
 * Pagina del link in fondo alle newsletter. Serve un clic su "Disiscrivimi":
 * i filtri antispam che aprono i link da soli non devono disiscrivere nessuno.
 */
export default async function Disiscrizione({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const info = await unsubscribeInfo(token);
  if (!info) notFound();

  return (
    <main className="mx-auto max-w-md px-6 py-20 text-center">
      {info.done ? (
        <>
          <h1 className="text-2xl font-bold">Fatto</h1>
          <p className="mt-3 text-neutral-600">Non riceverai più email promozionali da {info.business}.</p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold">Non vuoi più ricevere le email di {info.business}?</h1>
          <p className="mt-3 text-neutral-600">Smetterai di ricevere offerte e novità. Se sei un cliente, i messaggi sui tuoi appuntamenti e preventivi continuano ad arrivare.</p>
          <form action={confirmUnsubscribe} className="mt-8">
            <input type="hidden" name="token" value={token} />
            <button className="rounded-xl bg-neutral-900 px-6 py-3 font-semibold text-white">Disiscrivimi</button>
          </form>
        </>
      )}
    </main>
  );
}
