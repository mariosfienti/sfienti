-- Integrazioni Meta (Facebook, Instagram, inserzioni) e Google Business Profile.
-- Il codice è pronto; si attiva quando le app sono approvate e il titolare collega gli account.

-- ───────────── Contatti dai social ─────────────
-- Su Instagram e Messenger non c'è il telefono: il cliente è identificato dall'id che Meta dà
-- per quella pagina. Più contatti senza id restano possibili (gli unique ignorano i null).
alter table contacts add column ig_user_id text;
alter table contacts add column fb_user_id text;
alter table contacts add constraint contacts_ig_unico unique (business_id, ig_user_id);
alter table contacts add constraint contacts_fb_unico unique (business_id, fb_user_id);

-- Instradamento dei webhook verso l'attività giusta. Una pagina appartiene a una sola attività.
alter table businesses add column meta_page_id text unique;
alter table businesses add column instagram_account_id text unique;
alter table businesses add column google_location text unique;      -- accounts/x/locations/y

-- ───────────── Pubblicazione ─────────────
alter table content_items add column published_at timestamptz;
alter table content_items add column external_ids jsonb not null default '{}';   -- { facebook: "...", instagram: "..." }

-- ───────────── Campagne pubblicitarie ─────────────
create table ad_campaigns (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references businesses(id) on delete cascade,
  platform       text not null default 'meta' check (platform in ('meta','google','tiktok')),
  name           text not null,
  daily_budget   numeric(10,2) not null check (daily_budget > 0),
  days           int not null check (days between 1 and 90),
  status         text not null default 'proposta' check (status in ('proposta','in_creazione','attiva','in_pausa','finita','errore')),
  settings       jsonb not null default '{}',   -- testo, link, zona, età, immagine
  external_ids   jsonb not null default '{}',   -- campaign_id, adset_id, ad_id
  error          text,
  created_at     timestamptz not null default now(),
  started_at     timestamptz
);
create index on ad_campaigns (business_id, created_at desc);
alter table ad_campaigns enable row level security;
-- Le campagne spendono soldi veri: i membri le leggono, crearle e cambiarle passa dal server.
create policy "membri leggono" on ad_campaigns for select using (is_member(business_id));

-- Recensioni Google già viste, per non proporre due volte la stessa risposta.
create table google_reviews_seen (
  business_id  uuid not null references businesses(id) on delete cascade,
  review_id    text not null,
  seen_at      timestamptz not null default now(),
  primary key (business_id, review_id)
);
alter table google_reviews_seen enable row level security;
