# The Knot

Survival coordination for your group: share status and location, track supplies, mark points on a shared map and keep a first-aid and survival guide offline. Installable as a PWA; Android and iOS builds via Capacitor.

## Stack

- React 18 + TypeScript + Vite, Tailwind CSS, shadcn/ui
- Supabase (auth, Postgres, realtime)
- Leaflet maps with CARTO tiles, cached for offline use
- `vite-plugin-pwa` (Workbox) for offline support

## Local development

Requires Node.js 20+.

```sh
cp .env.example .env   # fill in the Supabase anon/publishable key
npm ci
npm run dev            # http://localhost:8080
```

## Checks

```sh
npm run lint
npx tsc -p tsconfig.app.json --noEmit
npm test
npm run build
```

## Deploy (Vercel)

1. Import the repository in Vercel (framework preset: Vite).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under Environment Variables.
3. In Supabase → Authentication → URL Configuration, set the Site URL to the production domain and add every deploy URL (including `/reset-password`) to Redirect URLs.

Security headers (CSP, HSTS, etc.) and SPA routing are configured in `vercel.json`. If you add a new external service (API, analytics, tiles), add its domain to the Content-Security-Policy there or the browser will block it.

## Database

Production Supabase project: `rxbrjckfngnbwrjzhudo`. Schema changes live in `supabase/migrations`.
