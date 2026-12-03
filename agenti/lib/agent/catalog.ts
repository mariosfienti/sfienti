/**
 * Il "team" di agenti. Tecnicamente ogni agente è un prompt specializzato + un sottoinsieme
 * di strumenti; il Manager decide chi coinvolgere. `ready` indica cosa è già collegato.
 */
export type Department = "vendite" | "marketing" | "social" | "pubblicita" | "operativo";

export type AgentDef = {
  id: string;
  name: string;
  department: Department;
  description: string;
  ready: boolean;
};

export const AGENTS: AgentDef[] = [
  // Vendite
  { id: "whatsapp_reply", name: "Risposte WhatsApp", department: "vendite", description: "Risponde ai clienti su WhatsApp 24/7 e qualifica il contatto.", ready: true },
  { id: "instagram_reply", name: "Risposte Instagram", department: "vendite", description: "Risponde ai DM di Instagram.", ready: false },
  { id: "messenger_reply", name: "Risposte Messenger", department: "vendite", description: "Risponde su Facebook Messenger.", ready: false },
  { id: "lead_qualifier", name: "Qualifica contatti", department: "vendite", description: "Capisce budget, tempi e bisogno e aggiorna il CRM.", ready: true },
  { id: "follow_up", name: "Follow-up", department: "vendite", description: "Ricontatta chi non ha risposto o ha un preventivo aperto.", ready: true },
  { id: "quotes", name: "Preventivi", department: "vendite", description: "Prepara preventivi dal listino, con una pagina che il cliente apre e accetta.", ready: true },
  { id: "booking", name: "Appuntamenti", department: "vendite", description: "Propone orari liberi ai clienti e fissa gli appuntamenti in agenda.", ready: true },
  { id: "phone", name: "Agente telefonico", department: "vendite", description: "Chiama e risponde al telefono (componente a pagamento).", ready: false },
  // Marketing
  { id: "strategist", name: "Stratega", department: "marketing", description: "Costruisce il piano di 4 settimane dagli obiettivi.", ready: true },
  { id: "competitor_watch", name: "Analisi concorrenti", department: "marketing", description: "Studia le inserzioni dei concorrenti locali (Meta Ad Library).", ready: false },
  { id: "copywriter", name: "Copywriter", department: "marketing", description: "Scrive testi per annunci, post, email.", ready: true },
  { id: "landing", name: "Landing page", department: "marketing", description: "Crea landing page con modulo contatti, ospitate su Clarillo; le pubblichi tu.", ready: true },
  { id: "blog", name: "Articoli blog", department: "marketing", description: "Scrive articoli per farti trovare su Google, pubblicati nelle tue pagine Clarillo.", ready: true },
  { id: "email_marketing", name: "Email marketing", department: "marketing", description: "Scrive newsletter e le manda, con il tuo ok, solo a chi ha dato il consenso.", ready: true },
  { id: "promo_whatsapp", name: "Promo WhatsApp", department: "marketing", description: "Invia promozioni con template approvati da Meta.", ready: false },
  { id: "analyst", name: "Analista numeri", department: "marketing", description: "Legge i numeri della settimana e propone cosa fare; ogni lunedì ti manda il report.", ready: true },
  // Social
  { id: "social_planner", name: "Piano editoriale", department: "social", description: "Programma i post della settimana.", ready: true },
  { id: "image_maker", name: "Immagini", department: "social", description: "Crea immagini per post e annunci (5 crediti l'una).", ready: true },
  { id: "video_editor", name: "Video", department: "social", description: "Monta brevi video verticali.", ready: false },
  { id: "comment_reply", name: "Risposte ai commenti", department: "social", description: "Risponde ai commenti sui social.", ready: false },
  { id: "google_business", name: "Scheda Google", department: "social", description: "Aggiorna il profilo Google Business e risponde alle recensioni.", ready: false },
  { id: "reviews", name: "Recensioni", department: "social", description: "Chiede una recensione Google ai clienti soddisfatti, con il tuo ok.", ready: true },
  // Pubblicità
  { id: "meta_ads", name: "Meta Ads", department: "pubblicita", description: "Campagne su Facebook e Instagram.", ready: false },
  { id: "google_ads", name: "Google Ads", department: "pubblicita", description: "Campagne di ricerca e Performance Max.", ready: false },
  { id: "tiktok_ads", name: "TikTok Ads", department: "pubblicita", description: "Campagne su TikTok.", ready: false },
  { id: "audience", name: "Pubblico", department: "pubblicita", description: "Sceglie zona, età e interessi.", ready: false },
  // Operativo
  { id: "inbox", name: "Posta", department: "operativo", description: "Smista le email e prepara le risposte.", ready: false },
  { id: "calendar", name: "Calendario", department: "operativo", description: "Agenda degli appuntamenti, visibile anche in Google Calendar e sul calendario di iPhone.", ready: true },
  { id: "crm_builder", name: "CRM su misura", department: "operativo", description: "Aggiunge campi alla scheda contatto e importa i clienti da Excel.", ready: true },
  { id: "reminders", name: "Promemoria", department: "operativo", description: "Ogni mattina ti manda un'email con appuntamenti, ricontatti e cose da approvare.", ready: true },
];

export const AGENT_IDS = AGENTS.map((a) => a.id) as [string, ...string[]];
