-- Purpose: phones correct their own clock with it, so "last seen" and demo mode agree everywhere.
-- Who: anyone, also before login. It reveals only the time.
create function public.server_time()
returns timestamptz
language sql
volatile
security invoker
set search_path = ''
as $$
  select pg_catalog.clock_timestamp();
$$;

grant execute on function public.server_time() to anon, authenticated;
