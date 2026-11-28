-- Make table privileges explicit. Newer hosted projects don't grant anon/authenticated access to new
-- tables by default (the local stack does), so relying on defaults made local tests pass while the cloud denied everything.
--
-- down:
--   revoke all on public.regions, public.profiles from anon, authenticated;
--   grant all on public.regions, public.profiles to anon, authenticated;

revoke all on public.regions from anon, authenticated;
revoke all on public.profiles from anon, authenticated;

grant select on public.regions to anon, authenticated;
grant select on public.profiles to anon, authenticated;
-- Column lists: clients can't set created_at/updated_at, and can't change user_id after insert.
grant insert (user_id, username, display_name, avatar_url, bio, region_code, home_area) on public.profiles to authenticated;
grant update (username, display_name, avatar_url, bio, region_code, home_area) on public.profiles to authenticated;
