# brain

Personal mind-organization app. Infinite canvas of draggable thought bubbles with sub-thoughts, notes, todos, and external links.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind v4
- Vercel Postgres + Drizzle ORM
- Clerk auth
- Framer Motion + lucide-react

## Local setup

```bash
npm install
cp .env.example .env.local
# fill in POSTGRES_URL, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY

# create the schema in your Postgres instance
npx drizzle-kit push

npm run dev
```

## Deploy to Vercel

1. Import this repo on Vercel.
2. Add the **Vercel Postgres** integration — it auto-injects `POSTGRES_URL`.
3. Add Clerk env vars from the dashboard.
4. After first deploy, run `npx drizzle-kit push` against the production DB
   (or use `drizzle-kit migrate` with the SQL files under `drizzle/`).

## Keyboard

- `n` — new thought at center of view
- `/` — search
- `escape` — back / close
- `cmd+0` — recenter
- scroll — zoom (toward cursor)
- drag empty canvas — pan
