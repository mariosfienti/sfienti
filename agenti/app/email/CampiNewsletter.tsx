import { STAGES } from "@/app/crm/stages";

const campo = "mt-1 w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700";

/** Oggetto, testo e fasi del CRM a cui mandarla: usati sia per creare sia per modificare. */
export default function CampiNewsletter({ subject = "", body = "", stages = [] as string[] }) {
  return (
    <>
      <label className="block">Oggetto<input name="subject" required maxLength={200} defaultValue={subject} placeholder="Zanzariere: -15% fino a fine mese" className={campo} /></label>
      <label className="block">
        Testo
        <textarea name="body" required rows={12} defaultValue={body} placeholder={"Ciao {nome},\n\nda lunedì..."} className={`${campo} font-mono text-[13px]`} />
        <span className="mt-1 block text-xs text-neutral-500">
          {"{nome}"} diventa il nome del cliente. **grassetto**, - elenchi, # titoli, [testo](https://link).
        </span>
      </label>
      <fieldset>
        <legend>A chi</legend>
        <p className="text-xs text-neutral-500">Nessuna fase scelta = tutti i contatti con il consenso.</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {STAGES.map((s) => (
            <label key={s.id} className="flex items-center gap-1.5">
              <input type="checkbox" name="stages" value={s.id} defaultChecked={stages.includes(s.id)} /> {s.label}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
