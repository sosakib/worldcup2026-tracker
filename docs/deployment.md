# Deployment

## What actually ships

Production is **`client/dist`** — a static build, nothing else. The root
`vercel.json` defines the whole deployment:

```json
{
  "buildCommand": "cd client && npm install && npm run build",
  "outputDirectory": "client/dist",
  "framework": null,
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "headers": [
    { "source": "/data/(.*)",   "headers": [{ "key": "Cache-Control", "value": "public, max-age=300, stale-while-revalidate=3600" }] },
    { "source": "/assets/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] }
  ]
}
```

- **`framework: null`** — Vercel is told not to auto-detect a framework
  and run its own inferred build steps; the `buildCommand` is explicit
  and exhaustive.
- **The rewrite** sends every path to `index.html` so React Router's
  client-side routes (`/fixtures`, `/wallchart`, `/match/:id`, etc.) work
  on a hard refresh or a direct link, not just on in-app navigation.
- **`/data/*` gets a short 5-minute cache** with a stale-while-revalidate
  window — this is the bundled `fixtures.json` / `standings.json` /
  `wallchart.json`, which can be rebuilt and redeployed as the tournament
  progresses (see below), so it isn't cached as aggressively as the
  hashed JS/CSS bundles.
- **`/assets/*` gets a one-year immutable cache** — Vite fingerprints
  every built asset filename with a content hash, so a cached copy is
  never stale; a new build simply produces new filenames.

`client/package.json`'s `build` script is `tsc && vite build` — a full
TypeScript typecheck runs before Vite ever bundles, so a type error fails
the build rather than shipping.

## The `server/` folder is not deployed

`server/` (Express + SQLite + the `ZAFRONIX_API_KEY` / `WORLDCUP_API_KEY`
external calls declared in `.env.example`) is **development-only
tooling** used to originally fetch and shape tournament data into the
static JSON files bundled under `client/public/data/`. It is not part of
`vercel.json`'s build command, has no route in production, and does not
run at request time. Nothing in production ever reads `ADMIN_SECRET` or
either API key — those only matter if you're regenerating the static
data locally (see [`../CONTRIBUTING.md`](../CONTRIBUTING.md)).

This is a deliberate architecture, not a partially-finished backend: the
tournament's fixture list and bracket structure don't change shape once
generated, and match results come from a public live-score feed fetched
client-side (see [`data-flow.md`](data-flow.md)) — there was never a
need for a request-time server in production.

## Environment variables

**None are required to build or run the production app.** The `.env`
variables in `.env.example` are consumed only by `server/`'s
data-generation scripts, never by anything under `client/`. There is no
`VITE_*`-prefixed variable anywhere in the codebase, which is worth
calling out explicitly: if one were ever added, Vite would inline its
value into the public JS bundle at build time, so nothing secret should
ever be put behind a `VITE_` prefix.

## Deploying

```bash
npm i -g vercel     # once
vercel login        # once
vercel --prod
```

Run from the repo root — `vercel.json` there is what drives the build.
A deploy produces a unique preview URL for that build plus updates the
project's production alias. There is no CI pipeline in this repository
that deploys automatically on push (see the note in
[`automation.md`](automation.md) about what actually is versus isn't
automated in this project) — deploys are run manually via the Vercel CLI
or the Vercel dashboard's Git integration, if one is connected on the
Vercel project side.

## Updating tournament data mid-run

The static JSON under `client/public/data/` reflects the tournament
bracket and fixture *structure*, not live scores (those come from the
runtime feed). It generally does not need regenerating during the
tournament — it would only need a rebuild if the underlying fixture list
itself changed (which FIFA does not do mid-tournament). A routine score
update needs no deploy at all: the client fetches live results at
runtime on every page load and poll cycle.

## Rollback

Vercel keeps every previous deployment; promoting an older one to
production is done from the Vercel dashboard's Deployments list (or
`vercel rollback` via the CLI) — no separate revert commit is required
to roll back what users see, independent of the git history.
