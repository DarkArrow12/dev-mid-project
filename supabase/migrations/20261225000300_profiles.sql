-- What people see about each other: a display name, and never an email.

-- The same rules as src/core/display-name.ts, for anyone who calls the API without our app.
create function private.is_valid_display_name(name text)
returns boolean
language sql
immutable
security invoker
set search_path = ''
as $$
  select name is not null
    and char_length(name) between 1 and 40
    -- No space at either end, in any alphabet's version of a space.
    and name !~ '^[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]|[\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]$'
    -- Nothing invisible, and no marks that reverse text direction.
    and name !~ '[\u0001-\u001F\u007F-\u009F\u00AD\u034F\u115F\u1160\u200B\u200E\u200F\u2028\u2029\u202A-\u202E\u2060\u2066-\u2069\u2800\u3164\uFEFF\uFFA0]'
    -- Joiners and emoji marks can't be a name by themselves.
    and name ~ '[^\u0009-\u000D\u0020\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\u200C\u200D\uFE0E\uFE0F]';
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
    constraint profiles_display_name_valid check (private.is_valid_display_name(display_name)),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Purpose: show and change your own name. Who: the person themselves.
-- Trips will let fellow members read names. Rows are created and deleted only with the account.
grant select (id, display_name), update (display_name) on public.profiles to authenticated;
-- The rule above runs as the person who saves the row.
grant usage on schema private to authenticated;
grant execute on function private.is_valid_display_name(text) to authenticated;

create policy "people read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "people change their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Every account gets a profile in the same step. A missing or invalid name becomes "Skier", because
-- an error here would block the whole sign-up. Our own form checks the name first.
create function private.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted_name text := new.raw_user_meta_data ->> 'display_name';
begin
  insert into public.profiles (id, display_name)
  values (new.id, case when private.is_valid_display_name(wanted_name) then wanted_name else 'Skier' end);
  return new;
end;
$$;

create trigger create_profile_after_sign_up
  after insert on auth.users
  for each row execute function private.create_profile_for_new_user();
