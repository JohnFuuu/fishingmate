# P2 Supabase, Auth & Profiles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Real accounts: magic-link email sign-in, username onboarding, profile view/edit, sign-out — backed by Supabase with RLS — while browsing stays open to anonymous visitors.

**Architecture:** `src/services/supabase.ts` creates the one client from `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`. `src/services/auth.ts` and `src/services/profiles.ts` talk to Supabase; an `AuthProvider` exposes session state to routes. Spots, activities, friends, messages and notifications **stay on the P1 mock** until their own phases (P3–P6) — the mock's demo viewer is unchanged, so those pages keep showing demo data. Schema changes live in `supabase/migrations/` and are tested against a local Supabase stack (Docker) with two real accounts before being pushed to the cloud project.

**Tech Stack:** `@supabase/supabase-js` 2.x, `supabase` CLI 3.x (dev dependency, run via `pnpm exec`), Postgres RLS, existing React Router / TanStack Query / Vitest / Playwright.

**Spec:** `docs/FishingMate-DESIGN.md` §3.1, §5.3, §6.1 (`profiles`, `regions`), §7.2 (`profiles`), §10, §11 phase 1

## Decisions taken (change before execution if you disagree)

- **Magic link** sign-in (no passwords). Same `signInWithOtp` call creates new accounts.
- Pages still on mocks keep demo data; no mixing of real users into the mock.
- Integration tests run against **local** Supabase (`supabase start`), never the cloud project.
- Cloud project: `yyzxjpapghrdqurzsbgi` (Sydney). Migrations are pushed with `supabase db push` after you run `supabase login` once.

## Global Constraints

- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key) in the client; never `service_role` (§5.3).
- RLS is the real guard; hiding buttons is not authorization (§5.3).
- `username`: 3–20 chars, `^[a-z0-9_]+$`, unique case-insensitively; `display_name` 1–50 chars; `bio` ≤ 280 chars.
- `region_code` defaults to `'NZ-AUK'`; `regions` seeded with `('NZ-AUK','Auckland','NZ')`.
- Anonymous visitors can browse Discover, spot details, Activities and activity details (§3.1, §7.1).
- Signed-in-only routes: `/spots/new`, `/activities/new`, `/messages*`, `/friends`, `/notifications`, `/profile*`; the Join button sends anonymous users to sign-in.
- Every migration has a commented `-- down:` section (§6).

## Review Focus

1. User B updates user A's profile → rejected by RLS. Test in Task 2.
2. Two people pick the same username at once / different case (`Mia` vs `mia`) → second gets "Username taken", no crash. Tests in Task 2 and Task 4.
3. Signed in but never finished onboarding (no profile row) → every protected route sends them to `/onboarding`, not a blank page. Test in Task 5.
4. Opening the magic link in a different browser/tab → lands signed in at the page they started from (`next` param), or on Discover if unknown; `next` must be a relative path (no open redirect). Test in Task 3.
5. Supabase env vars missing → clear error screen naming the missing variable, not a white page. Test in Task 3.

---

### Task 1: Supabase project wiring
**Files:** `package.json`, `supabase/config.toml`, `.env.example`, `src/services/supabase.ts`, `src/vite-env.d.ts`
**Produces:** `supabase: SupabaseClient` and `getSupabaseConfigError(): string | null` from `src/services/supabase.ts`.
- [ ] `pnpm add @supabase/supabase-js` and `pnpm add -D supabase`; `pnpm exec supabase init`.
- [ ] Scripts: `db:start` (`supabase start`), `db:stop`, `db:reset` (`supabase db reset`), `db:push` (`supabase db push`), `test:db` (`vitest run --config vitest.db.config.ts`).
- [ ] In `supabase/config.toml` set `site_url = "http://localhost:8443"` and add `http://localhost:4173` to `additional_redirect_urls`.
- [ ] Type `ImportMetaEnv` for the two vars. Commit.

### Task 2: `regions` + `profiles` migration with RLS
**Files:** `supabase/migrations/20261129000000_profiles.sql`, `supabase/seed.sql`, `vitest.db.config.ts`, `tests/db/profiles.rls.test.ts`, `tests/db/helpers.ts`
**Produces:** tables `regions(code pk, name, country_code, bounds jsonb null)`, `profiles(user_id uuid pk references auth.users on delete cascade, username citext unique, display_name, avatar_url, bio, region_code references regions default 'NZ-AUK', home_area, created_at, updated_at)`; `set_updated_at()` trigger; `is_username_available(name text) returns boolean` (security definer, `stable`).
**RLS:** `profiles` select → `anon, authenticated` all rows; insert/update → `authenticated` where `user_id = auth.uid()`; no delete policy. `regions` select → everyone.
- [ ] `tests/db/helpers.ts`: `createTestUser(email): Promise<SupabaseClient>` using the **local** stack's service key from `supabase status -o env` (local only) to create a confirmed user and return a client signed in as them; `anonClient()`.
- [ ] Failing tests: anon can select profiles; user A inserts own profile; A cannot insert with B's `user_id`; B cannot update A's profile (0 rows affected, value unchanged); duplicate username differing only in case → error code `23505`; `username = 'ab'` and `'Bad Name!'` → check violation `23514`; `is_username_available('MIA')` false after `mia` exists.
- [ ] `pnpm db:start && pnpm db:reset`, write migration, `pnpm test:db` passes. Commit.

### Task 3: Auth service, provider, sign-in page
**Files:** `src/services/auth.ts`, `src/app/AuthProvider.tsx`, `src/features/auth/SignInPage.tsx`, `src/features/auth/safeNext.ts`, tests beside them, `src/app/ConfigErrorPage.tsx`
**Produces:** `sendMagicLink(email: string, next: string): Promise<void>` (redirect to `${origin}${BASE_URL}?next=…`), `signOut(): Promise<void>`; `useAuth(): { status: 'loading' | 'signedOut' | 'signedIn'; userId: string | null; email: string | null }`; `safeNext(raw: string | null): string`.
- [ ] Tests: `safeNext('/activities/x') === '/activities/x'`; `safeNext('https://evil.com')`, `safeNext('//evil.com')`, `safeNext(null)` → `'/'`; SignInPage validates email format, shows "Check your email" after submit (auth service mocked with `vi.mock`), shows the Supabase rate-limit message on error; App renders ConfigErrorPage naming `VITE_SUPABASE_URL` when unset.
- [ ] Implement; after the session appears, navigate to `safeNext(next)`. Commit.

### Task 4: Profiles on Supabase + onboarding + edit
**Files:** `src/services/profiles.ts` (replace mock `getCurrentProfile`), `src/lib/validation.ts`, `src/features/auth/OnboardingPage.tsx`, `src/features/profile/EditProfilePage.tsx`, `src/features/profile/ProfilePage.tsx`, `src/features/profile/queries.ts`, tests
**Produces:** `getMyProfile(): Promise<Profile | null>`, `createMyProfile(input: { username; displayName; homeArea }): Promise<Profile>`, `updateMyProfile(patch: Partial<Pick<Profile,'displayName'|'bio'|'homeArea'>>): Promise<Profile>`, `isUsernameAvailable(name): Promise<boolean>`; `validateUsername(s): string | null` (error text or null). Errors mapped to `ServiceError` codes `USERNAME_TAKEN` (23505), `VALIDATION_ERROR` (23514).
- [ ] Tests: `validateUsername` cases (`'ab'`, `'Mia'`→ lowercased ok, `'bad name'`, 21 chars); onboarding shows "Username taken" when service throws `USERNAME_TAKEN`; edit page saves display name and shows toast.
- [ ] Profile page: real name/area/bio, **Edit** enabled, **Sign out** button; stats row stays demo (labelled) until P3–P5. Commit.

### Task 5: Route guards and write guards
**Files:** `src/app/RequireAuth.tsx`, `src/app/routes.tsx`, `src/app/AppShell.tsx`, `src/features/activities/useToggleJoin.ts`, `src/features/spots/DiscoverPage.tsx`, `src/app/routes.test.tsx`
**Produces:** `<RequireAuth>` — loading spinner while `status==='loading'`; signed out → `/sign-in?next=<current path>`; signed in without profile → `/onboarding?next=…`.
- [ ] Tests (auth mocked): anon at `/profile` → sign-in page; anon at `/activities` sees list; anon pressing Join → sign-in with `next=/activities`; signed-in without profile at `/messages` → onboarding; shell shows **Sign in** link when anon and the real display name when signed in.
- [ ] Implement, `pnpm typecheck && pnpm test && pnpm build`. Commit.

### Task 6: Cloud rollout and e2e
**Files:** `tests/e2e/auth.spec.ts`, `README.md`, `docs/IMPLEMENTATION_PLAN.md`
- [ ] E2E against local stack: request link → fetch it from local Mailpit (`http://127.0.0.1:54324/api/v1/messages`) → open → onboarding → profile shows the new name → sign out.
- [ ] **You:** run `! pnpm exec supabase login` and `! pnpm exec supabase link --project-ref yyzxjpapghrdqurzsbgi` (asks for the DB password). Then `pnpm db:push`.
- [ ] **You (dashboard):** Authentication → URL Configuration → Site URL and Redirect URLs = the address(es) you open the app at (localhost and the Figma Make preview/publish URL).
- [ ] Manual cloud check with two real email addresses: sign up both, B cannot edit A (repeat Task 2's key case via the app). README: env setup, db scripts, migration workflow. Tick P2. Commit and push.
