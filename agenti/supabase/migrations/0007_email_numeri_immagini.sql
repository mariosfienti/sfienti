-- Email marketing (con consenso e disiscrizione), report settimanale e immagini generate.

-- ───────────── Consenso marketing sui contatti ─────────────
-- Le newsletter partono solo verso chi ha dato il consenso e non si è disiscritto.
alter table contacts add column marketing_consent boolean not null default false;
alter table contacts add column marketing_consent_at timestamptz;
alter table contacts add column unsubscribed_at timestamptz;
-- Link personale di disiscrizione presente in ogni email: chi ha il token si può solo disiscrivere.
alter table contacts add column unsubscribe_token text unique default encode(gen_random_bytes(16), 'hex');

-- ───────────── Campagne email ─────────────
create table email_campaigns (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  subject      text not null,
  body         text not null,                          -- markdown semplice
  stages       text[] not null default '{}',           -- vuoto = tutte le fasi
  status       text not null default 'bozza' check (status in ('bozza','in_invio','inviata')),
  recipients   int not null default 0,
  sent         int not null default 0,
  failed       int not null default 0,
  created_by   text not null default 'titolare',
  sent_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index on email_campaigns (business_id, created_at desc);
alter table email_campaigns enable row level security;
-- I membri leggono e preparano le bozze; l'invio (e il cambio di stato) lo fa solo il server.
create policy "membri leggono" on email_campaigns for select using (is_member(business_id));
create policy "membri creano" on email_campaigns for insert with check (is_member(business_id) and status = 'bozza');
create policy "membri modificano bozze" on email_campaigns for update using (is_member(business_id) and status = 'bozza')
  with check (is_member(business_id) and status = 'bozza');
create policy "membri eliminano bozze" on email_campaigns for delete using (is_member(business_id) and status = 'bozza');
revoke update on email_campaigns from authenticated;
grant update (subject, body, stages) on email_campaigns to authenticated;

-- Blocco dell'invio: passa da bozza a in_invio una volta sola, anche con due clic contemporanei.
create or replace function claim_campaign(c uuid) returns boolean
language sql volatile security definer set search_path = public as $$
  with x as (update email_campaigns set status = 'in_invio' where id = c and status = 'bozza' returning 1)
  select exists (select 1 from x);
$$;
revoke execute on function claim_campaign(uuid) from public, anon, authenticated;
grant execute on function claim_campaign(uuid) to service_role;

-- ───────────── Report settimanale ─────────────
alter table businesses add column weekly_report boolean not null default true;
grant update (weekly_report) on businesses to authenticated;

-- ───────────── Immagini generate ─────────────
create table media (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  kind         text not null default 'image' check (kind in ('image','video')),
  prompt       text,
  url          text not null,
  path         text,                                   -- percorso nello storage, per cancellarla
  format       text,                                   -- quadrato, verticale, orizzontale
  created_at   timestamptz not null default now()
);
create index on media (business_id, created_at desc);
alter table media enable row level security;
create policy "membri leggono" on media for select using (is_member(business_id));
create policy "membri eliminano" on media for delete using (is_member(business_id));

-- Contenuti: immagine collegata alla bozza.
alter table content_items add column media_id uuid references media(id) on delete set null;

-- Bucket pubblico per le immagini (solo su Supabase: lo schema storage esiste lì).
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
  end if;
end $$;
