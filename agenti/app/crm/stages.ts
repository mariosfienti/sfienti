export const STAGES = [
  { id: "nuovo", label: "Nuovo" },
  { id: "contattato", label: "Contattato" },
  { id: "preventivo", label: "Preventivo" },
  { id: "vinto", label: "Vinto" },
  { id: "perso", label: "Perso" },
] as const;

export type Stage = (typeof STAGES)[number]["id"];

export const isStage = (v: unknown): v is Stage => STAGES.some((s) => s.id === v);
