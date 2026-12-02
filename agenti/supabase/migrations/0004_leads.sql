-- Candidature dal sito pubblico (fase pilota). Le scrive e legge solo il server:
-- RLS attiva e nessuna policy, quindi i client non vi accedono.
create table leads (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  business_name text not null,
  sector        text,
  email         text not null,
  phone         text,
  message       text,
  consent_at    timestamptz not null,
  created_at    timestamptz not null default now()
);
alter table leads enable row level security;
