"use client";

import { STAGES } from "@/app/crm/stages";

/** Menu della fase che salva appena si cambia valore. */
export default function StageSelect({
  id,
  stage,
  action,
}: {
  id: string;
  stage: string;
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <select
        name="stage"
        defaultValue={stage}
        aria-label="Fase"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="rounded-md border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-neutral-700"
      >
        {STAGES.map((s) => (
          <option key={s.id} value={s.id}>{s.label}</option>
        ))}
      </select>
    </form>
  );
}
