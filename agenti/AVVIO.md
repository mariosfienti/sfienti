# Guida all'avvio

Da zero a un'app funzionante, in ordine. Tempo stimato: circa un'ora.

Le chiavi segrete vanno solo nei file `.env.local` o nelle impostazioni di Coolify. Non vanno mai in chat né nel repository.

---

## 1. Supabase (circa 15 minuti)

1. Su supabase.com crea una **nuova organizzazione con piano Free**, separata da quella di TrustEU, e dentro un nuovo progetto. Regione consigliata: Europa (Francoforte). Costa uguale e risponde più in fretta.
2. **SQL Editor:** incolla ed esegui, uno alla volta e in ordine, i file in `supabase/migrations/`:
   `0001_init.sql`, `0002_auto_reply.sql`, `0003_whatsapp_accounts.sql`, `0004_leads.sql`, `0005_agenda.sql`, `0006_preventivi_pagine_crm.sql`, `0007_email_numeri_immagini.sql`, `0008_meta_google.sql`, `0009_notifiche.sql`.
   La 0007 crea anche il bucket pubblico `media` nello Storage (per le immagini generate).
3. **Authentication → URL Configuration**
   - *Site URL*: `http://localhost:3001`. Quando pubblichi diventa il dominio vero.
   - *Redirect URLs*: aggiungi `http://localhost:3001/auth/callback` e `https://<tuo-dominio>/auth/callback`.
4. **Authentication → Emails → SMTP Settings**: attiva Custom SMTP con Brevo.
   - Host `smtp-relay.brevo.com`, porta `587`.
   - Utente: il login SMTP di Brevo. Password: una **chiave SMTP** (Brevo → SMTP & API → SMTP).
   - Mittente: `no-reply@clarillo.com`. Prima verifica il dominio **clarillo.com** su Brevo (*Senders, Domains & Dedicated IPs → Domains*), aggiungendo i record DNS che ti indica.
5. **Authentication → Emails → Templates → Magic Link**: oggetto `Il tuo link per entrare`, corpo:
   ```html
   <h2>Ciao!</h2>
   <p>Clicca qui sotto per entrare. Il link vale per un'ora e funziona una volta sola.</p>
   <p><a href="{{ .ConfirmationURL }}">Entra</a></p>
   <p>Se non hai chiesto tu di entrare, ignora questa email.</p>
   ```
6. **Project Settings → API**: ti servono *Project URL*, la chiave *anon* (pubblica) e la chiave *service_role* (segreta).

## 2. Claude (circa 5 minuti)

1. Su console.anthropic.com crea una chiave API.
2. In *Billing* carica 10 $: bastano per settimane di prove.

## 3. Prova in locale (circa 15 minuti)

Serve Node 22. Se non ce l'hai sul computer, salta al punto 4 e prova direttamente online.

```bash
cd agenti
npm install
cp .env.example .env.local
```

In `.env.local` per le prove bastano queste righe, le altre si possono lasciare vuote:

```
NEXT_PUBLIC_SITE_URL=http://localhost:3001
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
ANTHROPIC_API_KEY=...
WHATSAPP_APP_SECRET=una-stringa-qualsiasi-per-le-prove
```

Poi `npm run dev` e apri http://localhost:3001.

1. **Accedi** con la tua email. Arriva il link: aprilo dallo stesso browser.
2. **Onboarding:** rispondi alle domande come se fossi un'attività vera, es. un serramentista. Più è realistico, più la prova è utile.
3. **Prepara l'attività di prova**: nell'SQL Editor di Supabase esegui
   ```sql
   -- id della tua attività
   select id, name from businesses;

   -- crediti, piano finto (per i follow-up) e numero WhatsApp finto (per il simulatore)
   select grant_credits('<id>', 100, 'test');
   update businesses set plan = 'monthly', whatsapp_phone_number_id = 'TEST' where id = '<id>';
   ```
4. **Chat con il Manager** in dashboard. Prova con:
   - "Fammi un piano per le prossime 4 settimane"
   - "Aggiungi Mario Rossi, 333 1234567, vuole 6 finestre in PVC, ricontattalo venerdì"
   - "Chi devo ricontattare?"
5. **Simula un cliente WhatsApp** da un secondo terminale:
   ```bash
   npm run simula -- "Buongiorno, quanto costa una finestra in PVC?"
   npm run simula -- "Sono a Perugia, ne servono 4" --da 393331112222 --nome "Lucia Verdi"
   ```
   Con la risposta automatica spenta, la risposta dell'agente compare in dashboard tra le azioni da approvare. Il contatto compare in **Contatti**, con la conversazione nella sua scheda. Approvare l'invio darà errore, perché il numero è finto: è normale.
6. **Profilo:** cambia un prezzo o aggiungi una regola, poi rimanda un messaggio simulato e verifica che l'agente ne tenga conto.

## 4. Pubblicazione su Coolify (circa 20 minuti)

1. **Nuova risorsa** → repository GitHub `mariosfienti/sfienti`, branch con questo codice.
   - *Build pack*: Dockerfile
   - *Base directory*: `/agenti`
   - *Porta*: `3000`
   - *Dominio*: es. `https://clarillo.com`
2. **Variabili d'ambiente**: le stesse di `.env.local`, con `NEXT_PUBLIC_SITE_URL` impostato sul dominio vero. Le variabili che iniziano con `NEXT_PUBLIC_` vanno segnate come **Build Variable**, perché Next le inserisce nell'app durante la build.
3. Aggiungi anche `CRON_SECRET`, generato con `openssl rand -hex 32`.
4. **Deploy.** Poi in Supabase aggiorna *Site URL* con il dominio vero.
5. **Follow-up ogni mattina**: in Coolify, *Scheduled Tasks* della risorsa, alle `30 8 * * *`:
   ```
   wget -qO- --header="Authorization: Bearer $CRON_SECRET" --post-data="" http://localhost:3000/api/cron/follow-ups
   ```
6. **Giro del mattino** (promemoria degli appuntamenti, email di riepilogo e, il lunedì, il report settimanale con i numeri), alle `40 8 * * *`:
   ```
   wget -qO- --header="Authorization: Bearer $CRON_SECRET" --post-data="" http://localhost:3000/api/cron/mattino
   ```
   L'email parte solo se su Coolify ci sono `BREVO_API_KEY` e `BREVO_SENDER_EMAIL`.
   Su Brevo autentica il dominio clarillo.com (Senders, Domains: codice, DKIM e DMARC), altrimenti le email finiscono in spam.
   **Newsletter dei clienti:** autentica su Brevo anche un sottodominio solo per loro, per esempio `posta.clarillo.com`,
   e metti su Coolify `NEWSLETTER_SENDER_EMAIL=newsletter@posta.clarillo.com`. Così una newsletter finita in spam
   non rovina la reputazione dei riepiloghi e degli avvisi (che restano su `BREVO_SENDER_EMAIL`). Le newsletter
   partono con il nome dell'attività e le risposte arrivano al titolare.
   **Dominio del cliente (facoltativo, lo fa il cliente da Collegamenti):** scrive il suo indirizzo (es. info@salonecarla.it),
   Clarillo aggiunge il dominio al nostro account Brevo e gli mostra i record DNS da copiare. Quando Brevo li trova
   (dal tasto «Verifica» o dal giro del mattino) le sue newsletter partono da quell'indirizzo. Se un giorno Brevo
   rifiuta quel mittente, l'email parte comunque dal nostro. Gli indirizzi Gmail, Libero, PEC e simili non si possono usare.
   Tieni d'occhio il piano Brevo: quello gratuito arriva a circa 300 email al giorno.
7. **Notifiche sul telefono:** genera le chiavi una volta sola, dal tuo computer, con `npx web-push generate-vapid-keys`.
   Su Coolify metti `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (la Public Key), `VAPID_PRIVATE_KEY` (la Private Key) e
   `VAPID_SUBJECT=mailto:info@clarillo.com`, poi rifai il deploy (la chiave pubblica entra nella build).
   Non cambiare le chiavi dopo: chi ha già attivato le notifiche dovrebbe riattivarle.
   I titolari installano Clarillo dal telefono (Android: «Installa»; iPhone: Safari, Condividi, «Aggiungi alla schermata Home»)
   e attivano le notifiche da Altro, Notifiche. Senza chiavi tutto funziona lo stesso, solo senza notifiche.
8. **Immagini (facoltativo):** crea un account su fal.ai, ricarica qualche euro e metti la chiave in `IMAGE_API_KEY`.
   Il modello predefinito (`fal-ai/flux/schnell`) costa pochi decimi di centesimo a immagine; noi ne scaliamo 5 crediti.
9. Il simulatore funziona anche contro il sito online:
   `npm run simula -- "Ciao" --url https://clarillo.com/api/webhooks/whatsapp`
   Il `WHATSAPP_APP_SECRET` nel tuo `.env.local` deve essere uguale a quello su Coolify.

## 5. Il sito clarillo.com

Il sito pubblico e l'app sono la stessa applicazione: la home è la pagina di presentazione, l'area clienti è su `/dashboard`.

1. **DNS:** dal pannello dove hai comprato clarillo.com, punta il dominio (record `A` per `clarillo.com` e per `www`) all'indirizzo IP del server Coolify.
2. In Coolify imposta come domini `https://clarillo.com,https://www.clarillo.com`.
3. **Prima di pubblicare, da completare:**
   - `NEXT_PUBLIC_PRIVACY_TITOLARE`: nome, cognome e indirizzo del titolare del trattamento (vedi `/privacy`). Fai rileggere l'informativa a un consulente.
   - `NEXT_PUBLIC_CONTACT_EMAIL`: una casella che leggi davvero, es. `info@clarillo.com`. Va creata dal fornitore del dominio, oppure si inoltra alla tua email.
   - Per ricevere un'email a ogni candidatura: `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` e `LEAD_NOTIFY_EMAIL`. Le candidature si vedono comunque in Supabase, nella tabella `leads`.
4. Rileggi i testi della home in `app/(sito)/page.tsx`, soprattutto le promesse: due mesi gratis, prezzi, "non vendiamo i dati".

## 6. Cosa controllare

- [ ] Arriva l'email di login (se no: impostazioni SMTP di Brevo e cartella spam).
- [ ] L'onboarding crea l'attività e porta alla dashboard.
- [ ] Il Manager risponde e il saldo crediti scende di 1 a messaggio.
- [ ] Un contatto aggiunto dal Manager compare in Contatti.
- [ ] Il messaggio simulato crea contatto, conversazione e azione da approvare.
- [ ] "No" su un'azione la toglie dalla lista.
- [ ] Dopo una modifica al Profilo l'agente usa le informazioni nuove.
- [ ] Il modulo "Candidati" della home salva una riga nella tabella `leads`.
- [ ] Il primo messaggio WhatsApp dell'agente dice che è un assistente virtuale.
- [ ] Con "Quando fissi appuntamenti" compilato nel Profilo, un cliente simulato che sceglie un orario finisce in **Agenda**.
- [ ] L'indirizzo del calendario aggiunto a Google Calendar mostra gli appuntamenti.
- [ ] Il Manager crea un preventivo ("fai un preventivo a Mario per 2 finestre") e il link si apre; "Accetto" lo segna accettato.
- [ ] Una landing page pubblicata da **Pagine** riceve un contatto dal modulo, che compare in Contatti.
- [ ] **Contatti → Importa da Excel** con un CSV di prova.
- [ ] Con il link recensioni nel Profilo, segnare un contatto come "Vinto" crea l'azione "Chiedi una recensione".
- [ ] **Newsletter:** segna il consenso su un contatto con la tua email, prepara una newsletter e inviala: arriva, e il link in fondo ti disiscrive.
- [ ] **Numeri** mostra i conteggi; chiedi al Manager "come sta andando questo mese?".
- [ ] Con `IMAGE_API_KEY`, **Contenuti → Crea immagine** salva un'immagine e scala 5 crediti.

Se qualcosa non va, copia l'errore che vedi (pagina o log di Coolify) e mandamelo.

## Dopo, con la Partita IVA

Verifica dell'azienda su Meta, app come Tech Provider, configurazione dell'Embedded Signup e modello WhatsApp per i follow-up (vedi README, punto 4). Da lì i clienti collegano il loro numero vero con il pulsante in dashboard.

### Facebook e Instagram (codice già pronto, si accende con le chiavi)

Nella **stessa app Meta** di WhatsApp:
1. Aggiungi i prodotti **Messenger**, **Instagram** e **Facebook Login for Business**.
2. Webhook di Messenger e Instagram: indirizzo `https://clarillo.com/api/webhooks/meta`, token di verifica uguale a `META_VERIFY_TOKEN`
   (o `WHATSAPP_VERIFY_TOKEN`). Campi: per la Pagina `messages` e `feed`; per Instagram `messages` e `comments`.
3. Facebook Login: indirizzo di ritorno `https://clarillo.com/api/meta/callback`. Se crei una "configurazione", metti il suo id in `META_SOCIAL_CONFIG_ID`.
4. **App Review**: chiedi i permessi elencati in `lib/channels/meta-accounts.ts` (pagine, messaggi, commenti, pubblicazione Instagram, `ads_management`).
   Meta vuole un video che mostri l'uso di ogni permesso, l'informativa privacy e un indirizzo per la cancellazione dei dati
   (va bene una pagina con le istruzioni: scrivere a info@clarillo.com).
5. Per la **Libreria inserzioni** (analisi concorrenti): conferma la tua identità su facebook.com/ID, poi genera un token
   dal Graph API Explorer e mettilo in `META_AD_LIBRARY_TOKEN`.
6. Inserzioni: il token del titolare dura 60 giorni, poi va ricollegato. Per evitarlo crea un **utente di sistema** nel tuo
   Business Manager e metti il suo token in `META_ADS_SYSTEM_TOKEN` (solo se gli account pubblicitari dei clienti sono condivisi con te).

Prova: in **Collegamenti** collega una tua pagina di test, scrivi alla pagina da un altro profilo, commenta un post.

### Scheda Google

1. Su Google Cloud crea un progetto e chiedi l'accesso alle **Business Profile APIs** (modulo di richiesta di Google: serve
   un sito e un'attività verificabile; la risposta arriva in qualche giorno).
2. Abilita *My Business Account Management API*, *My Business Business Information API* e *Google My Business API*.
3. Crea un client OAuth "Applicazione web" con indirizzo di ritorno `https://clarillo.com/api/google/callback`; metti id e segreto
   in `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. Schermata di consenso: ambito `business.manage` (richiede la verifica dell'app).

Ogni mattina il giro del mattino legge le recensioni nuove e prepara le risposte da approvare.
