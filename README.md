# Site Builder

One Next.js app serves every customer site. Each site is data in Postgres;
`proxy.ts` routes by hostname and publishing never triggers a deployment.

## Local development

Requires Node 24, pnpm, Docker Desktop and the Supabase CLI.

```bash
pnpm install
pnpm db:start            # local Supabase in Docker, applies supabase/migrations
cp .env.example .env.local   # then fill in values (see below)
pnpm seed                # one owner + two published sites: demo, acme
pnpm dev
```

Local `.env.local` values: `NEXT_PUBLIC_APP_HOST=app.localhost:3000`,
`NEXT_PUBLIC_SITES_ROOT=localhost`, and the API URL, publishable key and secret
key printed by `supabase status`.

- http://app.localhost:3000 — app
- http://demo.localhost:3000 and http://acme.localhost:3000 — customer sites

## Domains (Milestone 1 command-line tool)

Needs `VERCEL_TOKEN`, `VERCEL_PROJECT_ID` (and `VERCEL_TEAM_ID` for a team).

```bash
pnpm domain add example.com demo   # root domain: also adds www, redirecting to the root
pnpm domain check example.com      # shows DNS records to add, updates status
pnpm domain remove example.com     # detaches from Vercel, then deletes the record
```

## Checks

```bash
pnpm test && pnpm typecheck && pnpm lint && pnpm build
```
