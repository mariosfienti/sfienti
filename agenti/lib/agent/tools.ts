import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { AGENT_IDS } from "./catalog";
import { bookAppointment, describeSlot, listAppointments, SlotTakenError } from "./agenda";
import { proposeReviewRequest } from "./reviews";

/**
 * Strumenti dell'agente. Regola d'oro: gli strumenti che LEGGONO o scrivono nel CRM
 * agiscono subito; quelli che spendono soldi o parlano col mondo esterno creano
 * solo una `pending_action` che il titolare approva ("sì, fallo").
 *
 * Gli strumenti sono creati per ogni attività: il businessId viene dal server,
 * mai dal modello, così un agente non può toccare dati di altri clienti.
 */
export function buildTools(businessId: string) {
  const db = createAdminClient();

  const getBusinessProfile = betaZodTool({
    name: "get_business_profile",
    description: "Legge il profilo dell'attività: settore, zona, tono, prodotti, prezzi, clienti tipo.",
    inputSchema: z.object({}),
    run: async () => {
      const { data, error } = await db
        .from("businesses")
        .select("name, sector, area, tone, profile, credits, plan")
        .eq("id", businessId)
        .single();
      if (error) throw error;
      return JSON.stringify(data);
    },
  });

  const searchContacts = betaZodTool({
    name: "search_contacts",
    description: "Cerca contatti nel CRM per nome, telefono o email, opzionalmente per fase.",
    inputSchema: z.object({
      query: z.string().optional().describe("Testo da cercare; vuoto per gli ultimi contatti"),
      stage: z.enum(["nuovo", "contattato", "preventivo", "vinto", "perso"]).optional(),
    }),
    run: async ({ query, stage }) => {
      let q = db.from("contacts").select("*").eq("business_id", businessId).order("created_at", { ascending: false }).limit(20);
      if (stage) q = q.eq("stage", stage);
      if (query) {
        const safe = query.replace(/[%,()]/g, " ");
        q = q.or(`name.ilike.%${safe}%,phone.ilike.%${safe}%,email.ilike.%${safe}%`);
      }
      const { data, error } = await q;
      if (error) throw error;
      return JSON.stringify(data);
    },
  });

  const upsertContact = betaZodTool({
    name: "upsert_contact",
    description: "Crea o aggiorna un contatto nel CRM (chiave: telefono). Usalo per salvare cosa hai capito del cliente.",
    inputSchema: z.object({
      phone: z.string().describe("Numero in formato internazionale, es. 393331234567"),
      name: z.string().optional(),
      email: z.string().optional(),
      stage: z.enum(["nuovo", "contattato", "preventivo", "vinto", "perso"]).optional(),
      notes: z.string().optional().describe("Bisogno, budget, tempi, obiezioni"),
      next_follow_up_at: z
        .string()
        .optional()
        .describe("Giorno del prossimo ricontatto, formato YYYY-MM-DD. Quel giorno il sistema prepara un messaggio da approvare."),
    }),
    run: async (input) => {
      const { data, error } = await db
        .from("contacts")
        .upsert({ business_id: businessId, ...input }, { onConflict: "business_id,phone" })
        .select("id")
        .single();
      if (error) throw error;
      if (input.stage === "vinto") {
        const r = await proposeReviewRequest(businessId, data.id);
        if (r.ok) return `Contatto salvato (${data.id}). Ho preparato la richiesta di recensione da approvare.`;
      }
      return `Contatto salvato (${data.id}).`;
    },
  });

  const saveDraft = betaZodTool({
    name: "save_draft",
    description: "Salva una bozza di contenuto (post, annuncio, articolo, landing, email) senza pubblicarla.",
    inputSchema: z.object({
      kind: z.enum(["post", "ad", "article", "landing", "email"]),
      channel: z.string().optional().describe("instagram, facebook, google, blog..."),
      title: z.string(),
      text: z.string(),
      scheduled_at: z.string().optional(),
    }),
    run: async ({ kind, channel, title, text, scheduled_at }) => {
      const { data, error } = await db
        .from("content_items")
        .insert({ business_id: businessId, kind, channel, body: { title, text }, scheduled_at })
        .select("id")
        .single();
      if (error) throw error;
      return `Bozza salvata (${data.id}).`;
    },
  });

  const proposeAction = betaZodTool({
    name: "propose_action",
    description:
      "Propone al titolare un'azione che va verso l'esterno o costa soldi (inviare un messaggio a un cliente, " +
      "pubblicare un post, lanciare una campagna, mandare una email). NON viene eseguita: finisce nella lista " +
      "da approvare. Scrivi un titolo breve e concreto, es. 'Ricontatta Rossi per il preventivo infissi'.",
    inputSchema: z.object({
      agent: z.enum(AGENT_IDS).describe("Agente del team che propone l'azione"),
      type: z.enum(["send_whatsapp", "publish_post", "launch_campaign", "send_email"]),
      title: z.string(),
      payload: z
        .object({
          to: z.string().optional().describe("Telefono o email del destinatario"),
          text: z.string().optional(),
          content_id: z.string().optional(),
          daily_budget_eur: z.number().optional(),
        })
        .describe("Dati necessari a eseguire l'azione"),
    }),
    run: async ({ agent, type, title, payload }) => {
      const { data, error } = await db
        .from("pending_actions")
        .insert({ business_id: businessId, agent, type, title, payload })
        .select("id")
        .single();
      if (error) throw error;
      return `Azione proposta (${data.id}): in attesa che il titolare dica "sì, fallo".`;
    },
  });

  // ───────────── Agenda ─────────────
  const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Giorno, formato YYYY-MM-DD");

  const listAgenda = betaZodTool({
    name: "list_appointments",
    description: "Elenca gli appuntamenti confermati in agenda a partire da un giorno, con id, cliente e orario.",
    inputSchema: z.object({ from: dateField.optional(), days: z.number().int().min(1).max(60).optional() }),
    run: async ({ from, days }) => {
      const list = await listAppointments(businessId, from, days);
      if (!list.length) return "Nessun appuntamento in questo periodo.";
      return list.map((a) => `${a.id} | ${describeSlot(a)} | ${a.title}${a.location ? ` | ${a.location}` : ""}`).join("\n");
    },
  });

  // Ai clienti si mostrano solo gli orari occupati, mai i nomi di altri clienti.
  const busySlots = betaZodTool({
    name: "busy_slots",
    description:
      "Orari già occupati in agenda nei prossimi giorni. Incrociali con gli orari e le regole per gli appuntamenti del profilo " +
      "per proporre al cliente due o tre orari liberi.",
    inputSchema: z.object({ from: dateField.optional(), days: z.number().int().min(1).max(30).optional() }),
    run: async ({ from, days }) => {
      const list = await listAppointments(businessId, from, days ?? 14);
      return list.length ? `Occupato:\n${list.map(describeSlot).join("\n")}` : "Agenda libera in questo periodo.";
    },
  });

  const book = (createdBy: string) =>
    betaZodTool({
      name: "book_appointment",
      description:
        "Fissa un appuntamento in agenda (sopralluogo, visita, chiamata...). Usalo solo dopo che il cliente ha scelto giorno e ora. " +
        "Se l'orario è occupato ricevi un errore: proponi un altro orario.",
      inputSchema: z.object({
        date: dateField,
        time: z.string().regex(/^\d{2}:\d{2}$/).describe("Ora italiana, HH:MM"),
        duration_minutes: z.number().int().min(10).max(600).default(60),
        title: z.string().describe("Es. 'Sopralluogo finestre - Lucia Verdi'"),
        phone: z.string().optional().describe("Telefono del cliente, per collegare l'appuntamento alla sua scheda"),
        location: z.string().optional(),
        notes: z.string().optional(),
      }),
      run: async ({ date, time, duration_minutes, title, phone, location, notes }) => {
        let contactId: string | null = null;
        if (phone) {
          const { data } = await db.from("contacts").select("id").eq("business_id", businessId).eq("phone", phone).maybeSingle();
          contactId = data?.id ?? null;
        }
        try {
          const a = await bookAppointment({
            businessId, date, time, durationMinutes: duration_minutes, title, contactId, location, notes, createdBy,
          });
          return `Appuntamento fissato: ${describeSlot(a)} (${a.id}). Il titolare lo vede in Agenda.`;
        } catch (e) {
          if (e instanceof SlotTakenError) return `${e.message}. Proponi un altro orario.`;
          throw e;
        }
      },
    });

  const cancelAppointment = betaZodTool({
    name: "cancel_appointment",
    description: "Annulla un appuntamento dato il suo id (da list_appointments). Non avvisa il cliente: se serve, proponi un messaggio.",
    inputSchema: z.object({ id: z.string() }),
    run: async ({ id }) => {
      const { error, count } = await db
        .from("appointments")
        .update({ status: "annullato" }, { count: "exact" })
        .eq("id", id)
        .eq("business_id", businessId);
      if (error) throw error;
      return count ? "Appuntamento annullato." : "Appuntamento non trovato.";
    },
  });

  // ───────────── Recensioni ─────────────
  const requestReview = betaZodTool({
    name: "request_review",
    description: "Prepara, da approvare, il messaggio WhatsApp che chiede una recensione a un cliente soddisfatto.",
    inputSchema: z.object({ phone: z.string() }),
    run: async ({ phone }) => {
      const { data } = await db.from("contacts").select("id").eq("business_id", businessId).eq("phone", phone).maybeSingle();
      if (!data) return "Contatto non trovato: salvalo prima con upsert_contact.";
      const r = await proposeReviewRequest(businessId, data.id);
      return r.ok ? "Richiesta di recensione pronta: il titolare la approva in dashboard." : `Non preparata: ${r.reason}.`;
    },
  });

  return {
    /** Tutti gli strumenti: per la chat tra titolare e Manager. */
    manager: [getBusinessProfile, searchContacts, upsertContact, saveDraft, proposeAction, listAgenda, book("manager"), cancelAppointment, requestReview],
    /** Strumenti ridotti per chi risponde ai clienti finali. */
    customer: [getBusinessProfile, upsertContact, proposeAction, busySlots, book("whatsapp_reply")],
  };
}
