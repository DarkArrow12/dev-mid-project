begin;
select plan(9);

-- Objects made the way a migration makes them must start closed.
create table public.probe (id int);
create sequence public.probe_seq;
create function public.probe_fn() returns int language sql as 'select 1';
create function private.probe_fn() returns int language sql as 'select 1';

select ok(not has_table_privilege('anon', 'public.probe', 'select, insert, update, delete, truncate'),
  'a new table is closed to people who are not signed in');
select ok(not has_table_privilege('authenticated', 'public.probe', 'select, insert, update, delete, truncate'),
  'a new table is closed to signed-in people');
select ok(not has_function_privilege('anon', 'public.probe_fn()', 'execute'),
  'a new function is closed to people who are not signed in');
select ok(not has_function_privilege('authenticated', 'public.probe_fn()', 'execute'),
  'a new function is closed to signed-in people');
select ok(not has_sequence_privilege('anon', 'public.probe_seq', 'usage, select, update')
  and not has_sequence_privilege('authenticated', 'public.probe_seq', 'usage, select, update'),
  'a new sequence is closed to both');
select ok(not has_schema_privilege('authenticated', 'private', 'usage')
  and not has_schema_privilege('anon', 'private', 'usage'),
  'the private schema is closed to both');
select ok(not has_function_privilege('authenticated', 'private.probe_fn()', 'execute'),
  'a new private function is closed until a migration opens it');

-- The pair: a door that was opened on purpose does open.
set local role anon;
select ok(abs(extract(epoch from public.server_time() - clock_timestamp())) < 5,
  'people who are not signed in can read the server clock');
reset role;
set local role authenticated;
select ok(abs(extract(epoch from public.server_time() - clock_timestamp())) < 5,
  'signed-in people can read the server clock');
reset role;

select * from finish();
rollback;
