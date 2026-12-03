export type CustomField = { key: string; label: string; type: "testo" | "numero" | "data" | "si_no" };
export const FIELD_TYPES: { id: CustomField["type"]; label: string }[] = [
  { id: "testo", label: "Testo" },
  { id: "numero", label: "Numero" },
  { id: "data", label: "Data" },
  { id: "si_no", label: "Sì / No" },
];

export function readFields(raw: unknown): CustomField[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((f) => f && typeof f.key === "string" && typeof f.label === "string") as CustomField[];
}

export function fieldKey(label: string) {
  return label.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "campo";
}

/** Converte un valore scritto da una persona o da un CSV nel tipo del campo. */
export function coerce(type: CustomField["type"], v: string): string | number | boolean | null {
  const s = v.trim();
  if (!s) return null;
  if (type === "numero") { const n = Number(s.replace(/\./g, "").replace(",", ".")); return Number.isFinite(n) ? n : null; }
  if (type === "si_no") return /^(s[iì]|yes|y|true|1|x)$/i.test(s);
  if (type === "data") {
    const it = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (it) return `${it[3]}-${it[2].padStart(2, "0")}-${it[1].padStart(2, "0")}`;
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
  }
  return s.slice(0, 1000);
}
