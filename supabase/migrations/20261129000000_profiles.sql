-- P2: regions + profiles (spec §6.1, §7.2)
--
-- down:
--   drop function if exists public.is_username_available(text);
--   drop table if exists public.profiles;
--   drop function if exists public.set_updated_at();
--   drop table if exists public.regions;

create table public.regions (
  code text primary key,
  name text not null,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  bounds jsonb
);

insert into public.regions (code, name, country_code) values ('NZ-AUK', 'Auckland', 'NZ');

alter table public.regions enable row level security;
create policy "regions are public" on public.regions for select to anon, authenticated using (true);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Lowercase-only, so uniqueness is effectively case-insensitive.
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  avatar_url text,
  bio text check (bio is null or char_length(bio) <= 280),
  region_code text not null default 'NZ-AUK' references public.regions (code),
  home_area text check (home_area is null or char_length(home_area) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

-- All columns here are public profile fields (spec §4.3). Private fields must go in a separate table.
create policy "profiles are readable by everyone" on public.profiles
  for select to anon, authenticated using (true);

create policy "users create their own profile" on public.profiles
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "users update their own profile" on public.profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- No delete policy: profiles are removed only via account deletion (auth.users cascade).

-- Users may not change their own user_id or created_at.
revoke update on public.profiles from anon, authenticated;
grant update (username, display_name, avatar_url, bio, region_code, home_area) on public.profiles to authenticated;

create function public.is_username_available(name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where username = lower(btrim(name)));
$$;

revoke execute on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;
