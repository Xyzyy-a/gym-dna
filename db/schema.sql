-- Run once in Supabase SQL editor. All access is server-side via DATABASE_URL.
create table if not exists public.dna_connections (
  hevy_user_id text primary key,
  username text not null,
  token_ciphertext text not null,
  token_version text not null,
  experiments_ciphertext text,
  touched_at timestamptz not null default now()
);
create table if not exists public.dna_sessions (
  session_hash text primary key,
  hevy_user_id text not null references public.dna_connections(hevy_user_id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists dna_sessions_user on public.dna_sessions(hevy_user_id);
alter table public.dna_connections enable row level security;
alter table public.dna_sessions enable row level security;
revoke all on public.dna_connections, public.dna_sessions from anon, authenticated;
-- No browser RLS policy, no public API key. Use a restricted server DB role in production.
-- Optional approved AI ranking: account-scoped cooldown, removed with connection.
alter table public.dna_connections add column if not exists last_ai_request_at timestamptz;

-- User-authored Plan Lab drafts, encrypted with account-bound associated data.
alter table public.dna_connections add column if not exists plans_ciphertext text;

-- Record the version and successful OAuth completion time for the account's consent.
-- The receipt is deleted together with the connection when consent is withdrawn.
alter table public.dna_connections add column if not exists consent_version text;
alter table public.dna_connections add column if not exists consented_at timestamptz;
