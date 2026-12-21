-- Record the version and successful OAuth completion time for the account's consent.
-- The receipt is deleted together with the connection when consent is withdrawn.
alter table public.dna_connections add column if not exists consent_version text;
alter table public.dna_connections add column if not exists consented_at timestamptz;
