# Security Policy

## Scope

This project is a **static, client-side single-page application**. It reads
pre-baked JSON fixture data and overlays live scores from a public,
read-only GitHub feed ([openfootball/worldcup.json](https://github.com/openfootball/worldcup.json)).
It has no user accounts, no authentication, no database exposed to the
public internet, and no server-side code running in production (the
`server/` directory is a dev-only tool used to generate the static data
files and is never deployed).

That significantly narrows the realistic attack surface, but the usual
frontend concerns still apply: XSS via unsanitized data rendering,
dependency vulnerabilities, and secrets handling.

## Reporting a Vulnerability

If you find a security issue — even a minor one — please report it
privately rather than opening a public GitHub issue:

**Email:** iamsosakib@gmail.com

Please include:
- A description of the issue and its potential impact
- Steps to reproduce
- Any relevant URLs, payloads, or screenshots

I aim to acknowledge reports within 5 business days and to have a fix (or a
clear explanation of why it isn't actionable) within 30 days for anything
confirmed.

## Handling secrets

- The client is a static SPA and ships **no API keys or secrets** — all
  data it reads is either bundled at build time or fetched from public,
  unauthenticated endpoints.
- The dev-only `server/` directory uses environment variables (see
  `.env.example`) for its own third-party API keys. These are never
  committed — `.env` is gitignored, and only `.env.example` (with
  placeholder values) is tracked.
- If you believe a secret has been accidentally committed anywhere in this
  repository's history, please report it privately using the contact above
  rather than opening a public issue, so it can be rotated before the
  report is made public.

## Dependencies

Dependency vulnerabilities are tracked via `npm audit` and GitHub's
Dependabot alerts. Production-impacting findings are prioritized;
development-only tooling vulnerabilities (e.g. in the Vite dev server or
its transitive `esbuild` dependency, which never ships to the deployed
site) are tracked but not treated as urgent, since they don't affect the
live application.
