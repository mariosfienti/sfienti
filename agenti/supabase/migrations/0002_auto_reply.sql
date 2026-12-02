-- Risposta automatica su WhatsApp: se attiva l'agente risponde subito,
-- altrimenti ogni risposta finisce tra le azioni da approvare.
alter table businesses add column auto_reply boolean not null default false;
grant update (auto_reply) on businesses to authenticated;
