# FishingMate — Implementation Roadmap

**Spec:** `docs/FishingMate-DESIGN.md` (source of truth for behaviour and data permissions).
**Starting point (2026-11-28):** static clickable prototype — all screens in `src/App.tsx` (308 lines), styling in `src/index.css`, hard-coded data, `useState` page switch, no backend, no tests, not a git repo.

Each milestone below gets its own detailed plan in `docs/superpowers/plans/` when it starts. Work one milestone at a time (spec §11): plan → review → implement → verify → update this file.

## Priority order

| # | Milestone | Spec phase | Why this order | Blocked on |
|---|---|---|---|---|
| **P1** | Foundation & refactor | 0 + part of 1 | Everything else builds on routes, module layout and tests. Zero external dependencies, so it can start today. | — |
| **P2** | Supabase + auth + profiles | 1 | Every write action requires a signed-in user and RLS needs `auth.uid()`. | Supabase project |
| **P3** | Spots & map | 2 | Activities require an existing spot (`spot_id NOT NULL`). Highest privacy risk (exact coordinates). | Map tile provider |
| **P4** | Activities & to-dos | 3 | The core loop. Needs spots + users. Capacity race condition must be solved here. | — |
| **P5** | Friends & DMs | 4 | Needed for "invite friends"; P4 can ship public join first and add invites here. | — |
| **P6** | Tides & notifications | 5 | Enhances spot detail; prototype's demo tide card is fine until then. | NIWA API key |
| **P7** | Release readiness | 6 | Reports/hiding, multi-account security checks, e2e on mobile browsers, README. | Hosting choice |
| P8 | Post-MVP | 7 | Group chat, weather, images, push, catch log, admin. Not started until MVP acceptance (§12) passes. | — |

## P1 — Foundation & refactor (no backend)

Goal: same UI and behaviour as today, but on a structure the spec's later phases can plug into.

1. `git init`, commit current prototype as baseline; add `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_MAP_STYLE_URL`) and confirm `.env*` is gitignored.
2. Add tooling: `tsc --noEmit` script, Vitest + React Testing Library, Playwright (smoke test only).
3. Add React Router: one URL per page in §4.1 (`/`, `/spots/:id`, `/spots/new`, `/activities`, `/activities/:id`, `/activities/new`, `/messages`, `/messages/:friendId`, `/friends`, `/notifications`, `/profile`, `/sign-in`).
4. Split `App.tsx` into `src/app/` (router, layout, nav), `src/components/` (Icon, Avatar, Modal, Toast, Field, PageHeader, EmptyState…), `src/features/{spots,activities,messages,friends,profile,notifications}/`.
5. Introduce `src/types/` domain types aligned with §6 table fields (UUID ids, `starts_at`/`ends_at` as UTC strings, `visibility`, `status`) and `src/services/` with an in-memory mock implementation behind the same interface the Supabase version will use later.
6. Add TanStack Query on top of the mock services; add shared `Loading` / `Empty` / `Error + Retry` components (§4.2).
7. Fix prototype bugs while moving code: details pages show the selected item (by `:id`), create-activity saves date/time/description, create-spot saves notes and species.
8. `src/lib/dates.ts`: UTC ↔ `Pacific/Auckland` formatting with unit tests (§10 unit tests).

Done when: every page reachable by URL, prototype flows still work, `tsc`, Vitest and one Playwright smoke test pass.

## P2 — Supabase, auth, profiles

- Supabase project + `supabase/` folder with migrations; `profiles` and `regions` tables, RLS (§7.2).
- Email sign-in / sign-out, username + display name onboarding, profile edit (owner only).
- Guard write actions: anonymous users can browse, but create/join/message redirects to sign-in (§3.1).
- Swap `services/profiles` from mock to Supabase.
- Done when: spec phase 1 completion criteria pass, verified with two accounts.

## P3 — Spots & map

- PostGIS migration: `spots`, `fish_species` (seed), `spot_species`, `spot_gear_recommendations`, indexes (§6.2).
- RLS: public list = `public + published`; private exact coordinates only for creator (+ activity members later).
- MapLibre map with bbox queries + clustering; list view fallback; location pick by tap/drag + search; WGS84 validation.
- Spot create/edit with Private default, draft/publish, approximate-location option.

## P4 — Activities & to-dos

- `activities`, `activity_members`, `activity_todos` tables + RLS.
- 4-step create form (Choose a spot → Date & time → Details → Review).
- `join_activity` / `leave_activity` RPCs in a transaction; integration test: two users race for the last place, exactly one wins.
- Host: edit, cancel (with confirm), remove member. To-dos: add, complete, reorder, delete, assign.
- Private-spot activities show only the general area to non-members.

## P5 — Friends & DMs

- `friend_requests`, `user_blocks`, `conversations`, `conversation_members`, `messages` + RLS.
- Username search (prefix, rate-limited), requests accept/decline, unfriend, block (blocks search, requests, messages, invites).
- One direct conversation per pair (`direct_key`), cursor pagination, Realtime new messages, unsent draft kept on network loss.
- Host invites friends to activities.

## P6 — Tides & notifications

- `TideProvider` interface + NIWA adapter in an Edge Function (key in Supabase secrets), `tide_cache` with 6 h TTL, high/low extremum detection with unit tests.
- Tide card shows source, datum, local time, last updated, disclaimer; degrades to cached data or "Tide information is temporarily unavailable".
- `notifications` table written by trusted functions only; notification list + mark read; events listed in §2 P0.

## P7 — Release readiness

- `reports` table + report flow; moderator hiding of spots/activities.
- Security matrix tests (anonymous, non-member, member, host, moderator) with real accounts.
- e2e smoke flow (§10) on iOS Safari / Android Chrome viewports; accessibility pass.
- Verify map tile terms/attribution, no secrets in bundle/logs, backup + account deletion notes, README.

## Decisions needed from you

| Decision | Needed by | Spec ref |
|---|---|---|
| Keep building inside Figma Make, or move to a normal repo/host? (affects git, env vars, Supabase CLI) | P1 | §5.1, §11 phase 0 |
| Supabase project (region, plan) | P2 | §5.1 |
| Map tile/style provider (e.g. MapTiler, Stadia, Protomaps) | P3 | §9.3, §13.3 |
| NIWA Tide API key + terms for commercial use | P6 | §9.1, §13.1 |
| Hosting + domain | P7 | §5.1 |

## Progress

- [x] P1 Foundation & refactor — 2026-11-28 (plan: `docs/superpowers/plans/2026-11-28-p1-foundation.md`)
- [x] P2 Supabase + auth + profiles — 2026-11-29 (branch p2-auth-profiles; merge pending)
- [x] P3 Spots & map — 2026-11-30 (branch p3-spots-map; MapLibre + OpenFreeMap)
- [ ] P4 Activities & to-dos
- [ ] P5 Friends & DMs
- [ ] P6 Tides & notifications
- [ ] P7 Release readiness
