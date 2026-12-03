import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { AGENT_IDS } from "./catalog";
import { bookAppointment, describeSlot, listAppointments, SlotTakenError } from "./agenda";
import { proposeReviewRequest } from "./reviews";
import { cleanItems, createQuote, euro, proposeSendQuote, quoteUrl, totals } from "@/lib/quotes";
import { createPage, pageUrl } from "@/lib/pages";
import { coerce, fieldKey, readFields } from "@/lib/crm-fields";
import { normalizePhone } from "@/lib/phone";
import { proposeCampaign } from "@/lib/campaigns";
import { buildReport, reportRows } from "@/lib/stats";
import { generateImage, ImagesNotConfiguredError } from "@/lib/images";
import { InsufficientCreditsError } from "@/lib/credits";
import { searchCompetitorAds } from "@/lib/ads/ad-library";
import { campaignTitle, metaCampaignResults, pauseMetaCampaign, proposeMetaCampaign } from "@/lib/ads/meta-ads";
import { notifyApprovalLater } from "@/lib/push";
import { notify } from "@/lib/push";

/**
 * Strumenti dell'agente. Regola d'oro: gli strumenti che LEGGONO o scrivono nel CRM
 * agiscono subito; quelli che spendono soldi o parlano col mondo esterno creano
 * solo una `pending_action` che il titolare approva ("sì, fallo").
 *
 * Gli strumenti sono creati per ogni attività: il businessId viene dal server,
 * mai dal modello, così un agente non può toccare dati di altri clienti.
 */
export function buildTools(businessId: string, ctx: { contactId?: string; customerPhone?: string } = {}) {
  const db = createAdminClient();

  const getBusinessProfile = betaZodTool({
    name: "get_business_profile",
    description: "Legge il profilo dell'attività: settore, zona, tono, prodotti, prezzi, clienti tipo.",
    inputSchema: z.object({}),
    run: async () => {
      const { data, error } = await db
        .from("businesses")
        .select("name, sector, area, tone, profile, credits, plan, custom_fields")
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
    description:
      "Crea o aggiorna un contatto nel CRM (chiave: telefono). Usalo per salvare cosa hai capito del cliente. " +
      "Nelle chat Instagram e Messenger aggiorna la scheda di chi sta scrivendo: il telefono lo aggiungi solo se te lo dà.",
    inputSchema: z.object({
      phone: z.string().optional().describe("Numero in formato internazionale, es. 393331234567"),
      name: z.string().optional(),
      email: z.string().optional(),
      stage: z.enum(["nuovo", "contattato", "preventivo", "vinto", "perso"]).optional(),
      notes: z.string().optional().describe("Bisogno, budget, tempi, obiezioni"),
      next_follow_up_at: z
        .string()
        .optional()
        .describe("Giorno del prossimo ricontatto, formato YYYY-MM-DD. Quel giorno il sistema prepara un messaggio da approvare."),
      custom: z
        .record(z.string(), z.string())
        .optional()
        .describe("Campi personalizzati della scheda (vedi get_business_profile → custom_fields), per chiave: es. {\"metri_quadri\": \"80\"}"),
    }),
    run: async ({ custom, phone, ...input }) => {
      // Chi scrive da Instagram o Messenger ha già una scheda (ctx.contactId): si aggiorna quella.
      if (!ctx.contactId && !phone) return "Serve il telefono del cliente per salvarlo nel CRM.";
      const existingQ = db.from("contacts").select("id, custom").eq("business_id", businessId);
      const { data: prev } = ctx.contactId
        ? await existingQ.eq("id", ctx.contactId).maybeSingle()
        : await existingQ.eq("phone", phone!).maybeSingle();

      let customData: Record<string, unknown> | undefined;
      if (custom && Object.keys(custom).length) {
        const { data: b } = await db.from("businesses").select("custom_fields").eq("id", businessId).single();
        const fields = readFields(b?.custom_fields);
        const merged: Record<string, unknown> = { ...(prev?.custom ?? {}) };
        for (const f of fields) if (custom[f.key] !== undefined) merged[f.key] = coerce(f.type, custom[f.key]);
        customData = merged;
      }

      let id: string;
      if (ctx.contactId) {
        if (!prev) return "Scheda del cliente non trovata.";
        const update: Record<string, unknown> = { ...input, ...(customData ? { custom: customData } : {}) };
        if (phone) {
          const clean = normalizePhone(phone);
          const { data: other } = await db.from("contacts").select("id").eq("business_id", businessId).eq("phone", clean).neq("id", prev.id).maybeSingle();
          if (!other) update.phone = clean; // se il numero è già di un'altra scheda, non le unisco: lo segno nelle note
          else update.notes = [input.notes, `Telefono ${clean} (già presente in un'altra scheda)`].filter(Boolean).join("\n");
        }
        const { error } = await db.from("contacts").update(update).eq("id", prev.id).eq("business_id", businessId);
        if (error) throw error;
        id = prev.id;
      } else {
        const { data, error } = await db
          .from("contacts")
          .upsert({ business_id: businessId, phone, ...input, ...(customData ? { custom: customData } : {}) }, { onConflict: "business_id,phone" })
          .select("id")
          .single();
        if (error) throw error;
        id = data.id;
      }
      if (input.stage === "vinto") {
        const r = await proposeReviewRequest(businessId, id);
        if (r.ok) return `Contatto salvato (${id}). Ho preparato la richiesta di recensione da approvare.`;
      }
      return `Contatto salvato (${id}).`;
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
      media_id: z.string().uuid().optional().describe("Id di un'immagine creata con generate_image da allegare"),
    }),
    run: async ({ kind, channel, title, text, scheduled_at, media_id }) => {
      if (media_id) {
        const { data: m } = await db.from("media").select("id").eq("id", media_id).eq("business_id", businessId).maybeSingle();
        if (!m) return "Immagine non trovata: controlla l'id.";
      }
      const { data, error } = await db
        .from("content_items")
        .insert({ business_id: businessId, kind, channel, body: { title, text }, scheduled_at, media_id: media_id ?? null })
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
      type: z.enum(["send_whatsapp", "publish_post", "send_email"]).describe("Per le campagne pubblicitarie usa propose_ad_campaign"),
      title: z.string(),
      payload: z
        .object({
          to: z.string().optional().describe("Telefono o email del destinatario"),
          subject: z.string().optional().describe("Oggetto, solo per send_email"),
          text: z.string().optional(),
          content_id: z.string().optional().describe("Per publish_post: id della bozza salvata con save_draft"),
          channels: z.array(z.enum(["facebook", "instagram", "google"])).optional().describe("Per publish_post: dove pubblicare"),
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
      // Dalla chat col Manager il titolare è già lì; dalle conversazioni coi clienti va avvisato.
      if (ctx.customerPhone || ctx.contactId) notifyApprovalLater(businessId, title);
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
        let contactId: string | null = ctx.contactId ?? null;
        if (!contactId && ctx.customerPhone) phone = ctx.customerPhone;
        if (phone && !contactId) {
          const { data } = await db.from("contacts").select("id").eq("business_id", businessId).eq("phone", phone).maybeSingle();
          contactId = data?.id ?? null;
        }
        try {
          const a = await bookAppointment({
            businessId, date, time, durationMinutes: duration_minutes, title, contactId, location, notes, createdBy,
          });
          if (createdBy !== "manager") {
            void notify(businessId, "appuntamenti", { title: "Nuovo appuntamento", body: `${describeSlot(a)}: ${title}`, url: "/agenda" });
          }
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

  // ───────────── Preventivi ─────────────
  const createQuoteTool = betaZodTool({
    name: "create_quote",
    description:
      "Crea un preventivo (bozza) con le voci e i prezzi del listino nel profilo: non inventare prezzi. " +
      "Restituisce il link alla pagina del preventivo. Con send=true prepara anche l'invio su WhatsApp, da approvare.",
    inputSchema: z.object({
      title: z.string().describe("Es. 'Sostituzione 4 finestre PVC'"),
      phone: z.string().optional().describe("Telefono del cliente (deve essere già nei contatti)"),
      items: z.array(z.object({
        descrizione: z.string(),
        quantita: z.number().positive(),
        prezzo: z.number().nonnegative().describe("Prezzo unitario IVA inclusa, in euro"),
      })).min(1),
      vat_rate: z.number().optional().describe("Aliquota IVA: 22 di solito, 10 per ristrutturazioni e posa, 4 in casi particolari"),
      notes: z.string().optional().describe("Condizioni, tempi di consegna, cosa è escluso"),
      valid_days: z.number().int().min(1).max(180).optional(),
      send: z.boolean().optional(),
    }),
    run: async ({ title, phone, items, vat_rate, notes, valid_days, send }) => {
      let contactId: string | null = null;
      if (phone) {
        const { data } = await db.from("contacts").select("id").eq("business_id", businessId).eq("phone", phone).maybeSingle();
        contactId = data?.id ?? null;
      }
      const clean = cleanItems(items);
      if (!clean.length) return "Nessuna voce valida nel preventivo.";
      const q = await createQuote({ businessId, title, items: clean, contactId, notes, validDays: valid_days, vatRate: vat_rate });
      const t = totals(clean, vat_rate ?? 22);
      let msg = `Preventivo n. ${q.number} creato: totale ${euro(t.totale)} IVA inclusa. Link: ${quoteUrl(q.public_token)}`;
      if (send) {
        const r = await proposeSendQuote(businessId, q.id);
        msg += r.ok ? ". Invio su WhatsApp pronto da approvare." : `. Invio non preparato: ${r.reason}.`;
      }
      return msg;
    },
  });

  // ───────────── Pagine ─────────────
  const createPageTool = betaZodTool({
    name: "create_page",
    description:
      "Crea una landing page (con modulo contatti) o un articolo di blog, ospitati su Clarillo. La pagina nasce NON pubblicata: " +
      "il titolare la rilegge e la pubblica dalla sezione Pagine. Per gli articoli scrivi in markdown semplice (## titoli, elenchi, **grassetto**).",
    inputSchema: z.object({
      kind: z.enum(["landing", "article"]),
      title: z.string(),
      headline: z.string().optional().describe("Landing: titolo grande"),
      sub: z.string().optional().describe("Landing: sottotitolo"),
      bullets: z.array(z.string()).max(6).optional().describe("Landing: vantaggi"),
      offer: z.string().optional().describe("Landing: offerta, solo se presente nel profilo"),
      cta: z.string().optional().describe("Landing: testo del bottone, es. 'Chiedi il sopralluogo gratuito'"),
      markdown: z.string().optional().describe("Articolo: testo completo"),
      excerpt: z.string().optional().describe("Articolo: riassunto di una frase"),
    }),
    run: async ({ kind, title, headline, sub, bullets, offer, cta, markdown, excerpt }) => {
      const body = kind === "landing"
        ? { headline: headline || title, sub, bullets, offer, cta }
        : { markdown: markdown ?? "", excerpt };
      if (kind === "article" && !markdown) return "Manca il testo dell'articolo.";
      const p = await createPage({ businessId, kind, title, body });
      return `Pagina creata, non ancora pubblicata. Anteprima: ${pageUrl(p.slug)} (visibile al pubblico solo dopo la pubblicazione).`;
    },
  });

  // ───────────── CRM su misura ─────────────
  const addCrmField = betaZodTool({
    name: "add_crm_field",
    description: "Aggiunge un campo alla scheda contatto (es. 'Metri quadri', 'Data matrimonio', 'Budget'). Usalo quando il titolare lo chiede.",
    inputSchema: z.object({ label: z.string().max(40), type: z.enum(["testo", "numero", "data", "si_no"]) }),
    run: async ({ label, type }) => {
      const { data: b } = await db.from("businesses").select("custom_fields").eq("id", businessId).single();
      const fields = readFields(b?.custom_fields);
      const key = fieldKey(label);
      if (fields.some((f) => f.key === key)) return `Il campo "${label}" esiste già (chiave ${key}).`;
      if (fields.length >= 20) return "Ci sono già 20 campi personalizzati: è il massimo.";
      const { error } = await db.from("businesses").update({ custom_fields: [...fields, { key, label, type }] }).eq("id", businessId);
      if (error) throw error;
      return `Campo "${label}" aggiunto (chiave ${key}). Lo compili con upsert_contact → custom.`;
    },
  });

  // ───────────── Analista ─────────────
  const getStats = betaZodTool({
    name: "get_stats",
    description:
      "Numeri dell'attività negli ultimi N giorni confrontati con i N precedenti: contatti, clienti che hanno scritto, " +
      "preventivi fatti e accettati (con il valore), appuntamenti, provenienza dei contatti, fasi del CRM e consigli già calcolati.",
    inputSchema: z.object({ days: z.number().int().min(1).max(365).default(30) }),
    run: async ({ days }) => {
      const r = await buildReport(businessId, days);
      return JSON.stringify({ giorni: days, righe: reportRows(r), valore_accettato_eur: r.current.valoreAccettato, da_landing: r.current.daPagine, ...r.snapshot, consigli: r.consigli });
    },
  });

  // ───────────── Newsletter ─────────────
  const createNewsletter = betaZodTool({
    name: "create_newsletter",
    description:
      "Prepara una newsletter via email per i contatti che hanno dato il consenso e la mette tra le azioni da approvare. " +
      "Il testo è markdown semplice; {nome} diventa il nome del cliente. Il link per disiscriversi lo aggiunge il sistema.",
    inputSchema: z.object({
      subject: z.string().min(3).max(150),
      body: z.string().min(20).max(15000),
      stages: z.array(z.enum(["nuovo", "contattato", "preventivo", "vinto", "perso"])).optional().describe("Solo contatti in queste fasi; vuoto = tutti"),
    }),
    run: async ({ subject, body, stages }) => {
      const r = await proposeCampaign({ businessId, subject, body, stages, createdBy: "email_marketing" });
      if (!r.recipients)
        return `Bozza salvata (${r.campaignId}), ma nessun contatto ha ancora dato il consenso alle email: il titolare lo segna nella scheda contatto, oppure arriva dal modulo delle landing page.`;
      return `Newsletter pronta per ${r.recipients} contatti, in attesa dell'ok del titolare (pagina Newsletter o Dashboard).`;
    },
  });

  // ───────────── Immagini ─────────────
  const generateImageTool = betaZodTool({
    name: "generate_image",
    description:
      "Crea un'immagine con l'IA per un post o un annuncio (costa 5 crediti). Descrivi la scena in modo concreto, " +
      "senza testo scritto nell'immagine. Non usarla per far sembrare reali lavori o prodotti che l'attività non ha.",
    inputSchema: z.object({
      prompt: z.string().min(5).max(1500).describe("Descrizione della scena, meglio in inglese"),
      format: z.enum(["quadrato", "verticale", "orizzontale"]).default("quadrato"),
    }),
    run: async ({ prompt, format }) => {
      try {
        const img = await generateImage(businessId, prompt, format);
        return `Immagine creata (id ${img.id}): ${img.url}. La trovi in Contenuti; allegala a una bozza con save_draft → media_id.`;
      } catch (e) {
        if (e instanceof ImagesNotConfiguredError || e instanceof InsufficientCreditsError) return e.message;
        throw e;
      }
    },
  });

  // ───────────── Pubblicità e concorrenti ─────────────
  const competitorAds = betaZodTool({
    name: "search_competitor_ads",
    description: "Cerca nella Libreria inserzioni di Meta le pubblicità attive in Italia con certe parole (es. 'infissi Perugia'). Utile per capire cosa fanno i concorrenti.",
    inputSchema: z.object({ terms: z.string().min(2).max(100) }),
    run: async ({ terms }) => {
      try {
        const ads = await searchCompetitorAds(terms);
        return ads.length ? JSON.stringify(ads) : "Nessuna inserzione attiva trovata con queste parole.";
      } catch (e) {
        return e instanceof Error ? e.message : "Ricerca non riuscita";
      }
    },
  });

  const proposeAdCampaign = betaZodTool({
    name: "propose_ad_campaign",
    description:
      "Propone una campagna su Facebook e Instagram che porta persone della zona a un link (di solito una landing page Clarillo). " +
      "Parte solo quando il titolare approva; il budget lo paga lui sul suo account pubblicitario. Prima chiedi o conferma budget e durata.",
    inputSchema: z.object({
      name: z.string().min(3).max(120),
      daily_budget_eur: z.number().positive(),
      days: z.number().int().min(1).max(30),
      text: z.string().min(10).max(1500).describe("Testo principale dell'inserzione"),
      headline: z.string().min(3).max(80),
      link_url: z.string().describe("Link https dove porta l'inserzione"),
      city: z.string().describe("Città al centro della zona, es. Perugia"),
      radius_km: z.number().min(1).max(80),
      age_min: z.number().int().min(18).max(65).optional(),
      age_max: z.number().int().min(18).max(65).optional(),
      media_id: z.string().uuid().optional().describe("Immagine creata con generate_image"),
      housing: z.boolean().optional().describe("true se l'inserzione riguarda case in vendita o affitto"),
    }),
    run: async (input) => {
      const r = await proposeMetaCampaign(businessId, input);
      if (!r.ok) return `Campagna non proposta: ${r.reason}.`;
      return `Campagna proposta: ${campaignTitle(input.name, input.daily_budget_eur, input.days)}. Parte quando il titolare dice "sì, fallo".`;
    },
  });

  const adCampaigns = betaZodTool({
    name: "ad_campaigns",
    description: "Elenca le campagne pubblicitarie con stato e risultati (spesa, persone raggiunte, clic). Con pause_id mette subito in pausa una campagna attiva.",
    inputSchema: z.object({ pause_id: z.string().uuid().optional() }),
    run: async ({ pause_id }) => {
      if (pause_id) {
        await pauseMetaCampaign(businessId, pause_id);
        return "Campagna messa in pausa: non spende più.";
      }
      const { data } = await db.from("ad_campaigns").select("id, name, status, daily_budget, days, created_at, error").eq("business_id", businessId).order("created_at", { ascending: false }).limit(10);
      const out = [];
      for (const c of data ?? []) {
        let risultati = null;
        if (c.status === "attiva" || c.status === "in_pausa" || c.status === "finita") {
          risultati = await metaCampaignResults(businessId, c.id).catch(() => null);
        }
        out.push({ ...c, risultati });
      }
      return out.length ? JSON.stringify(out) : "Nessuna campagna finora.";
    },
  });

  // ───────────── Appuntamenti del cliente che sta scrivendo ─────────────
  // Chi è il cliente lo decide il server (telefono del mittente o scheda della chat social), mai il modello:
  // così nessuno può annullare gli appuntamenti di un altro scrivendo un numero diverso.
  const myContactId = async () => {
    if (ctx.contactId) return ctx.contactId;
    if (!ctx.customerPhone) return null;
    const { data } = await db.from("contacts").select("id").eq("business_id", businessId).eq("phone", ctx.customerPhone).maybeSingle();
    return data?.id ?? null;
  };

  const myAppointments = betaZodTool({
    name: "my_appointments",
    description: "Appuntamenti futuri del cliente che sta scrivendo, con id, giorno e ora.",
    inputSchema: z.object({}),
    run: async () => {
      const id = await myContactId();
      if (!id) return "Nessun appuntamento trovato per questo cliente.";
      const { data } = await db.from("appointments").select("id, title, starts_at, ends_at")
        .eq("business_id", businessId).eq("contact_id", id).eq("status", "confermato").gte("starts_at", new Date().toISOString()).order("starts_at").limit(10);
      return data?.length ? data.map((a) => `${a.id}: ${a.title}, ${describeSlot(a)}`).join("\n") : "Nessun appuntamento in programma per questo cliente.";
    },
  });

  const cancelMyAppointment = betaZodTool({
    name: "cancel_my_appointment",
    description: "Annulla un appuntamento del cliente che sta scrivendo (id da my_appointments). Per spostarlo: prima fissa il nuovo orario con book_appointment, poi annulla il vecchio.",
    inputSchema: z.object({ id: z.string().uuid() }),
    run: async ({ id }) => {
      const mine = await myContactId();
      if (!mine) return "Questo cliente non ha appuntamenti.";
      const { data } = await db.from("appointments").update({ status: "annullato" })
        .eq("id", id).eq("business_id", businessId).eq("contact_id", mine).eq("status", "confermato").select("title, starts_at, ends_at").maybeSingle();
      if (data) void notify(businessId, "appuntamenti", { title: "Appuntamento annullato dal cliente", body: `${describeSlot(data)}: ${data.title}`, url: "/agenda" });
      return data ? `Annullato: ${data.title}, ${describeSlot(data)}. Il titolare lo vede in Agenda.` : "Appuntamento non trovato tra quelli di questo cliente.";
    },
  });

  return {
    /** Tutti gli strumenti: per la chat tra titolare e Manager. */
    manager: [getBusinessProfile, searchContacts, upsertContact, saveDraft, proposeAction, listAgenda, book("manager"), cancelAppointment, requestReview,
      createQuoteTool, createPageTool, addCrmField, getStats, createNewsletter, generateImageTool, competitorAds, proposeAdCampaign, adCampaigns],
    /** Strumenti ridotti per chi risponde ai clienti finali. */
    customer: [getBusinessProfile, upsertContact, proposeAction, busySlots, book("whatsapp_reply"), myAppointments, cancelMyAppointment],
  };
}
