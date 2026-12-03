-- Preventivi, pagine pubbliche (landing e articoli) e CRM su misura.

-- ───────────── Preventivi ─────────────
create table quotes (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  contact_id   uuid references contacts(id) on delete set null,
  number       int not null,                            -- progressivo per attività
  title        text not null,
  items        jsonb not null default '[]',             -- [{ descrizione, quantita, prezzo }] prezzi IVA inclusa
  notes        text,
  valid_until  date,
  vat_rate     numeric(4,1) not null default 22,          -- IVA: 22, 10 (ristrutturazioni), 4...
  status       text not null default 'bozza' check (status in ('bozza','inviato','accettato','rifiutato')),
  public_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  accepted_at  timestamptz,
  created_at   timestamptz not null default now(),
  unique (business_id, number)
);
create index on quotes (business_id, created_at desc);
alter table quotes enable row level security;
create policy "membri" on quotes for all using (is_member(business_id)) with check (is_member(business_id));

-- Numero progressivo senza buchi visibili: il prossimo è max+1 per attività.
create or replace function next_quote_number(b uuid) returns int
language sql volatile security definer set search_path = public as $$
  select coalesce(max(number), 0) + 1 from quotes where business_id = b;
$$;
revoke execute on function next_quote_number(uuid) from public, anon, authenticated;
grant execute on function next_quote_number(uuid) to service_role;

-- ───────────── Pagine pubbliche ─────────────
create table pages (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  kind         text not null default 'landing' check (kind in ('landing','article')),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title        text not null,
  body         jsonb not null default '{}',             -- landing: headline, sub, bullets, offer, cta; articolo: markdown
  published    boolean not null default false,
  views        int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on pages (business_id, kind);
alter table pages enable row level security;
create policy "membri" on pages for all using (is_member(business_id)) with check (is_member(business_id));

-- ───────────── CRM su misura ─────────────
-- Campi extra decisi dal titolare: [{ key, label, type: 'testo'|'numero'|'data'|'si_no' }]
alter table businesses add column custom_fields jsonb not null default '[]';
grant update (custom_fields) on businesses to authenticated;
alter table contacts add column custom jsonb not null default '{}';
