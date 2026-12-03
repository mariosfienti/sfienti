/** Le domande dell'onboarding: diventano il "profilo" che gli agenti leggono. */
export const QUESTIONS = [
  { id: "name", label: "Come si chiama la tua attività?" },
  { id: "sector", label: "Di cosa ti occupi? (es. elettricista, studio dentistico, parrucchiere, centro estetico)" },
  { id: "area", label: "In che zona lavori?" },
  { id: "products", label: "Quali sono i prodotti o servizi principali? Se lavori su appuntamento, scrivi anche quanto dura ognuno." },
  { id: "prices", label: "Che prezzi indicativi possiamo dare ai clienti?" },
  { id: "customers", label: "Chi è il tuo cliente tipo?" },
  { id: "strengths", label: "Perché scelgono te e non un concorrente?" },
  { id: "goal", label: "Qual è l'obiettivo dei prossimi 3 mesi?" },
  { id: "hours", label: "Orari e regole per appuntamenti, visite o sopralluoghi?" },
  { id: "tone", label: "Che tono usare? (es. dare del tu, formale, simpatico)" },
] as const;
