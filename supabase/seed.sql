-- LOCAL DEVELOPMENT ONLY. `supabase db reset` runs this; `db push` does not send it to the cloud.
-- Sample public spots (no owner) so the local map isn't empty. Coordinates are approximate.
insert into public.spots (name, area, description, location, visibility, access_notes, safety_notes) values
  ('Sample: Murrays Bay Wharf', 'North Shore', 'Local sample spot.', extensions.st_setsrid(extensions.st_makepoint(174.7569, -36.7297), 4326)::extensions.geography, 'public', 'Parking on Beach Road.', 'Wear a lifejacket near the outer rail.'),
  ('Sample: Westhaven breakwater', 'Waitematā Harbour', 'Local sample spot.', extensions.st_setsrid(extensions.st_makepoint(174.7447, -36.8384), 4326)::extensions.geography, 'public', null, null),
  ('Sample: Musick Point', 'East Auckland', 'Local sample spot.', extensions.st_setsrid(extensions.st_makepoint(174.9031, -36.8506), 4326)::extensions.geography, 'public', null, 'Slippery rocks at low tide.');

insert into public.spot_species (spot_id, species_id, created_by)
select s.id, f.id, null from public.spots s join public.fish_species f on f.common_name in ('Snapper', 'Kahawai')
where s.name like 'Sample:%';
