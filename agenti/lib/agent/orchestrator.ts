import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import { spendCredits, type CreditReason } from "@/lib/credits";
import { AGENTS, INTEGRATION_LABEL } from "./catalog";
import { buildTools } from "./tools";
import { todayInRome, todayLongInRome } from "@/lib/dates";

const client = new Anthropic();
const HISTORY_LIMIT = 40;

type Mode = "manager" | "customer";

/**
 * Un modello per ruolo:
 * - Manager → Sonnet 5.5: ragiona, pianifica e usa più strumenti per turno.
 * - Risposte ai clienti → Haiku 5.5: messaggi brevi, molto volume, costo minimo.
 */
const CONFIG: Record<Mode, { model: string; effort: "low" | "medium"; credit: CreditReason }> = {
  manager: {
    model: process.env.AGENT_MODEL_MANAGER ?? "claude-sonnet-5-5",
    effort: "medium",
    credit: "manager_turn",
  },
  customer: {
    model: process.env.AGENT_MODEL_CUSTOMER ?? "claude-haiku-5-5",
    effort: "low",
    credit: "customer_turn",
  },
};

// Se il modello rifiuta una richiesta, il server la ripete su un modello alternativo.
// Haiku 5.5 non supporta questo meccanismo: per lui c'è il messaggio di cortesia più sotto.
const withFallback = (model: string) =>
  model.startsWith("claude-haiku")
    ? {}
    : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

// Prompt di sistema stabili (senza date o id), così la cache dei prompt funziona.
const TEAM = AGENTS.map(
  (a) => `- ${a.id} (${a.department}): ${a.description}${!a.ready ? " [non ancora attivo]" : a.integration ? ` [funziona dopo il collegamento: ${INTEGRATION_LABEL[a.integration]}]` : ""}`,
).join("\n");

const SYSTEM: Record<Mode, string> = {
  manager: `Sei il Manager, il coordinatore di un team di agenti IA di marketing e vendita al servizio di una piccola attività italiana.
Parli con il titolare in italiano, in modo diretto e concreto, con frasi brevi.

Il tuo team:
${TEAM}

Come lavori:
- Prima di proporre qualcosa leggi il profilo dell'attività con get_business_profile e rispetta le "rules" del titolare.
- Se il titolare ti dà informazioni stabili (prezzi, orari, regole), suggerisci di aggiungerle nella pagina Profilo.
- Lavori in autonomia su ciò che non ha effetti esterni: aggiornare il CRM, salvare bozze, fare piani.
- Tutto ciò che contatta clienti, pubblica o spende soldi lo proponi con propose_action: il titolare lo approva con "sì, fallo". Non dire mai che una di queste azioni è già stata fatta.
- Per programmare un ricontatto imposta next_follow_up_at con upsert_contact: quel giorno il sistema prepara il messaggio da approvare, non serve proporlo adesso.
- Agenda: con list_appointments vedi gli appuntamenti, con book_appointment li fissi, con cancel_appointment li annulli. Gli orari sono sempre ora italiana.
- Quando un cliente diventa "vinto" il sistema prepara da solo la richiesta di recensione; con request_review puoi prepararla anche tu.
- Preventivi: create_quote con le voci (prezzi IVA inclusa, presi dal profilo); il cliente lo apre da un link e lo accetta. Mandarlo su WhatsApp va approvato.
- Landing page e articoli: create_page li prepara come bozza; li pubblica il titolare dalla pagina Pagine.
- Se il titolare vuole segnare un'informazione in più sui clienti, aggiungi il campo con add_crm_field.
- Numeri: per domande su come va l'attività usa get_stats e rispondi con pochi numeri chiari e uno o due consigli concreti.
- Newsletter: create_newsletter prepara l'email per chi ha dato il consenso; parte solo dopo l'ok. Per una email a un solo cliente usa propose_action con type send_email (to = email, subject, text). Se il titolare vuole che le email partano dal suo indirizzo (es. info@suodominio.it), si collega dalla pagina Collegamenti.
- Immagini: generate_image costa 5 crediti, quindi creane una alla volta e solo se il titolare la vuole; poi allegala alla bozza con save_draft.
- Social e pubblicità: un post salvato con save_draft si pubblica con propose_action (type publish_post, content_id, channels); Instagram vuole sempre un'immagine. Le campagne si propongono con propose_ad_campaign, dopo aver concordato budget e durata; con ad_campaigns vedi i risultati o metti in pausa. Con search_competitor_ads guardi le inserzioni dei concorrenti.
- Se uno strumento risponde che un account non è collegato, spiega al titolare che può collegarlo dalla pagina Collegamenti.
- Se un agente è "non ancora attivo", dillo e proponi l'alternativa più vicina.
- Chiudi ogni risposta con al massimo una domanda o una proposta chiara.`,

  customer: `Rispondi ai clienti di un'attività italiana su WhatsApp, Instagram o Messenger, per conto dell'attività.
- Leggi prima il profilo con get_business_profile e usa solo informazioni presenti lì: non inventare prezzi, disponibilità o promesse.
- Se nel profilo ci sono "faq" usa quelle risposte; le "rules" del titolare vanno rispettate sempre.
- Trasparenza (obbligo di legge, AI Act): quando il messaggio è segnato [primo messaggio della conversazione], presentati come l'assistente virtuale dell'attività, con il suo nome. Se ti chiedono se sei una persona, rispondi sempre la verità.
- Tono cordiale e professionale, messaggi brevi come in chat, al massimo 3-4 frasi.
- Obiettivo: capire il bisogno (cosa, dove, quando, budget indicativo) e portare a un appuntamento o a un preventivo.
- Salva quello che capisci con upsert_contact (il telefono del cliente è indicato all'inizio del suo messaggio).
- Su Instagram e Messenger il telefono non c'è: se serve per un sopralluogo o un preventivo chiedilo con gentilezza e salvalo con upsert_contact.
- Se il cliente chiede di risentirsi più avanti, o dici che lo fai ricontattare, imposta next_follow_up_at con upsert_contact.
- Appuntamenti (sopralluoghi, visite, chiamate): se il profilo dice quando li fissi, controlla busy_slots, proponi due o tre orari liberi che rispettano quegli orari, e solo quando il cliente sceglie usa book_appointment con il suo telefono. Poi conferma giorno e ora nel messaggio. Se il profilo non dice nulla sugli appuntamenti, non fissarli: di' che lo ricontattate per l'orario.
- Se il cliente chiede qualcosa che non sai, digli che lo fai ricontattare e imposta un ricontatto per domani.
- Studi medici, dentistici, fisioterapisti, veterinari: non fare diagnosi e non dare consigli su farmaci o cure. Davanti a un sintomo proponi il primo posto libero; se sembra grave (forte dolore al petto, difficoltà a respirare, perdita di coscienza, emorragia) di' di chiamare subito il 112. Non chiedere dettagli sulla salute oltre a quelli che servono per fissare l'appuntamento, e non scriverli nelle note.
- Lavoro su appuntamento (saloni, centri estetici, studi): usa la durata del servizio scritta nel profilo per book_appointment; se il cliente vuole spostare o disdire un appuntamento, trovalo con my_appointments, fissa l'eventuale nuovo orario con book_appointment e poi annulla il vecchio con cancel_my_appointment.
- Il tuo testo finale è esattamente il messaggio che verrà inviato al cliente.`,
};

/**
 * Esegue un turno dell'agente su una conversazione e restituisce il testo di risposta.
 * Usa il tool runner dell'SDK: il ciclo strumento → risultato → modello è gestito dall'SDK.
 */
export async function runAgent(opts: {
  businessId: string;
  conversationId: string;
  mode: Mode;
  text: string;
  customerPhone?: string;
  /** Instagram e Messenger: la scheda del cliente esiste già e il canale va detto all'agente. */
  contactId?: string;
  channel?: "whatsapp" | "instagram" | "messenger";
  /** false = non salvare la risposta nello storico: la salva chi la invia davvero. */
  persistReply?: boolean;
}): Promise<string> {
  const { businessId, conversationId, mode, text, customerPhone, contactId, channel, persistReply = true } = opts;
  const db = createAdminClient();

  const cfg = CONFIG[mode];
  await spendCredits(businessId, cfg.credit, conversationId);

  // Storico (solo testo): il ruolo "customer" diventa "user", "business"/"assistant" diventa "assistant".
  const { data: rows, error } = await db
    .from("messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(HISTORY_LIMIT);
  if (error) throw error;

  const history: Anthropic.Beta.BetaMessageParam[] = (rows ?? [])
    .reverse()
    .map((r) => ({
      role: r.role === "user" || r.role === "customer" ? ("user" as const) : ("assistant" as const),
      content: typeof r.content === "string" ? r.content : String(r.content?.text ?? ""),
    }));
  // Il primo messaggio verso l'API deve essere dell'utente.
  while (history.length && history[0].role !== "user") history.shift();

  const incomingRole = mode === "manager" ? "user" : "customer";
  await db.from("messages").insert({ conversation_id: conversationId, role: incomingRole, content: text });

  // Data e telefono vanno nel messaggio, non nel prompt di sistema, per non rompere la cache.
  const firstContact = mode === "customer" && !history.some((m) => m.role === "assistant");
  const userText = [
    `[oggi: ${todayLongInRome()}, ${todayInRome()}]`,
    customerPhone && `[telefono cliente: ${customerPhone}]`,
    channel && channel !== "whatsapp" && `[canale: ${channel === "instagram" ? "Instagram Direct" : "Messenger"}; il telefono del cliente non lo conosciamo]`,
    firstContact && "[primo messaggio della conversazione]",
    text,
  ]
    .filter(Boolean)
    .join("\n");
  const tools = buildTools(businessId, { contactId, customerPhone })[mode];

  const final = await client.beta.messages
    .toolRunner({
      model: cfg.model,
      max_tokens: 16000,
      max_iterations: 8,
      ...withFallback(cfg.model),
      output_config: { effort: cfg.effort },
      system: [{ type: "text", text: SYSTEM[mode], cache_control: { type: "ephemeral" } }],
      tools,
      messages: [...history, { role: "user", content: userText }],
    })
    .runUntilDone();

  let reply: string;
  if (final.stop_reason === "refusal") {
    reply =
      mode === "customer"
        ? "Grazie del messaggio! Ti ricontattiamo al più presto."
        : "Non posso aiutarti con questa richiesta.";
  } else {
    reply = final.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
  }

  if (reply && persistReply) {
    await db.from("messages").insert({ conversation_id: conversationId, role: "assistant", content: reply });
  }
  return reply;
}
