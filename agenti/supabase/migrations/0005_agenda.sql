-- Agenda: appuntamenti fissati dagli agenti o dal titolare, più il link segreto
-- per vederli in Google Calendar / Calendario di iPhone (feed iCal in sola lettura).

create table appointments (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  contact_id  uuid references contacts(id) on delete set null,
  title       text not null,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  location    text,
  notes       text,
  status      text not null default 'confermato' check (status in ('confermato','annullato')),
  created_by  text not null default 'titolare',       -- 'titolare' o l'id dell'agente
  reminder_sent_at timestamptz,                       -- promemoria al cliente il giorno prima
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index on appointments (business_id, starts_at);

-- Due appuntamenti confermati non possono sovrapporsi, nemmeno se creati nello stesso istante.
create extension if not exists btree_gist;
alter table appointments add constraint appuntamenti_non_sovrapposti
  exclude using gist (business_id with =, tstzrange(starts_at, ends_at) with &&) where (status = 'confermato');

alter table appointments enable row level security;
create policy "membri" on appointments for all using (is_member(business_id)) with check (is_member(business_id));

-- Link del calendario: chi ha il token vede gli appuntamenti, quindi va trattato come una password.
alter table businesses add column calendar_token text unique default encode(gen_random_bytes(18), 'hex');
-- Dove mandare il riepilogo del mattino. Vuoto = email di chi ha creato l'attività.
alter table businesses add column notify_email text;
-- Riepilogo del mattino via email: acceso di default.
alter table businesses add column daily_digest boolean not null default true;
grant update (notify_email, daily_digest) on businesses to authenticated;

-- Richieste di recensione: una sola per contatto.
alter table contacts add column review_requested_at timestamptz;
