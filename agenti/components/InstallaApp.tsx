"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isIos, isStandalone, pushSupported } from "@/lib/pwa-client";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const CHIAVE = "clarillo-installa-chiuso";

/**
 * Sul telefono: invito ad aggiungere Clarillo alla schermata Home (Android con un tocco, iPhone con le istruzioni).
 * Già installato: invito ad attivare le notifiche, se non lo sono. Si chiude e non torna.
 */
export default function InstallaApp() {
  const [stato, setStato] = useState<"niente" | "android" | "ios" | "notifiche">("niente");
  const [evento, setEvento] = useState<PromptEvent | null>(null);

  useEffect(() => {
    let chiuso = false;
    try { chiuso = localStorage.getItem(CHIAVE) === "1"; } catch {}
    if (chiuso || window.matchMedia("(min-width: 768px)").matches) return;

    if (isStandalone()) {
      if (pushSupported() && Notification.permission === "default") setStato("notifiche");
      return;
    }
    if (isIos()) { setStato("ios"); return; }
    const f = (e: Event) => { e.preventDefault(); setEvento(e as PromptEvent); setStato("android"); };
    window.addEventListener("beforeinstallprompt", f);
    return () => window.removeEventListener("beforeinstallprompt", f);
  }, []);

  const chiudi = () => {
    try { localStorage.setItem(CHIAVE, "1"); } catch {}
    setStato("niente");
  };

  if (stato === "niente") return null;
  return (
    <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">
          {stato === "notifiche" ? "Vuoi sapere subito quando c'è qualcosa da approvare?" : "Metti Clarillo sul telefono, come un'app"}
        </p>
        <button onClick={chiudi} aria-label="Chiudi" className="-m-1 p-1 text-lg leading-none opacity-60">×</button>
      </div>
      {stato === "android" && (
        <>
          <p className="mt-1">Un&apos;icona sulla schermata Home e le notifiche quando un cliente scrive o c&apos;è da dire «sì, fallo».</p>
          <button
            onClick={async () => { await evento?.prompt(); chiudi(); }}
            className="mt-3 min-h-11 rounded-lg bg-blue-700 px-4 font-medium text-white"
          >
            Installa Clarillo
          </button>
        </>
      )}
      {stato === "ios" && (
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Apri questa pagina con <b>Safari</b>.</li>
          <li>Tocca il tasto <b>Condividi</b> (il quadrato con la freccia in su).</li>
          <li>Scegli <b>Aggiungi alla schermata Home</b>.</li>
          <li>Apri Clarillo dalla nuova icona e attiva le notifiche.</li>
        </ol>
      )}
      {stato === "notifiche" && (
        <Link href="/notifiche" className="mt-3 inline-block min-h-11 rounded-lg bg-blue-700 px-4 py-2.5 font-medium text-white">
          Attiva le notifiche
        </Link>
      )}
    </div>
  );
}
