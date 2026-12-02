# Agenti — scheletro della piattaforma

Piattaforma SaaS per piccole attività: un **Manager** IA coordina un team di agenti (WhatsApp, CRM, contenuti, ads). Il titolare parla con il Manager in chat e approva con **"Sì, fallo"** tutto ciò che contatta clienti o spende soldi.

Progetto indipendente dal sito personale nella cartella principale: ha `package.json`, build e deploy propri.

## Stack

| Parte | Scelta |
|---|---|
| Web app | Next.js 16 (App Router), TypeScript, Tailwind |
| Database, login, storage | Supabase (Postgres + RLS, login con link via email) |
| Agenti | Claude API (`@anthropic-ai/sdk`, tool runner): Sonnet 5.5 per il Manager, Haiku 5.5 per le risposte ai clienti |
| Messaggi | WhatsApp Cloud API (Meta) |
| Pagamenti | Stripe (abbonamenti) + crediti a consumo in Postgres |
| Deploy | Dockerfile (Coolify), come il sito |

## Come funziona

```
Titolare ──chat──▶ /api/chat ──▶ Manager (Claude + strumenti)
                                    │  legge/scrive CRM, salva bozze
                                    └─ propose_action ─▶ pending_actions
Dashboard "Sì, fallo" ─▶ executeAction ─▶ WhatsApp / social / ads

Cliente ──WhatsApp──▶ /api/webhooks/whatsapp ──▶ agente "customer"
                         ├─ risposta automatica attiva → risponde subito
                         └─ altrimenti → risposta da approvare
```

- **Strumenti** (`lib/agent/tools.ts`): leggere il profilo, cercare e aggiornare i contatti e salvare bozze agiscono subito. Inviare messaggi, pubblicare, lanciare campagne e mandare email creano solo una `pending_action`.
- **Sicurezza multi-cliente**: il `businessId` entra negli strumenti dal server, mai dal modello. Le RLS isolano i dati per attività. Piano e crediti li modifica solo il server.
- **Crediti** (`lib/credits.ts`): una risposta a un cliente scala 0,1 crediti, un messaggio al Manager 1 credito, in modo atomico (funzione `spend_credits`). I prezzi coprono il costo dell'IA: ~0,003 € e ~0,02–0,05 € a turno, contro ~0,01 € e ~0,10 € incassati. Ogni fattura Stripe pagata ricarica 1.000 crediti.
- **Team** (`lib/agent/catalog.ts`): 30 agenti in 5 reparti. Quelli segnati `ready: false` sono il lavoro da fare.

## Struttura

```
app/
  page.tsx                     landing
  auth/login, auth/callback    login con link via email
  onboarding/                  10 domande → profilo dell'attività
  dashboard/                   risposta automatica, azioni da approvare, team, chat
  crm/                         lista contatti e scheda con la conversazione
  api/chat                     chat con il Manager
  api/webhooks/whatsapp        messaggi in arrivo da Meta
  api/webhooks/stripe          piano e crediti
  api/billing/checkout         avvio abbonamento
components/Chat.tsx
lib/
  agent/  catalog.ts, tools.ts, orchestrator.ts, actions.ts
  supabase/  server.ts (utente), admin.ts (service role), browser.ts
  channels/whatsapp.ts
  billing/stripe.ts
  credits.ts
supabase/migrations/0001_init.sql
```

## Avvio in locale

```bash
cd agenti
npm install
cp .env.example .env.local      # compila le variabili
npm run dev                     # http://localhost:3001
```

1. **Supabase**: crea un progetto ed esegui in ordine i file in `supabase/migrations/` (SQL editor oppure `supabase db push`). In *Authentication → URL configuration* aggiungi `http://localhost:3001/auth/callback`.
2. **Claude**: metti `ANTHROPIC_API_KEY`.
3. **Crediti di prova**: per provare la chat senza Stripe, dall'SQL editor:
   `select grant_credits('<id attività>', 100, 'test');`
4. **WhatsApp** (facoltativo): su Meta for Developers crea un'app WhatsApp e imposta il webhook su `https://<dominio>/api/webhooks/whatsapp` con `WHATSAPP_VERIFY_TOKEN`. Poi salva il `phone_number_id` nella colonna `businesses.whatsapp_phone_number_id`.
5. **Stripe** (facoltativo): crea due prezzi (99 €/mese, 799 €/anno). Il webhook va su `/api/webhooks/stripe` con gli eventi `checkout.session.completed`, `invoice.paid` e `customer.subscription.deleted`.

## Roadmap

**MVP**
- [x] Login, onboarding, dashboard, chat con il Manager
- [x] CRM base + approvazioni + crediti
- [x] Agente WhatsApp (solo testo)
- [x] Abbonamenti Stripe
- [x] Interruttore "risposta automatica" in dashboard
- [x] Pagina CRM: lista con fasi, ricerca, "da ricontattare", scheda contatto con conversazione
- [ ] Job pianificato: follow-up scaduti → azioni proposte; ricarica mensile del piano annuale
- [ ] Coda con retry per i webhook (es. Inngest)

**Dopo**
- [ ] WhatsApp: vocali (trascrizione) e foto; template per scrivere fuori dalla finestra di 24 ore
- [ ] Instagram/Messenger (stessa Graph API)
- [ ] Pubblicazione social e generazione immagini
- [ ] Meta Ads e Google Ads (richiedono app review e developer token: chiederli subito)
- [ ] Analisi concorrenti tramite Meta Ad Library
- [ ] Landing page pubblicabili, articoli di blog
- [ ] Server MCP per usare il Manager da Claude o ChatGPT
- [ ] Agente telefonico (Twilio + servizio vocale)
- [ ] PWA installabile
