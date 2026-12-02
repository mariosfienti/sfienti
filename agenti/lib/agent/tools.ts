import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { AGENT_IDS } from "./catalog";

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

  return {
    /** Tutti gli strumenti: per la chat tra titolare e Manager. */
    manager: [getBusinessProfile, searchContacts, upsertContact, saveDraft, proposeAction],
    /** Strumenti ridotti per chi risponde ai clienti finali. */
    customer: [getBusinessProfile, upsertContact, proposeAction],
  };
}
