import { QUESTIONS } from "@/app/onboarding/questions";

/** Colonne vere della tabella businesses (il resto vive nel JSON `profile`). */
export const COLUMN_FIELDS = ["name", "sector", "area", "tone"] as const;

const label = (id: string) => QUESTIONS.find((q) => q.id === id)?.label ?? id;

/**
 * Campi della pagina Profilo, raggruppati. Sono le stesse domande dell'onboarding
 * più due campi che si capiscono meglio dopo qualche giorno d'uso.
 */
export const SECTIONS: {
  title: string;
  fields: { id: string; label: string; hint?: string; rows?: number }[];
}[] = [
  {
    title: "L'attività",
    fields: [
      { id: "name", label: label("name"), rows: 1 },
      { id: "sector", label: label("sector"), rows: 1 },
      { id: "area", label: label("area"), rows: 1 },
      { id: "hours", label: label("hours") },
    ],
  },
  {
    title: "Cosa vendi",
    fields: [
      { id: "products", label: label("products"), rows: 4 },
      {
        id: "prices",
        label: label("prices"),
        hint: "Gli agenti danno solo i prezzi scritti qui. Se lasci vuoto, non ne danno.",
        rows: 4,
      },
      { id: "strengths", label: label("strengths") },
    ],
  },
  {
    title: "Clienti e obiettivi",
    fields: [
      { id: "customers", label: label("customers") },
      { id: "goal", label: label("goal") },
    ],
  },
  {
    title: "Come parlano gli agenti",
    fields: [
      { id: "tone", label: label("tone"), rows: 1 },
      {
        id: "faq",
        label: "Domande frequenti e risposte",
        hint: "Es. \"Fate sopralluoghi gratis? Sì, entro 30 km.\" Una per riga.",
        rows: 5,
      },
      {
        id: "rules",
        label: "Regole per gli agenti",
        hint: "Cosa non dire mai e quando passare la conversazione a te. Es. \"Non promettere date di consegna\".",
        rows: 4,
      },
    ],
  },
];

export const ALL_FIELDS = SECTIONS.flatMap((s) => s.fields.map((f) => f.id));
