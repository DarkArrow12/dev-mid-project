-- Everything in the "public" schema becomes an HTTP endpoint that anyone can call without our app.
-- Start with every door closed. Each later migration opens only what one screen needs.

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;

-- Postgres lets everyone run new functions unless this is revoked for all schemas.
alter default privileges for role postgres
  revoke execute on functions from public;

-- Privileged code lives here. This schema is not an endpoint.
create schema private;
revoke all on schema private from public;
