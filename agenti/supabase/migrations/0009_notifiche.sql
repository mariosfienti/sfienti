-- Notifiche push sul telefono (Clarillo installato come app dal browser).
-- Ogni dispositivo che le attiva ha un'iscrizione; le scelte su cosa ricevere sono per attività.

create table push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  endpoint     text not null unique,
  p256dh       text not null,
  auth         text not null,
  device       text,                          -- descrizione breve: "iPhone", "Android"...
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);
create index on push_subscriptions (business_id);
alter table push_subscriptions enable row level security;
-- Ognuno vede e toglie solo i propri dispositivi; l'invio passa dal server.
create policy "propri dispositivi" on push_subscriptions for select using (user_id = auth.uid() and is_member(business_id));
create policy "togli dispositivo" on push_subscriptions for delete using (user_id = auth.uid());

-- Cosa notificare: approvazioni, contatti nuovi, appuntamenti presi o annullati dai clienti, preventivi accettati.
alter table businesses add column push_prefs jsonb not null
  default '{"approvazioni": true, "contatti": true, "appuntamenti": true, "preventivi": true}';
grant update (push_prefs) on businesses to authenticated;
