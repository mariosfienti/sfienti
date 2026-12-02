-- Schema iniziale: un'attività (business) per utente, con multi-utente pronto per dopo.
-- Ogni tabella è protetta da RLS: un utente vede solo i dati delle attività di cui è membro.

create extension if not exists "pgcrypto";

-- ───────────────────────── Attività e membri ─────────────────────────
create table businesses (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  sector        text,                       -- es. serramenti, fotovoltaico, b&b
  area          text,                       -- zona servita
  tone          text,                       -- tono di voce
  profile       jsonb not null default '{}',-- risposte dell'onboarding (prodotti, clienti, prezzi...)
  plan          text not null default 'none' check (plan in ('none','monthly','yearly')),
  stripe_customer_id text unique,
  credits       numeric(12,2) not null default 0,
  whatsapp_phone_number_id text unique,     -- per instradare i webhook al business giusto
  created_at    timestamptz not null default now()
);

create table business_members (
  business_id uuid not null references businesses(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null default 'owner' check (role in ('owner','member')),
  primary key (business_id, user_id)
);

create or replace function is_member(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from business_members where business_id = b and user_id = auth.uid());
$$;

-- ───────────────────────── CRM ─────────────────────────
create table contacts (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name        text,
  phone       text,
  email       text,
  source      text,                          -- whatsapp, instagram, form, ads...
  stage       text not null default 'nuovo'  -- nuovo, contattato, preventivo, vinto, perso
              check (stage in ('nuovo','contattato','preventivo','vinto','perso')),
  notes       text,
  next_follow_up_at timestamptz,
  created_at  timestamptz not null default now(),
  unique (business_id, phone)
);
create index on contacts (business_id, stage);

-- ───────────────────────── Conversazioni ─────────────────────────
-- channel 'manager' = chat tra il titolare e l'agente manager;
-- gli altri canali sono conversazioni con i clienti finali.
create table conversations (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  contact_id  uuid references contacts(id) on delete set null,
  channel     text not null check (channel in ('manager','whatsapp','instagram','messenger','email')),
  external_id text,                          -- es. numero WhatsApp del cliente
  created_at  timestamptz not null default now(),
  unique (business_id, channel, external_id)
);

-- content contiene i blocchi dell'API Claude così come sono, per poterli rispedire intatti.
create table messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role            text not null check (role in ('user','assistant','customer','business')),
  content         jsonb not null,
  created_at      timestamptz not null default now()
);
create index on messages (conversation_id, created_at);

-- ───────────────────────── Azioni da approvare ─────────────────────────
-- Tutto ciò che spende soldi o parla col mondo esterno passa da qui ("sì, fallo").
create table pending_actions (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  agent       text not null,                 -- id dell'agente che propone (vedi lib/agent/catalog.ts)
  type        text not null,                 -- send_whatsapp, publish_post, launch_campaign...
  title       text not null,                 -- frase breve mostrata al titolare
  payload     jsonb not null,
  status      text not null default 'pending'
              check (status in ('pending','approved','rejected','done','failed')),
  result      jsonb,
  created_at  timestamptz not null default now(),
  decided_at  timestamptz
);
create index on pending_actions (business_id, status);

-- ───────────────────────── Crediti ─────────────────────────
create table credit_ledger (
  id          bigint generated always as identity primary key,
  business_id uuid not null references businesses(id) on delete cascade,
  delta       numeric(12,2) not null,        -- positivo = ricarica, negativo = consumo
  reason      text not null,                 -- es. 'customer_turn', 'manager_turn', 'image', 'plan_grant'
  ref         text,
  created_at  timestamptz not null default now()
);

-- Scala i crediti in modo atomico; fallisce se il saldo non basta.
create or replace function spend_credits(b uuid, amount numeric, why text, r text default null)
returns numeric language plpgsql security definer set search_path = public as $$
declare remaining numeric;
begin
  update businesses set credits = credits - amount
   where id = b and credits >= amount
   returning credits into remaining;
  if remaining is null then raise exception 'insufficient_credits'; end if;
  insert into credit_ledger (business_id, delta, reason, ref) values (b, -amount, why, r);
  return remaining;
end $$;

create or replace function grant_credits(b uuid, amount numeric, why text, r text default null)
returns numeric language plpgsql security definer set search_path = public as $$
declare total numeric;
begin
  update businesses set credits = credits + amount where id = b returning credits into total;
  insert into credit_ledger (business_id, delta, reason, ref) values (b, amount, why, r);
  return total;
end $$;

-- Le funzioni sui crediti sono solo per il server (service role).
revoke execute on function spend_credits(uuid, numeric, text, text) from public, anon, authenticated;
revoke execute on function grant_credits(uuid, numeric, text, text) from public, anon, authenticated;

-- ───────────────────────── Contenuti ─────────────────────────
create table content_items (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  kind        text not null check (kind in ('post','ad','article','landing','email')),
  channel     text,                          -- instagram, facebook, google, blog...
  body        jsonb not null,
  status      text not null default 'draft' check (status in ('draft','scheduled','published')),
  scheduled_at timestamptz,
  created_at  timestamptz not null default now()
);

-- ───────────────────────── Integrazioni ─────────────────────────
-- I token vanno cifrati (es. Supabase Vault); qui c'è solo il riferimento.
create table integrations (
  business_id uuid not null references businesses(id) on delete cascade,
  provider    text not null,                 -- meta, google_ads, wordpress, gmail...
  status      text not null default 'connected',
  secret_ref  text,
  meta        jsonb not null default '{}',
  primary key (business_id, provider)
);

-- ───────────────────────── RLS ─────────────────────────
alter table businesses       enable row level security;
alter table business_members enable row level security;
alter table contacts         enable row level security;
alter table conversations    enable row level security;
alter table messages         enable row level security;
alter table pending_actions  enable row level security;
alter table credit_ledger    enable row level security;
alter table content_items    enable row level security;
alter table integrations     enable row level security;

create policy "membri leggono" on businesses for select using (is_member(id));
create policy "membri aggiornano" on businesses for update using (is_member(id))
  with check (is_member(id));
create policy "vedo le mie appartenenze" on business_members for select using (user_id = auth.uid());

create policy "membri" on contacts        for all using (is_member(business_id)) with check (is_member(business_id));
create policy "membri" on conversations   for all using (is_member(business_id)) with check (is_member(business_id));
create policy "membri" on content_items   for all using (is_member(business_id)) with check (is_member(business_id));
create policy "membri leggono" on pending_actions for select using (is_member(business_id));
create policy "membri leggono" on credit_ledger   for select using (is_member(business_id));
create policy "membri leggono" on integrations    for select using (is_member(business_id));
create policy "membri" on messages for all
  using (exists (select 1 from conversations c where c.id = conversation_id and is_member(c.business_id)))
  with check (exists (select 1 from conversations c where c.id = conversation_id and is_member(c.business_id)));

-- Il titolare non può modificare piano e crediti dal client: solo il server (service role).
-- (un revoke per colonna non basta se resta il grant sull'intera tabella)
revoke update on businesses from authenticated;
grant update (name, sector, area, tone, profile) on businesses to authenticated;
-- La creazione dell'attività avviene lato server nell'onboarding (service role).
