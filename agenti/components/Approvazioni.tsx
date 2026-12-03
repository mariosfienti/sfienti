import { decideAction } from "@/app/dashboard/actions";

type Azione = { id: string; agent: string; type: string; title: string; status: string; payload: any; result: any };

const AGENTE: Record<string, string> = {
  whatsapp_reply: "Risposte WhatsApp", instagram_reply: "Risposte Instagram", messenger_reply: "Risposte Messenger",
  follow_up: "Ricontatti", quotes: "Preventivi", reviews: "Recensioni", calendar: "Promemoria",
  email_marketing: "Newsletter", comment_reply: "Commenti", google_business: "Scheda Google", social_planner: "Piano editoriale",
  meta_ads: "Meta Ads", manager: "Manager",
};

/** Le cose che aspettano il «sì, fallo» del titolare. Usata in Dashboard e nella scheda Da approvare. */
export default function Approvazioni({ actions }: { actions: Azione[] }) {
  return (
    <ul className="mt-3 space-y-3">
      {actions.length === 0 && <li className="text-sm text-neutral-500">Niente in attesa.</li>}
      {actions.map((a) => (
        <li key={a.id} className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <div className="text-xs text-neutral-500">{AGENTE[a.agent] ?? a.agent}</div>
          <div className="mt-1 font-medium">{a.title}</div>
          {a.type === "send_email" && a.payload?.subject && <p className="mt-1 text-sm">Oggetto: {a.payload.subject}{a.payload.to ? `, a ${a.payload.to}` : ""}</p>}
          {a.payload?.text && <p className="mt-2 line-clamp-6 whitespace-pre-wrap text-sm text-neutral-600 dark:text-neutral-400">{a.payload.text}</p>}
          {a.payload?.campaign_id && <a href={`/email/${a.payload.campaign_id}`} className="mt-1 inline-block text-sm underline">Apri l&apos;anteprima e modifica</a>}
          {a.status === "failed" ? (
            <p className="mt-2 text-sm text-red-600">Non riuscita: {a.result?.error}</p>
          ) : (
            <form action={decideAction} className="mt-3 flex gap-2">
              <input type="hidden" name="id" value={a.id} />
              <button name="decision" value="approve" className="min-h-11 flex-1 rounded-lg bg-neutral-900 px-4 text-sm font-medium text-white sm:flex-none dark:bg-white dark:text-neutral-900">Sì, fallo</button>
              <button name="decision" value="reject" className="min-h-11 rounded-lg border px-4 text-sm">No</button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}
