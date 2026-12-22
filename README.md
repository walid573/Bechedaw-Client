# Bechedaw Client

The Next.js (App Router) frontend for **Bechedaw.com** — a community buy & sell
marketplace for pre-owned goods. Pairs with the Express + MongoDB backend in
`bechedaw-server` (see that repo's README for the API).

## Tech stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript (strict)**
- **Tailwind CSS v4** with shadcn/ui-style components (`src/components/ui`)
- **BetterAuth** for email/password authentication (session handled on this
  origin; the Express backend receives a short-lived JWT via server proxies)
- **Bun** as the package manager and script runner
- **Recharts** for dashboard charts

## Getting started

```bash
bun install

# 1. Configure environment (public vars only — no secrets live here)
cp .env.example .env

# 2. Start the backend first (separate repo, port 5000), then:
bun run dev          # http://localhost:3000
```

Demo accounts are seeded by the backend's `bun run seed:marketplace`
(`admin@bechedaw.com`, `seller@bechedaw.com`, `buyer@bechedaw.com`).

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_AUTH_URL` | Public frontend origin (no trailing slash). Better Auth requests go to same-origin `/api/auth/*` on this app and are proxied to the backend. |
| `NEXT_PUBLIC_API_URL` | Express backend origin. Next.js server routes proxy `/api/v1/*` and `/api/auth/*` to it. |
| `IMGBB_API_KEY` | Public image-upload key used by the listing image uploader. |

Keep the two URLs distinct: `NEXT_PUBLIC_AUTH_URL` is the frontend origin and
`NEXT_PUBLIC_API_URL` is the backend origin. The browser never calls the backend
auth hostname directly; cookies and Google OAuth state stay on the frontend
origin.

All three are public by design: no private secrets are needed client-side —
every privileged call is proxied through Next.js server routes
(`src/app/api/**`), which attach the backend JWT derived from the BetterAuth
session.

## Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Start the dev server (Turbopack) |
| `bun run build` | Production build |
| `bun run start` | Serve the production build |
| `bun run lint` | ESLint |
| `bunx tsc --noEmit` | Typecheck |

## Project structure

```
src/
├── app/
│   ├── (public)/            # Landing, browse, listing detail, checkout, auth…
│   ├── (dashboard)/         # Role-aware dashboards (buyer / seller / admin)
│   ├── api/                 # Server routes proxying the Express API
│   ├── unauthorized/        # 403 fallback page
│   └── not-found.tsx        # Global 404
├── components/              # UI + dashboard feature components
├── lib/
│   ├── api/                 # Typed API clients (per domain) + server fetch helper
│   └── data/                # Server-side data loaders for public pages
└── types/                   # Shared domain types
```

## Documentation

Product and architecture documentation lives in `../project-docs`:
see `08-UI-UX-PLAN.md` for the page map and `04-API-DOCUMENTATION.md` for the
endpoint reference.
