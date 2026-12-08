# Ascend — turn tasks into tiers

Ascend is a gamified task-management app: complete quests, earn XP, climb 25 tiers, maintain a daily streak, collect trophies, and save motivational quotes.

## Phone installation

Ascend is configured as a Progressive Web App (PWA). It has a web app manifest, install metadata for iOS, app icons, a service worker, an offline fallback page, and responsive phone styling.

1. Deploy the project to a public HTTPS URL (Vercel is the simplest option for this Next.js app).
2. Open the deployed URL on your phone.
3. **Android (Chrome):** use the browser's Install app option, or the in-app install prompt when available.
4. **iPhone (Safari):** tap Share → Add to Home Screen → Add.

## Deploy with Vercel + PostgreSQL

The app uses PostgreSQL for durable task, XP, streak, trophy, quote, and profile data. A hosted database is required for normal use across devices.

1. Create a PostgreSQL database with a provider such as [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Push this project to a GitHub repository.
3. Import the repository at [Vercel](https://vercel.com/new).
4. Add the environment variable `DATABASE_URL` using your provider's PostgreSQL connection string. Use the provider's pooled connection string if it recommends one for serverless deployments.
5. Deploy. Next.js serves the manifest at `/manifest.webmanifest` and the service worker at `/sw.js`.
6. Open the HTTPS deployment on your phone and install it using the steps above.

## Offline behaviour and important limitation

After a successful online visit, the service worker caches the app shell and static assets. The app also mirrors the last loaded board state in that browser's local storage, so a previously opened installation can display its last saved board while offline.

**Offline mode is currently read-only / best-effort.** Task changes, completions, profile updates, and other mutations are sent to the PostgreSQL API and require an internet connection. Changes attempted while offline are not queued for later synchronization. Reconnect before making changes. The offline cache is device- and browser-specific; it does not replace the database backup/export feature.

## Local development

```bash
npm install
# Set DATABASE_URL in .env.local
npm run dev
```

Production checks:

```bash
npm run typecheck
npm run lint
npm run build
```

## Stack

Next.js App Router · React 19 · Tailwind CSS v4 · Drizzle ORM · PostgreSQL · PWA manifest + service worker.
