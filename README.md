# Kolumn

AI-powered Kanban project management. Manage cards and boards with classic
drag-and-drop, or type intent into the AI pill and let Claude operate the same
data model through tools.

**Stack:** React 19 · Vite 7 · Tailwind v4 · Zustand · Supabase (Postgres,
Auth, Realtime, Edge Functions) · Anthropic Claude API

## Where to read first

| File | What it's for |
|---|---|
| `README.md` | Setup, commands, deploy (this file) |
| `DESIGN.md` | The design system — colors, type, radius scale, components. Wins over every other doc on visual questions. |
| `CLAUDE.md` | Architecture map, data shapes, AI pipeline, current focus, conventions |
| `docs/klay-bible.md` | Rules for Klay, the pixel mascot |

## Branches

- `master` — the release branch; what production runs.
- `development` — where work lands first, merged into `master` with a
  `Merge development into master: <summary>` commit.
- `feat/*`, `fix/*` — larger pieces of work; merged into `development`, then
  deleted.

## Getting started

Prerequisites: Node 20+, npm, a [Supabase](https://supabase.com) project, and
the Supabase CLI for edge functions.

1. **Install dependencies**

   ```bash
   npm ci
   ```

2. **Set up Supabase**

   - Create a project at supabase.com and disable email confirmation in
     Auth settings (or keep it on and configure SMTP).
   - Apply the schema: run `supabase/schema.sql` in the SQL Editor, or link
     the CLI and run `supabase db push` (migrations live in
     `supabase/migrations/`). `schema.sql` is the authoritative full schema.

3. **Configure environment**

   ```bash
   cp .env.example .env.local
   ```

   Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (required).
   `VITE_SENTRY_DSN`, `VITE_POSTHOG_KEY` and `VITE_POSTHOG_HOST` are optional;
   without them telemetry is simply off.

4. **Deploy the edge functions**

   ```bash
   supabase functions deploy chat         # the AI agent (pill + chat)
   supabase functions deploy account      # sessions list/revoke, delete account
   supabase functions deploy check-email  # signup email validation
   ```

   Set `ANTHROPIC_API_KEY` in Supabase → Edge Functions → Secrets.

5. **Run**

   ```bash
   npm run dev          # http://localhost:5173
   ```

## Commands

```bash
npm run dev               # Vite dev server (port 5173)
npm run build             # Client build + prerendered marketing pages, sitemap, robots
npm run preview           # Preview the client build (port 4173) — not the production server
npm run lint              # ESLint
npm run test              # Vitest, single run
npm run test:watch        # Vitest, watch mode
npm run og                # Regenerate public/og/*.png share images
```

To run the real production server locally after a build:

```bash
PORT=4173 node scripts/serve-prod.mjs
```

## Deploying

Production runs on **Railway** (`railway.json`): it builds with
`npm run build` and starts `node scripts/serve-prod.mjs`.

- `serve-prod.mjs` serves `dist/`, falling back to the SPA shell only for
  paths with no real file, so prerendered marketing pages are reachable. Don't
  replace it with `serve -s`, which breaks them.
- Security headers and the CSP come from `public/serve.json`.
- Set the `VITE_*` variables in Railway — they're baked in at build time.

Database changes ship as SQL files in `supabase/migrations/`; apply them with
`supabase db push` (or the SQL Editor) **before** deploying frontend code that
depends on them. Edge-function changes deploy separately with
`supabase functions deploy <name>`.

## Project layout

- `src/store/` — Zustand stores backed by Supabase
- `src/components/ui/` — design-system primitives (see `DESIGN.md`)
- `src/content/` — marketing copy and the route registry
- `supabase/functions/chat/` — the single Claude API entry point
- `supabase/migrations/` — versioned schema changes
- `docs/` — Klay bible, marketing specs, archived design-decision mockups

Full architecture map: `CLAUDE.md`.
