-- P3: spots, species, gear (spec §6.1-6.2, §7.2, §4.3)
--
-- Reads by anyone other than the creator go through security-definer RPCs that filter
-- visibility and blur approximate locations; the table itself only exposes a user's own rows.
--
-- down:
--   drop function if exists public.my_spot_count(), public.update_spot(uuid, jsonb), public.create_spot(jsonb),
--     public.get_spot(uuid), public.spots_in_view(float8, float8, float8, float8, text, text, int),
--     public.spot_location(public.spots), public.is_spot_owner(public.spots), public.set_spot_children(uuid, jsonb);
--   drop table if exists public.spot_gear_recommendations, public.spot_species, public.spots, public.fish_species;
--   (postgis extension left installed)

create extension if not exists postgis with schema extensions;

create table public.fish_species (
  id uuid primary key default gen_random_uuid(),
  common_name text not null unique check (char_length(common_name) between 1 and 60),
  scientific_name text,
  region_code text references public.regions (code),
  active boolean not null default true
);

insert into public.fish_species (common_name, scientific_name) values
  ('Snapper', 'Chrysophrys auratus'),
  ('Kahawai', 'Arripis trutta'),
  ('Trevally', 'Pseudocaranx georgianus'),
  ('Kingfish', 'Seriola lalandi'),
  ('Gurnard', 'Chelidonichthys kumu'),
  ('John Dory', 'Zeus faber'),
  ('Tarakihi', 'Nemadactylus macropterus'),
  ('Parore', 'Girella tricuspidata');

create table public.spots (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users (id) on delete set null,
  region_code text not null default 'NZ-AUK' references public.regions (code),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  area text not null check (char_length(btrim(area)) between 1 and 60),
  description text not null default '' check (char_length(description) <= 2000),
  location extensions.geography(Point, 4326) not null,
  location_visibility text not null default 'exact' check (location_visibility in ('exact', 'approximate')),
  access_notes text check (access_notes is null or char_length(access_notes) <= 1000),
  safety_notes text check (safety_notes is null or char_length(safety_notes) <= 1000),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  status text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  -- The only position non-owners can see, filter or sort by: snapped to a 0.01° (~1 km) grid when approximate.
  display_point extensions.geometry(Point, 4326) generated always as (
    case when location_visibility = 'approximate' then extensions.st_setsrid(extensions.st_makepoint(
      round(extensions.st_x(location::extensions.geometry)::numeric, 2)::float8,
      round(extensions.st_y(location::extensions.geometry)::numeric, 2)::float8), 4326)
    else location::extensions.geometry end
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index spots_location_idx on public.spots using gist (location);
create index spots_location_geom_idx on public.spots using gist ((location::extensions.geometry));
create index spots_display_point_idx on public.spots using gist (display_point);
create index spots_region_visibility_status_idx on public.spots (region_code, visibility, status);
create index spots_created_by_idx on public.spots (created_by);

create trigger spots_set_updated_at before update on public.spots
  for each row execute function public.set_updated_at();

create table public.spot_species (
  spot_id uuid not null references public.spots (id) on delete cascade,
  species_id uuid not null references public.fish_species (id),
  season_note text,
  source_note text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  primary key (spot_id, species_id)
);

create table public.spot_gear_recommendations (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.spots (id) on delete cascade,
  category text not null default 'general',
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  status text not null default 'active' check (status in ('active', 'hidden'))
);
create index spot_gear_spot_idx on public.spot_gear_recommendations (spot_id);

-- RLS: direct table access is limited to the caller's own spots.
alter table public.fish_species enable row level security;
alter table public.spots enable row level security;
alter table public.spot_species enable row level security;
alter table public.spot_gear_recommendations enable row level security;

create policy "species are public" on public.fish_species for select to anon, authenticated using (true);

create policy "own spots: read" on public.spots for select to authenticated using (created_by = (select auth.uid()));
create policy "own spots: create" on public.spots for insert to authenticated with check (created_by = (select auth.uid()));
create policy "own spots: update" on public.spots for update to authenticated
  using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));

create policy "own spot species" on public.spot_species for all to authenticated
  using (exists (select 1 from public.spots s where s.id = spot_id and s.created_by = (select auth.uid())))
  with check (exists (select 1 from public.spots s where s.id = spot_id and s.created_by = (select auth.uid())));

create policy "own spot gear" on public.spot_gear_recommendations for all to authenticated
  using (exists (select 1 from public.spots s where s.id = spot_id and s.created_by = (select auth.uid())))
  with check (exists (select 1 from public.spots s where s.id = spot_id and s.created_by = (select auth.uid())));

revoke all on public.fish_species, public.spots, public.spot_species, public.spot_gear_recommendations from anon, authenticated;
grant select on public.fish_species to anon, authenticated;
grant select on public.spots to authenticated;
-- `status` is deliberately absent: hiding is a moderator action (spec §7.1) that owners must not undo.
grant insert (created_by, region_code, name, area, description, location, location_visibility, access_notes, safety_notes, visibility)
  on public.spots to authenticated;
grant update (name, area, description, location, location_visibility, access_notes, safety_notes, visibility)
  on public.spots to authenticated;
grant select, insert, delete on public.spot_species, public.spot_gear_recommendations to authenticated;

-- True only when the caller is signed in AND created the spot (NULL owner or anonymous caller → false).
create function public.is_spot_owner(s public.spots) returns boolean
language sql stable set search_path = '' as $$
  select coalesce(s.created_by = (select auth.uid()), false);
$$;

-- Location as seen by the current caller: exact for the owner or exact spots, else the snapped display_point.
create function public.spot_location(s public.spots, out lng float8, out lat float8, out is_approximate boolean)
language sql stable set search_path = '' as $$
  select
    extensions.st_x(case when x.approx then s.display_point else s.location::extensions.geometry end),
    extensions.st_y(case when x.approx then s.display_point else s.location::extensions.geometry end),
    x.approx
  from (select s.location_visibility = 'approximate' and not public.is_spot_owner(s) as approx) x;
$$;

create function public.spots_in_view(
  west float8, south float8, east float8, north float8,
  species text default null, q text default null, max_rows int default 200
) returns table (
  id uuid, name text, area text, species text[], lng float8, lat float8,
  location_is_approximate boolean, visibility text, is_mine boolean
)
language sql stable security definer set search_path = '' as $$
  with box as (
    select greatest(-180, least(180, west)) bw, greatest(-90, least(90, south)) bs,
           greatest(-180, least(180, east)) be, greatest(-90, least(90, north)) bn
  )
  select s.id, s.name, s.area,
    coalesce((select array_agg(f.common_name order by f.common_name) from public.spot_species ss
              join public.fish_species f on f.id = ss.species_id where ss.spot_id = s.id), '{}'),
    loc.lng, loc.lat, loc.is_approximate, s.visibility, public.is_spot_owner(s)
  from public.spots s, box, lateral public.spot_location(s) loc
  -- Planar bbox test (what a map viewport shows). Non-owners are matched on display_point only, so the
  -- exact position of an approximate spot can't be recovered by probing with small boxes.
  where (
      (public.is_spot_owner(s) and s.location::extensions.geometry operator(extensions.&&) extensions.st_makeenvelope(box.bw, box.bs, box.be, box.bn, 4326))
      or (not public.is_spot_owner(s) and s.display_point operator(extensions.&&) extensions.st_makeenvelope(box.bw, box.bs, box.be, box.bn, 4326))
    )
    and (public.is_spot_owner(s) or (s.visibility = 'public' and s.status = 'published'))
    and (spots_in_view.species is null or exists (
      select 1 from public.spot_species ss join public.fish_species f on f.id = ss.species_id
      where ss.spot_id = s.id and f.common_name = spots_in_view.species))
    and (q is null or btrim(q) = '' or (s.name || ' ' || s.area) ilike '%' || btrim(q) || '%')
  -- Sort by the position the caller is allowed to see (sorting by the exact point would leak it too).
  order by extensions.st_distance(
    extensions.st_setsrid(extensions.st_makepoint(loc.lng, loc.lat), 4326)::extensions.geography,
    extensions.st_setsrid(extensions.st_makepoint((box.bw + box.be) / 2, (box.bs + box.bn) / 2), 4326)::extensions.geography)
  limit least(greatest(coalesce(max_rows, 200), 0), 200);
$$;

create function public.get_spot(spot_id uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.spots;
  loc record;
begin
  select * into s from public.spots where id = spot_id;
  -- `is not distinct from` keeps this false (not null) for anonymous callers, so the raise always fires.
  if not found or not (public.is_spot_owner(s) or (s.visibility = 'public' and s.status = 'published')) then
    raise exception 'Spot not found' using errcode = 'P0002';
  end if;
  select * into loc from public.spot_location(s);
  return json_build_object(
    'id', s.id, 'name', s.name, 'area', s.area, 'description', s.description,
    'access_notes', s.access_notes, 'safety_notes', s.safety_notes,
    'visibility', s.visibility, 'location_visibility', s.location_visibility, 'status', s.status,
    'lng', loc.lng, 'lat', loc.lat, 'location_is_approximate', loc.is_approximate,
    'species', coalesce((select json_agg(f.common_name order by f.common_name) from public.spot_species ss
                         join public.fish_species f on f.id = ss.species_id where ss.spot_id = s.id), '[]'::json),
    'gear', coalesce((select json_agg(g.name order by g.name) from public.spot_gear_recommendations g
                      where g.spot_id = s.id and g.status = 'active'), '[]'::json),
    'is_mine', public.is_spot_owner(s),
    'created_at', s.created_at, 'updated_at', s.updated_at
  );
end;
$$;

-- Replaces species/gear for a spot from payload keys `species` (common names) and `gear` (names), when present.
create function public.set_spot_children(target uuid, payload jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  unknown text;
begin
  if payload ? 'species' then
    select x into unknown from jsonb_array_elements_text(payload->'species') x
      where not exists (select 1 from public.fish_species f where f.common_name = x and f.active) limit 1;
    if unknown is not null then
      raise exception 'Unknown species: %', unknown using errcode = '22023';
    end if;
    delete from public.spot_species where spot_id = target;
    insert into public.spot_species (spot_id, species_id)
      select target, f.id from public.fish_species f
      where f.common_name in (select jsonb_array_elements_text(payload->'species'));
  end if;
  if payload ? 'gear' then
    delete from public.spot_gear_recommendations where spot_id = target;
    insert into public.spot_gear_recommendations (spot_id, name)
      select distinct target, btrim(x) from jsonb_array_elements_text(payload->'gear') x where btrim(x) <> '' limit 10;
  end if;
end;
$$;

create function public.create_spot(payload jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  lng float8 := (payload->>'lng')::float8;
  lat float8 := (payload->>'lat')::float8;
  new_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to add a spot' using errcode = '42501';
  end if;
  if lng is null or lat is null or lng not between -180 and 180 or lat not between -90 and 90 then
    raise exception 'Invalid coordinates' using errcode = '22023';
  end if;
  insert into public.spots (created_by, name, area, description, location, location_visibility, access_notes, safety_notes, visibility)
  values (
    (select auth.uid()), btrim(payload->>'name'), btrim(payload->>'area'), coalesce(payload->>'description', ''),
    extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography,
    coalesce(payload->>'location_visibility', 'exact'),
    nullif(btrim(payload->>'access_notes'), ''), nullif(btrim(payload->>'safety_notes'), ''),
    coalesce(payload->>'visibility', 'private')
  ) returning id into new_id;
  perform public.set_spot_children(new_id, payload);
  return new_id;
end;
$$;

create function public.update_spot(spot_id uuid, payload jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  lng float8 := (payload->>'lng')::float8;
  lat float8 := (payload->>'lat')::float8;
begin
  if (payload ? 'lng' or payload ? 'lat') and (lng is null or lat is null or lng not between -180 and 180 or lat not between -90 and 90) then
    raise exception 'Invalid coordinates' using errcode = '22023';
  end if;
  -- RLS limits this to the caller's own rows; zero rows means not found or not yours.
  update public.spots s set
    name = coalesce(btrim(payload->>'name'), s.name),
    area = coalesce(btrim(payload->>'area'), s.area),
    description = coalesce(payload->>'description', s.description),
    location = case when payload ? 'lng' then extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography else s.location end,
    location_visibility = coalesce(payload->>'location_visibility', s.location_visibility),
    access_notes = case when payload ? 'access_notes' then nullif(btrim(payload->>'access_notes'), '') else s.access_notes end,
    safety_notes = case when payload ? 'safety_notes' then nullif(btrim(payload->>'safety_notes'), '') else s.safety_notes end,
    visibility = coalesce(payload->>'visibility', s.visibility)
  where s.id = update_spot.spot_id;
  if not found then
    raise exception 'Spot not found' using errcode = 'P0002';
  end if;
  perform public.set_spot_children(update_spot.spot_id, payload);
end;
$$;

create function public.my_spot_count() returns int
language sql stable security invoker set search_path = '' as $$
  select count(*)::int from public.spots where created_by = (select auth.uid());
$$;

revoke execute on function public.spot_location(public.spots), public.is_spot_owner(public.spots), public.spots_in_view(float8, float8, float8, float8, text, text, int),
  public.get_spot(uuid), public.set_spot_children(uuid, jsonb), public.create_spot(jsonb),
  public.update_spot(uuid, jsonb), public.my_spot_count() from public, anon, authenticated;
grant execute on function public.spots_in_view(float8, float8, float8, float8, text, text, int), public.get_spot(uuid) to anon, authenticated;
grant execute on function public.create_spot(jsonb), public.update_spot(uuid, jsonb), public.my_spot_count(),
  public.set_spot_children(uuid, jsonb), public.spot_location(public.spots) to authenticated;
