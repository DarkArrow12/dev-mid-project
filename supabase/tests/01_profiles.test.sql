begin;
select no_plan();

-- Two people. The trigger on auth.users makes their profiles.
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-4111-8111-111111111111', 'pgtap-dana@example.com', '{"display_name": "Dana"}'),
  ('22222222-2222-4222-8222-222222222222', 'pgtap-uri@example.com', '{"display_name": "Uri"}'),
  ('33333333-3333-4333-8333-333333333333', 'pgtap-unnamed@example.com', '{}'),
  ('44444444-4444-4444-8444-444444444444', 'pgtap-misnamed@example.com', '{"display_name": " x "}');

select results_eq(
  $$select display_name from public.profiles
    where id::text ~ '^(1|2|3|4){8}-' order by id$$,
  array['Dana', 'Uri', 'Skier', 'Skier'],
  'every new account gets a profile; a missing or invalid name becomes "Skier"');

---------- The owner ----------
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-4111-8111-111111111111", "role": "authenticated"}';

select results_eq(
  'select id, display_name from public.profiles',
  $$values ('11111111-1111-4111-8111-111111111111'::uuid, 'Dana')$$,
  'a person reads their own profile, and only that one');
select results_eq(
  $$update public.profiles set display_name = 'Dana Levi' returning display_name$$,
  array['Dana Levi'],
  'a person changes their own name, and no other row changes with it');
select throws_ok(
  'select created_at from public.profiles', '42501', null,
  'the sign-up time is not readable');
select throws_ok(
  $$update public.profiles set id = '55555555-5555-4555-8555-555555555555'$$, '42501', null,
  'a person cannot change their id');
select throws_ok(
  $$insert into public.profiles (id, display_name)
    values ('11111111-1111-4111-8111-111111111111', 'Twice')$$, '42501', null,
  'a person cannot add a profile');
select throws_ok(
  'delete from public.profiles', '42501', null,
  'a person cannot delete their profile');

---------- Name rules: the same examples as src/core/display-name.test.ts ----------
select results_eq(
  format('update public.profiles set display_name = %L returning display_name', name),
  array[name],
  'accepts and saves ' || label)
from (values
  ('a plain name', 'Dana'),
  ('two words', 'Dana Levi'),
  ('Hebrew', 'אברהם'),
  ('accents and an apostrophe', U&'Zo\00EB O''Neil'),
  ('one emoji', '🎿'),
  ('40 emoji', repeat('🎿', 40)),
  ('40 letters', repeat('a', 40)),
  ('the joiner inside family emoji', U&'\+01F468\200D\+01F469')
) as examples(label, name);

select throws_ok(
  format('update public.profiles set display_name = %L', name), '23514', null,
  'refuses ' || label)
from (values
  ('41 emoji', repeat('🎿', 41)),
  ('41 letters', repeat('a', 41)),
  ('nothing', ''),
  ('only spaces', '   '),
  ('a space at the start', ' Dana'),
  ('a space at the end', 'Dana '),
  ('a tab', E'Da\tna'),
  ('a new line', E'Da\nna'),
  ('the delete character', U&'Da\007Fna'),
  ('a high control character', U&'Da\0085na'),
  ('text direction override', U&'Dana\202Eanad'),
  ('text direction isolate', U&'\2066Dana'),
  ('right-to-left mark', U&'Dana\200F'),
  ('only a zero-width space', U&'\200B'),
  ('a zero-width space inside', U&'Da\200Bna'),
  ('a word joiner', U&'Da\2060na'),
  ('a byte order mark', U&'\FEFFDana')
) as examples(label, name);

select throws_ok(
  'update public.profiles set display_name = null', '23502', null,
  'refuses no name at all');
-- A zero byte can't even reach the rule: Postgres text cannot hold one.
select throws_ok(
  $$update public.profiles set display_name = E'Da\u0000na'$$, null, null,
  'refuses a zero byte');

update public.profiles set display_name = 'Dana Levi';

---------- Another signed-in person ----------
set local request.jwt.claims = '{"sub": "22222222-2222-4222-8222-222222222222", "role": "authenticated"}';

select is_empty(
  $$select display_name from public.profiles
    where id = '11111111-1111-4111-8111-111111111111'$$,
  'another person cannot read the profile');
select is_empty(
  $$update public.profiles set display_name = 'Hacked'
    where id = '11111111-1111-4111-8111-111111111111' returning display_name$$,
  'another person changes nothing in it');
select results_eq(
  $$update public.profiles set display_name = 'Uri B' returning display_name$$,
  array['Uri B'],
  'but changes their own, and only their own, even without saying which');
select results_eq(
  'select display_name from public.profiles', array['Uri B'],
  'and reads their own');
select throws_ok(
  $$delete from public.profiles where id = '11111111-1111-4111-8111-111111111111'$$,
  '42501', null, 'another person cannot delete it');
select throws_ok(
  $$insert into public.profiles (id, display_name)
    values ('11111111-1111-4111-8111-111111111111', 'Fake')$$, '42501', null,
  'another person cannot add one in that name');

---------- Signed in, but with no person in the token ----------
set local request.jwt.claims = '{"role": "authenticated"}';
select is_empty('select display_name from public.profiles', 'a token without a person reads nothing');

---------- Not signed in ----------
reset role;
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok('select display_name from public.profiles', '42501', null,
  'someone not signed in cannot read profiles');
select throws_ok($$update public.profiles set display_name = 'Hacked'$$, '42501', null,
  'someone not signed in cannot change one');
select throws_ok(
  $$insert into public.profiles (id, display_name)
    values ('11111111-1111-4111-8111-111111111111', 'Fake')$$, '42501', null,
  'someone not signed in cannot add one');
select throws_ok('delete from public.profiles', '42501', null,
  'someone not signed in cannot delete one');

---------- What really happened, and the end of an account ----------
reset role;

select is(
  (select display_name from public.profiles where id = '11111111-1111-4111-8111-111111111111'),
  'Dana Levi',
  'the owner''s name survived everyone else');

delete from auth.users where id = '11111111-1111-4111-8111-111111111111';

select is_empty(
  $$select id from public.profiles where id = '11111111-1111-4111-8111-111111111111'$$,
  'deleting the account deletes the profile');
select isnt_empty(
  $$select id from public.profiles where id = '22222222-2222-4222-8222-222222222222'$$,
  'and nobody else''s');

-- Names that only look blank, or have an unusual space at an end (src/core/display-name.test.ts).
select ok(not private.is_valid_display_name(name), 'refuses the blank-looking name ' || label)
from (values
  (U&'\00A0', 'no-break space'), (U&'\3000\2003', 'wide spaces'), (U&'\200D', 'joiner alone'),
  (U&'\2800', 'braille blank'), (U&'\034F', 'invisible joiner mark'),
  (U&'Da\2028na', 'line separator inside'), (U&'\3164', 'Hangul filler'), (U&'\00AD', 'soft hyphen'),
  (U&'Dana\00A0', 'no-break space at the end'), (U&'\2028Dana', 'line separator at the start')
) as blank (name, label);
select ok(private.is_valid_display_name(name), 'still accepts ' || label)
from (values
  ('Dana Levi', 'a space inside'), ('אברהם', 'Hebrew'), (U&'\+01F468\200D\+01F469\200D\+01F467', 'a joined emoji')
) as fine (name, label);

select * from finish();
rollback;
