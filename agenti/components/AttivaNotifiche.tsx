"use client";

import { useEffect, useState } from "react";
import { deviceName, isIos, isStandalone, pushSupported, registerSw, urlBase64ToUint8Array } from "@/lib/pwa-client";
import { subscribePush, testPush, unsubscribePush } from "@/app/notifiche/actions";

type Stato = "carico" | "non-supportato" | "ios-installa" | "bloccate" | "spente" | "attive";

/** Attiva o spegne le notifiche su questo dispositivo, con le istruzioni giuste per iPhone e Android. */
export default function AttivaNotifiche({ chiave }: { chiave: string }) {
  const [stato, setStato] = useState<Stato>("carico");
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [lavoro, setLavoro] = useState(false);

  useEffect(() => {
    (async () => {
      if (!pushSupported()) {
        setStato(isIos() && !isStandalone() ? "ios-installa" : "non-supportato");
        return;
      }
      if (isIos() && !isStandalone()) { setStato("ios-installa"); return; }
      if (Notification.permission === "denied") { setStato("bloccate"); return; }
      const reg = await registerSw();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) { setEndpoint(sub.endpoint); setStato("attive"); } else setStato("spente");
    })().catch(() => setStato("non-supportato"));
  }, []);

  async function attiva() {
    setLavoro(true); setMsg(null);
    try {
      const permesso = await Notification.requestPermission();
      if (permesso !== "granted") { setStato(permesso === "denied" ? "bloccate" : "spente"); return; }
      const reg = (await registerSw()) ?? (await navigator.serviceWorker.ready);
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(chiave) });
      await subscribePush(JSON.parse(JSON.stringify(sub)), deviceName());
      setEndpoint(sub.endpoint); setStato("attive");
      setMsg("Fatto. Prova a mandarti una notifica.");
    } catch (e) {
      setMsg("Non è stato possibile attivarle su questo dispositivo. Riprova tra poco.");
      console.error(e);
    } finally {
      setLavoro(false);
    }
  }

  async function spegni() {
    setLavoro(true); setMsg(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      await sub?.unsubscribe();
      if (endpoint) await unsubscribePush(endpoint);
      setEndpoint(null); setStato("spente");
    } finally {
      setLavoro(false);
    }
  }

  async function prova() {
    setLavoro(true); setMsg(null);
    try {
      const r = await testPush();
      setMsg(r.sent ? "Inviata: dovrebbe arrivare tra pochi secondi." : "Nessun dispositivo ha ricevuto la notifica. Prova a spegnerle e riattivarle.");
    } finally {
      setLavoro(false);
    }
  }

  const bottone = "min-h-11 rounded-lg px-4 text-sm font-medium disabled:opacity-50";
  return (
    <div className="mt-4 text-sm" aria-live="polite">
      {stato === "carico" && <p className="text-neutral-500">Controllo questo dispositivo…</p>}
      {stato === "non-supportato" && <p>Questo browser non riceve notifiche. Sul telefono usa Chrome (Android) o Safari (iPhone).</p>}
      {stato === "ios-installa" && (
        <div>
          <p>Su iPhone le notifiche arrivano solo se Clarillo è nella schermata Home (serve iOS 16.4 o successivo):</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Apri clarillo.com con <b>Safari</b> ed entra.</li>
            <li>Tocca <b>Condividi</b> (il quadrato con la freccia in su), poi <b>Aggiungi alla schermata Home</b>.</li>
            <li>Apri Clarillo dalla nuova icona, vai in Altro, Notifiche, e premi <b>Attiva</b>.</li>
          </ol>
        </div>
      )}
      {stato === "bloccate" && (
        <p>
          Le notifiche sono bloccate per Clarillo. Riattivale dalle impostazioni del telefono
          (iPhone: Impostazioni, Notifiche, Clarillo. Android: tieni premuta l&apos;icona di Clarillo, Info app, Notifiche), poi ricarica questa pagina.
        </p>
      )}
      {stato === "spente" && (
        <button onClick={attiva} disabled={lavoro} className={`${bottone} bg-neutral-900 text-white dark:bg-white dark:text-neutral-900`}>
          Attiva su questo dispositivo
        </button>
      )}
      {stato === "attive" && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-green-700 dark:text-green-400">✓ Attive su questo dispositivo</span>
          <button onClick={prova} disabled={lavoro} className={`${bottone} border`}>Mandami una prova</button>
          <button onClick={spegni} disabled={lavoro} className="text-red-600 underline disabled:opacity-50">Spegni qui</button>
        </div>
      )}
      {msg && <p className="mt-3 text-neutral-600 dark:text-neutral-400">{msg}</p>}
    </div>
  );
}
