"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/browser";
import Logo from "@/components/sito/Logo";

export default function Login() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setState(error ? "error" : "sent");
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <Link href="/" aria-label="Clarillo, pagina iniziale"><Logo /></Link>
      <h1 className="mt-10 text-2xl font-bold">Accedi con la tua email</h1>
      {state === "sent" ? (
        <p className="mt-6">Ti abbiamo mandato un link. Aprilo da questo dispositivo per entrare.</p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@azienda.it"
            className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700"
          />
          <button disabled={state === "sending"} className="w-full rounded-lg bg-neutral-900 py-2 text-white dark:bg-white dark:text-neutral-900">
            {state === "sending" ? "Invio..." : "Invia link"}
          </button>
          {state === "error" && <p className="text-sm text-red-600">Invio non riuscito, riprova.</p>}
        </form>
      )}
    </main>
  );
}
