# Clarillo

Sito e app di **Clarillo** (clarillo.com): piattaforma SaaS per piccole attività. un **Manager** IA coordina un team di agenti (WhatsApp, CRM, contenuti, ads). Il titolare parla con il Manager in chat e approva con **"Sì, fallo"** tutto ciò che contatta clienti o spende soldi.

**Per partire: segui [AVVIO.md](AVVIO.md)**, la guida passo passo da zero all'app online.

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
- **Follow-up** (`lib/agent/followups.ts`): ogni mattina, per ogni contatto con la data di ricontatto scaduta, il sistema prepara un messaggio da approvare. Se il cliente ha scritto nelle ultime 24 ore il testo lo scrive l'agente (Haiku); altrimenti si usa il modello approvato da Meta, come impone WhatsApp. Al massimo 20 per attività al giorno, nessun doppione, e se il cliente scrive prima dell'approvazione il follow-up si annulla. Dopo l'invio o il rifiuto la data di ricontatto si azzera. La data la mettono il titolare nel CRM o gli agenti quando il cliente chiede di risentirsi.
- **WhatsApp per cliente** (`lib/channels/whatsapp-accounts.ts`): il cliente autorizza l'app della piattaforma sul proprio account WhatsApp Business. Il server scambia il codice con un token, controlla che il numero appartenga all'account, iscrive l'app ai webhook, registra il numero sulla Cloud API e salva token e PIN cifrati (AES-256-GCM). Un numero può appartenere a una sola attività. È supportata anche la *coexistence*, cioè lo stesso numero usato anche nell'app WhatsApp Business sul telefono.
- **Team** (`lib/agent/catalog.ts`): 30 agenti in 5 reparti. Quelli segnati `ready: false` sono il lavoro da fare.

## Struttura

```
app/
  (sito)/                      sito pubblico: home, privacy, modulo di candidatura alla fase pilota
  auth/login, auth/callback    login con link via email
  onboarding/                  10 domande → profilo dell'attività
  dashboard/                   risposta automatica, azioni da approvare, team, chat
  crm/                         lista contatti e scheda con la conversazione
  profilo/                     modifica di ciò che gli agenti sanno dell'attività
  api/chat                     chat con il Manager
  api/webhooks/whatsapp        messaggi in arrivo da Meta
  api/webhooks/stripe          piano e crediti
  api/cron/follow-ups          giro giornaliero dei ricontatti
  api/whatsapp/connect         collegamento del numero WhatsApp del cliente
  api/billing/checkout         avvio abbonamento
components/Chat.tsx
lib/
  agent/  catalog.ts, tools.ts, orchestrator.ts, actions.ts
  supabase/  server.ts (utente), admin.ts (service role), browser.ts
  channels/whatsapp.ts
  billing/stripe.ts
  credits.ts
scripts/simula-whatsapp.mjs    simula un messaggio WhatsApp in arrivo (npm run simula)
supabase/migrations/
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
   Per provare anche i follow-up, che girano solo per le attività con un piano: `update businesses set plan = 'monthly' where id = '<id attività>';`
4. **WhatsApp** (facoltativo). Ogni cliente collega **il proprio numero** dalla dashboard (pulsante "Collega WhatsApp", Embedded Signup di Meta). La piattaforma ha una sola app Meta.
   - **Sviluppo, senza Partita IVA:** crea un'app su Meta for Developers, aggiungi il prodotto WhatsApp e usa il numero di test. Metti `WHATSAPP_ACCESS_TOKEN` (token temporaneo dalla pagina API Setup), `WHATSAPP_APP_SECRET` e `WHATSAPP_VERIFY_TOKEN`, e imposta il webhook su `https://<dominio>/api/webhooks/whatsapp` (campo `messages`). Poi scrivi a mano l'id del numero di test in `businesses.whatsapp_phone_number_id`.
   - **Produzione:** verifica l'azienda su Meta e diventa *Tech Provider*. In *Facebook Login for Business → Configurations* crea una configurazione per l'Embedded Signup e mettine l'id in `NEXT_PUBLIC_META_CONFIG_ID`, insieme a `NEXT_PUBLIC_META_APP_ID` e `TOKEN_ENCRYPTION_KEY` (`openssl rand -base64 32`). Il token di ogni cliente viene salvato cifrato e il browser non lo vede mai. I messaggi a pagamento li paga il cliente a Meta, sul proprio account.
5. **Stripe** (facoltativo): crea due prezzi (99 €/mese, 799 €/anno). Il webhook va su `/api/webhooks/stripe` con gli eventi `checkout.session.completed`, `invoice.paid` e `customer.subscription.deleted`.
6. **Follow-up automatici** (facoltativo): imposta `CRON_SECRET` e fai chiamare ogni mattina, per esempio alle 8:30:
   `curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<dominio>/api/cron/follow-ups`
   Su Coolify si fa con una *Scheduled Task*, in alternativa con un servizio gratuito come cron-job.org. Per ricontattare chi non scrive da più di 24 ore serve un modello WhatsApp approvato da Meta, di tipo *Utility* e in italiano, con nome uguale a `WHATSAPP_FOLLOWUP_TEMPLATE`. Corpo suggerito: "Ciao {{1}}, sono {{2}}. Ti scrivo per sapere se possiamo ancora aiutarti: rispondi pure qui."

## Roadmap

**MVP**
- [x] Login, onboarding, dashboard, chat con il Manager
- [x] CRM base + approvazioni + crediti
- [x] Agente WhatsApp (solo testo)
- [x] Collegamento del numero WhatsApp di ogni cliente (Embedded Signup)
- [x] Abbonamenti Stripe
- [x] Interruttore "risposta automatica" in dashboard
- [x] Pagina CRM: lista con fasi, ricerca, "da ricontattare", scheda contatto con conversazione
- [x] Follow-up automatici: ogni mattina i contatti da ricontattare diventano messaggi da approvare
- [x] Sito pubblico clarillo.com con candidature alla fase pilota (tabella `leads`)
- [x] Pagina Profilo: prezzi, orari, tono, domande frequenti e regole per gli agenti
- [ ] Ricarica mensile dei crediti per il piano annuale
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
