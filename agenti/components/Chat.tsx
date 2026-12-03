"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Msg = { role: "user" | "assistant"; text: string };

export default function Chat({ pieno = false }: { pieno?: boolean }) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { role: "assistant", text: res.ok ? data.reply : data.error ?? "Errore" }]);
      router.refresh(); // aggiorna la lista "Da approvare"
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`flex flex-col rounded-xl border border-neutral-200 dark:border-neutral-800 ${pieno ? "h-full min-h-0" : "h-[70vh] lg:h-full"}`}>
      <div className="border-b border-neutral-200 p-3 font-semibold dark:border-neutral-800">Parla con il Manager</div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
        {messages.length === 0 && (
          <p className="text-neutral-500">Prova: &quot;Fammi un piano per le prossime 4 settimane&quot; o &quot;Chi devo ricontattare?&quot;</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`whitespace-pre-wrap rounded-lg p-2 ${m.role === "user" ? "ml-8 bg-neutral-100 dark:bg-neutral-800" : "mr-8"}`}>
            {m.text}
          </div>
        ))}
        {busy && <div className="text-neutral-500">Il Manager sta lavorando...</div>}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-neutral-200 p-3 dark:border-neutral-800">
        <input
          value={input} onChange={(e) => setInput(e.target.value)} placeholder="Scrivi al Manager..."
          className="flex-1 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700"
        />
        <button disabled={busy} className="rounded-lg bg-neutral-900 px-4 text-white dark:bg-white dark:text-neutral-900">Invia</button>
      </form>
    </div>
  );
}
