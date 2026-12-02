-- Ogni cliente collega il proprio numero WhatsApp. Il token di accesso è cifrato
-- dall'app (AES-256-GCM, chiave TOKEN_ENCRYPTION_KEY) e il browser non lo legge mai.
alter table integrations drop column if exists secret_ref;
alter table integrations add column secret text;          -- testo cifrato
alter table integrations add column updated_at timestamptz not null default now();

-- I membri vedono stato e dettagli pubblici dell'integrazione, non il segreto.
revoke select on integrations from authenticated;
grant select (business_id, provider, status, meta, updated_at) on integrations to authenticated;
