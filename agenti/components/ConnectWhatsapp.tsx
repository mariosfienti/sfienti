"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    FB?: any;
    fbAsyncInit?: () => void;
  }
}

const APP_ID = process.env.NEXT_PUBLIC_META_APP_ID;
const CONFIG_ID = process.env.NEXT_PUBLIC_META_CONFIG_ID;

/**
 * Pulsante "Collega WhatsApp" con l'Embedded Signup di Meta.
 * Il popup di Meta restituisce due cose in momenti diversi: un `code` (callback di FB.login)
 * e gli id di numero e account (evento postMessage). Quando ci sono entrambi li mandiamo al server.
 */
export default function ConnectWhatsapp() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [coexistence, setCoexistence] = useState(false);
  const [state, setState] = useState<"idle" | "working" | "error">("idle");
  const [error, setError] = useState("");
  const pending = useRef<{ code?: string; phoneNumberId?: string; wabaId?: string; coexistence?: boolean }>({});

  async function finish() {
    const p = pending.current;
    if (!p.code || !p.phoneNumberId || !p.wabaId) return;
    pending.current = {};
    const res = await fetch("/api/whatsapp/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setState("idle");
      router.refresh();
    } else {
      setState("error");
      setError(data.error ?? "Collegamento non riuscito");
    }
  }

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (!event.origin.endsWith("facebook.com")) return;
      let data: any;
      try {
        data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (data?.type !== "WA_EMBEDDED_SIGNUP") return;
      if (data.event === "FINISH" || data.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING") {
        pending.current.phoneNumberId = data.data?.phone_number_id;
        pending.current.wabaId = data.data?.waba_id;
        pending.current.coexistence = data.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING";
        void finish();
      } else if (data.event === "CANCEL" || data.event === "ERROR") {
        setState("idle");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  function connect() {
    if (!window.FB) return;
    setState("working");
    setError("");
    window.FB.login(
      (response: any) => {
        const code = response?.authResponse?.code;
        if (!code) {
          setState("idle");
          return;
        }
        pending.current.code = code;
        void finish();
      },
      {
        config_id: CONFIG_ID,
        response_type: "code",
        override_default_response_type: true,
        extras: {
          setup: {},
          sessionInfoVersion: "3",
          // Numero già usato nell'app WhatsApp Business sul telefono: si tiene anche l'app.
          ...(coexistence ? { featureType: "whatsapp_business_app_onboarding" } : {}),
        },
      },
    );
  }

  if (!APP_ID || !CONFIG_ID) {
    return <p className="text-sm text-neutral-500">Collegamento WhatsApp non ancora configurato sulla piattaforma.</p>;
  }

  return (
    <div>
      <Script
        src="https://connect.facebook.net/it_IT/sdk.js"
        strategy="afterInteractive"
        onLoad={() => {
          window.FB?.init({ appId: APP_ID, autoLogAppEvents: true, xfbml: false, version: "v23.0" });
          setReady(true);
        }}
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={coexistence} onChange={(e) => setCoexistence(e.target.checked)} />
        Uso già questo numero nell&apos;app WhatsApp Business sul telefono
      </label>
      <button
        onClick={connect}
        disabled={!ready || state === "working"}
        className="mt-3 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {state === "working" ? "Collegamento in corso..." : "Collega WhatsApp"}
      </button>
      {state === "error" && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
