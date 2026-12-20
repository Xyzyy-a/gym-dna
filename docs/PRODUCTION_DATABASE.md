# Production database setup

The Supabase deployment uses db/schema.sql and db/production-hardening.sql (already applied to the initial GYM DNA project). The second file is a one-time migration for a fresh Supabase database, not for the local test database.

The role gym_dna_backend is intentionally NOLOGIN until the operator configures a unique password privately in Supabase. It has only the required table CRUD grants and role-specific RLS policies. No web role (anon, authenticated, service_role) has grants on these tables. Do not expose this database role via Supabase Auth or the REST/GraphQL Data API.

For deployment enable login for that role with a securely generated password in the Supabase dashboard, then use the transaction pooler connection string with gym_dna_backend.<project-ref> instead of postgres.<project-ref> and the role password. Store it only as DATABASE_URL on Vercel, with verified TLS; do not commit it. The provider dashboard shows the actual pooler host. Verify login, CRUD and account isolation through the actual deployment before enabling Hevy OAuth. Do not store secrets in GitHub or share them in chat.

The data tables store encrypted OAuth credentials and user-authored drafts, not workout history. Local demo remains synthetic.