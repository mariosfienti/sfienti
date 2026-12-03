import { parseCsv } from "@/lib/csv";
import { normalizePhone } from "@/lib/phone";
import { coerce, type CustomField } from "@/lib/crm-fields";

const STAGES = ["nuovo", "contattato", "preventivo", "vinto", "perso"];
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

const ALIAS: Record<string, string[]> = {
  name: ["nome", "nomecognome", "cognomenome", "name", "cliente", "ragionesociale", "contatto"],
  phone: ["telefono", "tel", "cellulare", "cell", "phone", "mobile", "whatsapp", "numero"],
  email: ["email", "mail", "posta", "emailaddress"],
  notes: ["note", "notes", "descrizione", "commenti", "richiesta"],
  stage: ["fase", "stato", "stage", "status"],
};

export type ImportRow = { name: string | null; phone: string | null; email: string | null; notes: string | null; stage: string; custom: Record<string, unknown> };

/**
 * Trasforma un CSV in contatti. Riconosce le colonne più comuni (anche "Cognome" separato),
 * i campi personalizzati per nome, e mette le altre colonne nelle note.
 */
export function rowsFromCsv(text: string, fields: CustomField[]) {
  const table = parseCsv(text);
  if (table.length < 2) return { rows: [] as ImportRow[], ignored: 0, columns: [] as string[] };
  const header = table[0];
  const map = header.map((h) => {
    const n = norm(h);
    if (n === "cognome" || n === "surname" || n === "lastname") return { kind: "cognome" as const };
    for (const [k, list] of Object.entries(ALIAS)) if (list.includes(n)) return { kind: "base" as const, key: k };
    const f = fields.find((f) => norm(f.label) === n || f.key === n);
    if (f) return { kind: "custom" as const, field: f };
    return { kind: "extra" as const, label: h };
  });

  const rows: ImportRow[] = [];
  let ignored = 0;
  for (const r of table.slice(1, 5001)) {
    const out: ImportRow = { name: null, phone: null, email: null, notes: null, stage: "nuovo", custom: {} };
    const extra: string[] = [];
    let cognome = "";
    r.forEach((v, i) => {
      const m = map[i];
      if (!m || !v) return;
      if (m.kind === "cognome") cognome = v;
      else if (m.kind === "base") (out as Record<string, unknown>)[m.key] = v;
      else if (m.kind === "custom") out.custom[m.field.key] = coerce(m.field.type, v);
      else extra.push(`${m.label}: ${v}`);
    });
    if (cognome) out.name = [out.name, cognome].filter(Boolean).join(" ");
    if (out.phone) out.phone = normalizePhone(out.phone) || null;
    if (out.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(out.email)) { extra.push(`Email: ${out.email}`); out.email = null; }
    const st = norm(out.stage);
    out.stage = STAGES.includes(st) ? st : "nuovo";
    if (extra.length) out.notes = [out.notes, ...extra].filter(Boolean).join("\n");
    if (!out.name && !out.phone && !out.email) { ignored++; continue; }
    rows.push(out);
  }
  return { rows, ignored, columns: header };
}
