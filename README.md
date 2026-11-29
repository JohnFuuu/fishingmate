# FishingMate

Mobile-first web app for Auckland anglers: find spots, organise fishing trips, and chat with friends.
Product and technical spec: [`docs/FishingMate-DESIGN.md`](docs/FishingMate-DESIGN.md). Roadmap: [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md).

**Status:** sign-in, profiles and spots (with the real map) use Supabase. Activities, friends, messages and notifications still use in-browser demo data (see roadmap P4–P6).

## Setup

Requires Node 22+, pnpm 10, and Docker (for the local database).

```bash
pnpm install
cp .env.example .env.local   # then fill in the two Supabase values
pnpm dev                     # http://localhost:5173 (override with PORT=…)
```

`.env.local` holds only public values: the project URL and the **publishable** (anon) key. Never put the `service_role`/secret key in it.

## Database

Schema lives in `supabase/migrations/`. Each migration has a commented `-- down:` section.

| Command | What it does |
|---|---|
| `pnpm db:start` / `pnpm db:stop` | Run a local Supabase stack in Docker (API :54321, Studio :54323, Mailpit :54324) |
| `pnpm db:reset` | Rebuild the local database from the migrations |
| `pnpm db:push` | Apply new migrations to the linked **cloud** project |

One-time cloud link (asks for the database password):

```bash
pnpm exec supabase login
pnpm exec supabase link --project-ref yyzxjpapghrdqurzsbgi
```

Workflow for a schema change: write a migration → `pnpm db:reset` → `pnpm test:db` → commit → `pnpm db:push`.

## Tests

| Command | Scope |
|---|---|
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Unit and component tests (no network) |
| `pnpm test:db` | RLS/integration tests against the **local** stack (`pnpm db:start` first) |
| `pnpm test:e2e` | Playwright on a mobile viewport against the local stack; reads magic links from local Mailpit |

The DB and e2e suites refuse to run against anything but `localhost`.

## Sign-in

Email magic links (no passwords). In the Supabase dashboard → **Authentication → URL Configuration**, the Site URL and Redirect URLs must include every address the app is opened at, e.g. `http://localhost:5173/**`.
The free plan's built-in mailer sends only a few emails per hour; connect a custom SMTP provider if that becomes a problem.

## Map

- Rendering: [MapLibre GL JS](https://maplibre.org/) with [OpenFreeMap](https://openfreemap.org/) tiles (no key, attribution shown on the map). Override the style with `VITE_MAP_STYLE_URL`.
- Place search: [OpenStreetMap Nominatim](https://nominatim.org/), NZ only, ≤ 1 request/second; only the typed search text is sent.
- Spot privacy is enforced in SQL: other people never receive a private spot, and "approximate" spots are snapped to a ~1 km grid for everyone except their creator.
- `supabase/seed.sql` adds sample spots to the **local** database only.

## Troubleshooting

- **"FishingMate isn't configured"** — `.env.local` is missing a value; restart `pnpm dev` after editing it.
- **Magic link opens the wrong site or errors** — add that address to the Redirect URLs (above).
- **`pnpm test:db` says the stack isn't running** — `pnpm db:start` (first run downloads Docker images).
- **Map shows the list instead** — WebGL is off/unsupported or the tile server is unreachable; the list view still works.
- **Cloud project unreachable after a quiet week** — free projects pause after ~7 days idle; restore it from the Supabase dashboard.
