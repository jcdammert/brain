# brain

Personal mind-organization app. Infinite canvas of draggable thought bubbles with sub-thoughts, notes, todos, and external links.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind v4
- Vercel Postgres + Drizzle ORM
- Single-user (no auth) — every row owned by `johann`
- Framer Motion + lucide-react

## Local setup

```bash
npm install
cp .env.example .env.local
# fill in POSTGRES_URL

# create the schema in your Postgres instance
npx drizzle-kit push

npm run dev
```

## Deploy to Vercel

1. Import this repo on Vercel.
2. Add the **Vercel Postgres** integration — it auto-injects `POSTGRES_URL`.
3. Pull the env locally and push the schema: `vercel env pull .env.local && npx drizzle-kit push`.

## Keyboard

- `n` — new thought at center of view
- `/` — search
- `escape` — back / close
- `cmd+0` — recenter
- scroll — zoom (toward cursor)
- drag empty canvas — pan
