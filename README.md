# FIFA World Cup 2026

Premium dark web app — fixtures, group standings, interactive wall chart bracket, and match detail pages. Glass morphism UI with Urbanist typography and animated mesh gradient background.

## Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion
- **Backend:** Node.js + Express + TypeScript
- **Database:** SQLite (better-sqlite3)
- **Data — standings/teams:** Zafronix WC API (`api.zafronix.com/fifa/worldcup/v1`)
- **Data — fixtures:** WorldCupAPI (`api.worldcupapi.com`)
- **Flags:** flagcdn.com CDN (`flagcdn.com/{size}/{iso}.png`)

## Routes

| Path | Page |
|------|------|
| `/` | → redirect to `/fixtures` |
| `/fixtures` | All 30 group-stage matches, filterable by group / stage / date / team name |
| `/wallchart` | 12-group standings table + knockout bracket |
| `/match/:id` | Match detail — hero scoreboard with countdown or final score |
| `/live` | → redirect to `/fixtures` (legacy bookmark support) |

## Setup

### 1. Prerequisites

- Node.js ≥ 18
- Windows: Visual Studio 2022 Build Tools (for better-sqlite3 native module)

### 2. Install dependencies

```bash
npm run install:all
```

Or manually:
```bash
cd server && npm install
cd ../client && npm install
```

### 3. Configure environment

Copy `.env.example` to `.env` and fill in your values:

```env
ZAFRONIX_API_KEY=your_zafronix_key_here
ZAFRONIX_BASE_URL=https://api.zafronix.com/fifa/worldcup/v1
WORLDCUP_API_KEY=your_worldcupapi_key_here
ADMIN_SECRET=choose_a_secret
PORT=3001
DB_PATH=./server/database/worldcup.db
TOURNAMENT_START=2026-06-11T19:00:00Z
```

### 4. Run in development

```bash
npm run dev
```

Or separately:

Terminal 1 — backend:
```bash
cd server && npx ts-node-dev --respawn --transpile-only index.ts
```

Terminal 2 — frontend:
```bash
cd client && npx vite
```

Open `http://localhost:5173` (or `5174` if 5173 is in use).

## Admin endpoints

All `/api/admin/*` routes require `X-Admin-Secret: <value>` header.

### Trigger manual sync

```bash
curl -X POST http://localhost:3001/api/admin/sync \
  -H "X-Admin-Secret: your_admin_secret"
```

Re-fetches fixtures from WorldCupAPI and standings from Zafronix, updates SQLite.

### Update Zafronix API key at runtime

```bash
curl -X POST http://localhost:3001/api/admin/update-key \
  -H "Content-Type: application/json" \
  -H "X-Admin-Secret: your_admin_secret" \
  -d '{"apiKey": "new_key_here"}'
```

No restart needed — key updates in-memory immediately.

## Sync schedule

| Phase | Fixtures | Standings |
|-------|----------|-----------|
| Pre-tournament | every 6h | daily |
| During tournament | every 30m | every 15m |

The app always serves from SQLite — if the external API is unreachable, cached data is returned.

## Production build

```bash
npm run build
```

Outputs client → `client/dist/`, server → `server/dist/`.  
Run: `NODE_ENV=production node dist/server/index.js` from the `server/` directory.
