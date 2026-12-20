-- Server-only backend role; configure LOGIN and password privately during deployment.
revoke all on public.dna_connections, public.dna_sessions from public, service_role;
create role gym_dna_backend nologin noinherit;
grant usage on schema public to gym_dna_backend;
grant select, insert, update, delete on public.dna_connections, public.dna_sessions to gym_dna_backend;
create policy dna_connections_backend on public.dna_connections for all to gym_dna_backend using (true) with check (true);
create policy dna_sessions_backend on public.dna_sessions for all to gym_dna_backend using (true) with check (true);
