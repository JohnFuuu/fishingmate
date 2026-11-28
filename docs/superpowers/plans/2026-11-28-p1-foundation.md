# P1 Foundation & Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the prototype's UI, but move it onto URL routing, per-feature modules, spec-aligned domain types and an async mock service layer with tests — so P2 can swap mocks for Supabase without touching pages.

**Architecture:** `src/app` (router, providers, shell) → `src/features/*` pages use TanStack Query hooks → `src/services/*` async functions backed by an in-memory mock DB (`src/services/mock/db.ts`). Pages never touch the DB directly. Domain types in `src/types` use camelCase; services own mapping to the snake_case DB columns later.

**Tech Stack:** React 19, Vite 8, Tailwind v4, react-router 7, @tanstack/react-query 5, Vitest + Testing Library (jsdom), Playwright.

**Spec:** `docs/FishingMate-DESIGN.md` (§4, §5.3–5.4, §6.1, §8.1, §10)

## Global Constraints

- Display all times in `Pacific/Auckland`; store/transport as RFC 3339 UTC strings (§4.2, §8.1).
- Coordinates are `{ lng, lat }` WGS84; validate lng ∈ [-180,180], lat ∈ [-90,90] (§6, §9.3).
- New spots default to `visibility: 'private'` (§4.3).
- `endsAt > startsAt` for activities (§6.1); joins rejected when full with error code `ACTIVITY_FULL` (§8.1).
- Errors shaped `{ code, message, details }` (§8.1) via `ServiceError`.
- UI copy English; existing CSS classes in `src/index.css` are reused unchanged.
- No secrets in the client; only `VITE_*` public vars in `.env.example`.

## Review Focus

1. Reloading a deep link (`/activities/<id>`) with unknown id → shows a "not found" empty state, not a crash. Test in Task 5.
2. Auckland DST boundaries → local→UTC conversion correct in NZDT and NZST. Test in Task 2.
3. Joining a full activity → button disabled and service throws `ACTIVITY_FULL`. Test in Task 3.
4. Service failure → page shows Error with Retry and retry recovers. Test in Task 4.
5. Leaving then rejoining → member count never drifts. Test in Task 3.

---

### Task 1: Repo & tooling
**Files:** `.env.example`, `package.json`, `vitest.config.ts`, `src/test/setup.ts`, `playwright.config.ts`
- [x] `git init`; commit prototype as baseline.
- [x] Add deps: `react-router`, `@tanstack/react-query`; dev: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `@playwright/test`.
- [x] Scripts: `typecheck: tsc --noEmit`, `test: vitest run`, `test:e2e: playwright test`.
- [x] `vitest.config.ts` separate from `vite.config.ts` (avoid Figma plugins): react plugin, `@` alias, jsdom, setup file.
- [x] Verify `pnpm typecheck` passes on baseline. Commit.

### Task 2: Domain types and pure libs
**Files:** `src/types/index.ts`, `src/lib/dates.ts`, `src/lib/geo.ts`, tests beside them
**Produces:**
- Types `Spot`, `Activity`, `ActivitySummary`, `Todo`, `Profile`, `FriendRequest`, `Conversation`, `Message`, `Notification` (fields follow §6.1 camelCased).
- `aucklandLocalToUtc(date: 'YYYY-MM-DD', time: 'HH:mm'): string`; `formatDatePill(iso): string` → `"SAT, 5 DEC"`; `formatTime(iso): string` → `"5:30 AM"`; `formatRelative(iso, now?)`.
- `haversineKm(a, b): number`; `isValidLngLat(p): boolean`; `projectToCanvas(p, bounds): {x,y}` (0–100 %), `unprojectFromCanvas({x,y}, bounds)`; `AUCKLAND_BOUNDS`, `AUCKLAND_CENTER`.
- [x] Tests: `aucklandLocalToUtc('2026-01-10','06:00') === '2026-01-09T17:00:00.000Z'` (NZDT); `('2026-07-10','06:00') === '2026-07-09T18:00:00.000Z'` (NZST); format round-trips; haversine CBD→Devonport ≈ 2–4 km; project/unproject round-trip; invalid lat rejected.
- [x] Implement, pass, commit.

### Task 3: Mock DB and services
**Files:** `src/services/errors.ts`, `src/services/mock/db.ts`, `src/services/mock/seed.ts`, `src/services/{spots,activities,friends,messages,notifications,profiles}.ts`, `src/services/services.test.ts`
**Produces:** `ServiceError(code, message, details?)`; `resetMockDb()`, `setMockLatency(ms)`, `setMockFailure(fn | null)`; async functions:
`listSpots({query?, species?})`, `getSpot(id)`, `createSpot(input)`, `listSpecies()`,
`listActivities({area?})`, `getActivity(id)`, `createActivity(input)`, `joinActivity(id)`, `leaveActivity(id)`, `listTodos(activityId)`, `addTodo(activityId, title)`, `toggleTodo(id)`,
`getCurrentProfile()`, `listFriends()`, `listFriendRequests()`, `respondToFriendRequest(id, accept)`,
`listConversations()`, `listMessages(conversationId)`, `sendMessage(conversationId, body)`, `listNotifications()`.
- [x] Tests: createSpot defaults private + rejects invalid coords; createActivity rejects unknown spot (`SPOT_NOT_FOUND`) and `endsAt <= startsAt` (`INVALID_TIME_RANGE`); join on full throws `ACTIVITY_FULL`; join→leave→join keeps count consistent; sendMessage rejects blank (`EMPTY_MESSAGE`).
- [x] Implement, pass, commit.

### Task 4: Shared components, query hooks, async states
**Files:** `src/components/*` (Icon, Avatar, FishTag, Toast/ToastProvider, PageHeader, PrimaryButton, Field, Modal, EmptyState, AsyncState), `src/features/*/queries.ts`
**Produces:** `<AsyncState query empty? notFound?>{data => …}</AsyncState>` rendering Loading / Error+Retry / Empty; `useToast(): (msg) => void`.
- [x] Test: AsyncState shows Retry on error and renders data after retry succeeds.
- [x] Implement, pass, commit.

### Task 5: Router, shell, feature pages
**Files:** `src/app/{router.tsx,AppShell.tsx,providers.tsx}`, `src/features/{spots,activities,messages,friends,profile,notifications}/*Page.tsx`, `src/App.tsx` (thin), `src/features/MapCanvas.tsx`
Routes: `/`, `/spots/new`, `/spots/:spotId`, `/activities`, `/activities/new`, `/activities/:activityId`, `/messages`, `/messages/:conversationId`, `/friends`, `/notifications`, `/profile`, `*` (not found).
- [x] Tests: `/activities/<id of 2nd seed>` shows its title; `/spots/<id>` shows that spot's name; unknown id shows "not found"; joining from the list updates "spots left".
- [x] Port pages; fix bugs: details by id, create activity saves date/start/end/description, create spot saves notes/species/clicked location, map pins from spot coordinates.
- [x] `pnpm typecheck && pnpm test && pnpm build` pass. Commit.

### Task 6: E2E smoke and docs
**Files:** `tests/e2e/smoke.spec.ts`, `docs/IMPLEMENTATION_PLAN.md`
- [x] Smoke: open `/`, go to Activities, open first card, URL matches `/activities/…`, title visible.
- [x] Run `pnpm test:e2e`; tick P1 in roadmap; commit.
