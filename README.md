# Bechedaw Client

The **Next.js** frontend for **[Bechedaw.com](https://bechedaw.com)** — a community buy-and-sell marketplace for pre-loved goods in Bangladesh. Buyers discover listings, purchase through Stripe-hosted checkout, and track deliveries; approved sellers publish and manage listings; admins moderate the marketplace from a dedicated dashboard.

This repository contains the **frontend only**. It pairs with the Express + MongoDB backend in [`../bechedaw-server`](../bechedaw-server) (see that repo's README for the complete API reference). The frontend never holds private secrets: the authentication service runs through a same-origin proxy, and every privileged API call is forwarded by Next.js server routes that attach a short-lived backend JWT.

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Key Features](#2-key-features)
3. [Technology Stack](#3-technology-stack)
4. [Architecture Overview](#4-architecture-overview)
5. [Getting Started](#5-getting-started)
6. [Demo Accounts](#6-demo-accounts)
7. [Environment Variables](#7-environment-variables)
8. [Authentication and Authorization](#8-authentication-and-authorization)
9. [Application Structure](#9-application-structure)
10. [Pages and Dashboard Organization](#10-pages-and-dashboard-organization)
11. [API Integration](#11-api-integration)
12. [Image Uploads](#12-image-uploads)
13. [UI Design System](#13-ui-design-system)
14. [Available Scripts](#14-available-scripts)
15. [Deployment](#15-deployment)
16. [Related Documentation](#16-related-documentation)

---

## 1. Project Overview

**Bechedaw** ("beche" — sell) is a community buy-and-sell marketplace focused on the Bangladesh market: prices are displayed and charged in **BDT**, listings carry city-level locations (Dhaka, Chattogram, Sylhet, Rajshahi, Khulna, Barishal, Rangpur, Mymensingh), and the interface ships in English with Bengali-language and BDT/USD display preferences available per account.

The frontend's role:

- **Public marketplace** — server-rendered landing page, category discovery, filtered browse with text search, listing detail pages with reviews, and public seller profiles.
- **Authenticated experiences** — buyer dashboard (orders, wishlist, reviews, settings), seller dashboard (listings, orders, purchases, profile), and admin dashboard (platform overview, moderation, user management), each role-gated.
- **Commerce flows** — order creation with a shipping-address form, Stripe Checkout hand-off, checkout success/cancel handling, and delivery confirmation.
- **Secure bridge to the backend** — same-origin BetterAuth proxying and JWT-exchanging server routes so cookies and credentials stay off the browser-to-backend path.

## 2. Key Features

All features below are implemented in the current source code.

| Area | Capabilities |
|------|--------------|
| **Public marketplace browsing** | Server-rendered homepage (hero search, featured listings, category sections, how-it-works), `/browse` with category, price, condition and location filters plus full-text search and multiple sort orders, `/categories` discovery. |
| **Listing details** | `/listing/[id]` with image gallery, condition/price/location, seller card, view-count recording, and public per-listing reviews with average rating. |
| **Public seller profiles** | `/seller/[sellerId]` — approved sellers only, with business name/description, bio, location and paginated active listings. |
| **Buyer dashboard** | `/dashboard/buyer` — order history with detail pages and receipts, order cancellation and delivery confirmation, wishlist management, review submission for delivered orders, notification centre, profile settings (name, phone, city, bio, language, currency, avatar). |
| **Seller dashboard** | `/dashboard/seller` — KPI overview with sales chart (Recharts), listing management (create, edit, delete), order fulfilment (confirm, ship), purchases view, profile/business settings, avatar upload. |
| **Admin dashboard** | `/dashboard/admin` — platform overview with activity chart, user management (ban, role, seller suspension), listing moderation (approve/reject/feature/remove), category CRUD with image upload, order and payment inspection with refund initiation, review moderation, seller directory, and seller-application processing with document review. |
| **Authentication experience** | Email/password sign-up and sign-in with a mirrored server password policy, optional Google sign-in, signup intent ("buy"/"sell") routing, safe post-signup redirects, and OAuth error mapping to friendly messages. |
| **Seller application experience** | `/apply-seller` public explainer and `/dashboard/buyer/become-seller` multi-step application (business details, introduction, motivation) with private verification-document upload and a status page for pending/rejected applicants. |
| **Listing management** | Guided creation flow with Cloudinary image uploads (draft preview, category, condition, location), editing with in-progress-order lock awareness, and dependency-aware deletion errors surfaced from the backend. |
| **Order & payment interfaces** | `/checkout/[orderId]` review page that creates the Stripe Checkout session and validates the hosted URL before redirecting, plus `/checkout/success` and `/checkout/cancel` return pages. |
| **Reviews & wishlist** | One review per delivered order with star rating and comment; wishlist add/remove across the catalogue with a shared `WishlistProvider`. |
| **AI-powered features** | `/ai-assistant` page plus a site-wide assistant widget (floating chat) backed by the backend's grounded shopping assistant, with recommended-listing product cards, markdown rendering and rate-limit-aware error states. |
| **Notifications** | Notification bell in the app shell with unread count, dropdown list, and mark-as-read / mark-all-read actions. |

## 3. Technology Stack

| Layer | Technology |
|-------|------------|
| Framework | [Next.js](https://nextjs.org) **16.5** (App Router, Turbopack, React Compiler enabled) |
| UI runtime | [React](https://react.dev) **19.3** + TypeScript (strict) |
| Styling | [Tailwind CSS](https://tailwindcss.com) **v4** (CSS-first `@theme` config, Turbopack loader) + `tw-animate-css` + Tailwind typography |
| Components | shadcn/ui-style component library (`base-nova` style, Lucide icons) on Base UI / Radix primitives |
| Animation | [Motion](https://motion.dev) for reveal/transition effects |
| Charts | [Recharts](https://recharts.org) 3 (seller sales overview, admin activity) |
| Authentication | [BetterAuth](https://www.better-auth.com) 1.7 React client (`better-auth/react`) |
| Rich text / code | `shiki` syntax highlighter (code blocks), `cmdk` command palette, `embla-carousel-react`, `react-day-picker`, `input-otp`, `react-resizable-panels` |
| Utilities | `class-variance-authority`, `clsx`, `tailwind-merge`, `date-fns` |
| Package manager | **Bun** (`packageManager: bun@1.4.0`) |
| Quality | ESLint (`eslint-config-next`), `bunx tsc --noEmit`, GitHub Actions CI (typecheck + build) |

## 4. Architecture Overview

The application is a **separate Next.js frontend** talking to an **Express + TypeScript backend** (`bechedaw-server`) that owns all marketplace data in **MongoDB** (via Mongoose) and all integrations (Stripe, Cloudinary, Gemini/Groq). The browser never calls the backend directly and never sees a JWT.

```mermaid
flowchart LR
    subgraph Browser["Browser"]
        UI["React UI (App Router)"]
    end

    subgraph Next["Next.js server (this repo)"]
        AUTH["/api/auth/[...all]<br/>same-origin auth proxy"]
        PROXY["/api/* route handlers<br/>(me, orders, uploads, admin…)"]
        RSC["Server Components<br/>+ lib/data loaders"]
    end

    subgraph Backend["bechedaw-server (Express 5 on Bun)"]
        BA["BetterAuth /api/auth/*"]
        API["/api/v1/* REST API<br/>(JWT-verified)"]
    end

    DB[("MongoDB<br/>marketplace + auth data")]
    STRIPE["Stripe Checkout<br/>(test mode)"]
    CLOUD["Cloudinary"]

    UI -- "session cookie (same-origin)" --> AUTH
    UI -- "fetch /api/*" --> PROXY
    UI -- "RSC payloads" --> RSC
    AUTH -- "forward" --> BA
    PROXY -- "cookie → JWT exchange,<br/>Authorization: Bearer" --> API
    RSC -- "cookie → JWT exchange" --> API
    BA --- DB
    API --- DB
    API -- "hosted checkout" --> STRIPE
    API -- "image uploads" --> CLOUD
```

How the pieces fit together:

- **Same-origin authentication proxy.** The browser sends every BetterAuth request to `/api/auth/*` on the Next.js origin. The catch-all route (`src/app/api/auth/[...all]/route.ts`) forwards it to the backend's real BetterAuth handler, rewriting same-backend redirects and forwarding `Set-Cookie` headers individually. The BetterAuth session cookie is therefore **host-only to the frontend origin**, where Next.js server code can read it.
- **JWT exchange happens server-side only.** `src/lib/api/server.ts` reads the session cookie via `cookies()`, exchanges it at the backend's `GET /api/auth/token` for a 15-minute JWT, and calls `/api/v1/*` with `Authorization: Bearer …`. The JWT never reaches browser JavaScript.
- **Server Components fetch trusted data.** Public pages (homepage, browse, listing detail, seller profiles) render through `src/lib/data/*` loaders that call the backend from the server; client components call the Next.js API proxies for mutations.
- **Backend authorization is authoritative.** The backend verifies each JWT against its JWKS and loads the marketplace profile (role, seller status, ban state) from the database on every request. Frontend role checks (route guards, UI gating) are a UX layer only — they never replace backend RBAC.
- **Payments are backend-driven.** The frontend only requests a checkout session and redirects to the Stripe-hosted URL it returns; amounts, webhooks and refunds are entirely backend-controlled.

## 5. Getting Started

### Prerequisites

- **Bun 1.4+** — [installation guide](https://bun.sh/docs/installation) (the pinned `packageManager` for this repo)
- **The Bechedaw backend** running locally (see [`../bechedaw-server`](../bechedaw-server) README) — the frontend proxies all API and auth traffic to it
- Optional for demo login: the backend's seeded demo accounts (see [Demo Accounts](#6-demo-accounts))

### Clone and install

```bash
git clone <repository-url>        # adjust to your fork/remote
cd bechedaw-client
bun install
```

### Configure environment variables

```bash
cp .env.example .env
```

Point the two origins at your running stack (defaults match a local setup):

```env
NEXT_PUBLIC_AUTH_URL=http://localhost:3000   # this app's public origin
NEXT_PUBLIC_API_URL=http://localhost:5000    # Express backend origin
```

See [Environment Variables](#7-environment-variables) for the full, verified list.

### Start the backend, then the frontend

```bash
# Terminal 1 — backend (separate repository)
cd ../bechedaw-server
bun run dev            # Express API on http://localhost:5000

# Terminal 2 — frontend (this repository)
bun run dev            # Next.js on http://localhost:3000
```

The backend must be running first: the sign-in flow, dashboards and every proxied API call depend on it.

### Local development URLs

| URL | What it is |
|-----|------------|
| `http://localhost:3000` | This Next.js app (landing page, marketplace, dashboards) |
| `http://localhost:3000/api/auth/*` | Same-origin BetterAuth proxy (browser-facing) |
| `http://localhost:3000/api/*` | Next.js API proxy routes (browser-facing) |
| `http://localhost:5000` | Express backend (browser does not call this directly) |
| `http://localhost:5000/api/health` | Backend health check |

## 6. Demo Accounts

> ⚠️ **DEVELOPMENT / DEMO ACCOUNTS ONLY.** These accounts exist for local development, demos and grading. **Never use them in production**, never reuse the demo password for a real account, and never enable the demo-login helper in a deployed environment.

All three accounts are created by the backend seed script `bechedaw-server/src/scripts/seed-demo-users.ts` (verified: each account is created through BetterAuth sign-up, then its marketplace profile is synced with the correct role and seller status):

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@bechedaw.com` | bechedaw123 |
| Seller | `seller@bechedaw.com` | bechedaw123 |
| Buyer | `buyer@bechedaw.com` | bechedaw123 |

**About the password.** All three accounts share a single demo password defined as the `DEMO_PASSWORD` constant in the backend seed script. The exact value is not hard-coded in this README: it lives in `bechedaw-server/src/scripts/seed-demo-users.ts` and, for the sign-in autofill panel, in this app's `DEMO_LOGIN_PASSWORD` environment variable. Do not guess it — read it from the seed script (or the dev environment where the demo panel is enabled).

> Note: the value `bechedaw123`, sometimes circulated for this project, **does not** satisfy the enforced password policy (8–128 characters with at least one uppercase **and** one lowercase letter) and cannot be the seeded password. Verify the real value before relying on these accounts.

### Seeding the demo accounts

```bash
cd ../bechedaw-server
bun run seed:demo           # creates admin/seller/buyer demo accounts (idempotent)
bun run seed:marketplace    # optional: demo categories, listings and orders for the seller dashboard
```

`seed:demo` is idempotent — existing accounts keep their passwords. Run it before `seed:marketplace`.

### Demo login helper (sign-in page autofill)

The sign-in page can show a one-click demo panel. It is **disabled by default** and only appears when **both** server-only variables are set in this app's environment:

- `DEMO_LOGIN_ENABLED=true` — feature switch
- `DEMO_LOGIN_PASSWORD=<shared demo password>` — must match the value the backend seed script used

When enabled, `GET /api/demo-accounts` (a server-only route) returns the three accounts and the password to the sign-in page, which autofills the form. The password is **never compiled into browser JavaScript** — it is read from a server-only environment variable at request time. When the endpoint is disabled (or unset), it answers `404` and the panel is hidden; normal email/password and Google sign-in are unaffected.

## 7. Environment Variables

Verified against `.env.example` and every read in `src/`. This app needs **no private third-party secrets** — Stripe, Cloudinary and AI keys belong to the backend (see the [backend README](../bechedaw-server/README.md) for its variables).

### This frontend (`bechedaw-client`)

| Variable | Scope | Required | Purpose |
|----------|-------|----------|---------|
| `NEXT_PUBLIC_AUTH_URL` | **Public** (inlined into the browser bundle as an SSR fallback) | Yes for SSR | This Next.js app's public origin, no trailing slash. The browser always sends BetterAuth requests to same-origin `/api/auth/*` (`window.location.origin` at runtime); this value is only the fallback when `window` is unavailable during server rendering. |
| `NEXT_PUBLIC_API_URL` | **Public** name, but used by **server-side** code | Yes | Express backend origin (no trailing slash). Used by `src/lib/api/server.ts` (JWT exchange + proxied API calls) and `src/lib/api/auth-proxy.ts` (auth forwarding). Not read by browser code — but because of its `NEXT_PUBLIC_` prefix it would be inlined if it ever were, so it must never carry a secret. |
| `API_URL` | **Private** (server-only, not in `.env.example`) | No | Server-side override for the backend origin, read **before** `NEXT_PUBLIC_API_URL` by both the auth proxy and the API bridge. Useful when deployments keep the real backend URL out of the public bundle. |
| `DEMO_LOGIN_ENABLED` | **Private** (server-only) | No | Set to `true` to enable the sign-in page's demo autofill panel (dev only — never in production). Absent/false keeps the endpoint answering `404`. |
| `DEMO_LOGIN_PASSWORD` | **Private** (server-only) | With demo panel | The seeded demo accounts' shared password, served only by `GET /api/demo-accounts` when the panel is enabled. Never bundled into client JavaScript. |
| `IMGBB_API_KEY` | Listed in `.env.example` as public | **Unused** | Present in the environment template but **not referenced by any current source code** — the listing image uploader uses the backend's Cloudinary flow (see [Image Uploads](#12-image-uploads)). Kept for compatibility; safe to leave empty. |

Usage verification summary:

- `NEXT_PUBLIC_AUTH_URL` → `src/lib/auth-client.ts` (SSR fallback only).
- `NEXT_PUBLIC_API_URL` / `API_URL` → `src/lib/api/auth-proxy.ts` (auth upstream) and `src/lib/api/server.ts` (API bridge).
- `DEMO_LOGIN_ENABLED` / `DEMO_LOGIN_PASSWORD` → `src/app/api/demo-accounts/route.ts`.
- `IMGBB_API_KEY` → no source references found.

### Backend variables (not set here)

The Express backend owns every private credential: MongoDB connection, `BETTER_AUTH_SECRET`, JWT issuer/audience/JWKS URL, Google OAuth client credentials, Stripe test keys and webhook secret, Cloudinary keys, and Gemini/Groq API keys. The frontend only needs the backend's **origin** (`NEXT_PUBLIC_API_URL` / `API_URL`) to reach them. See the [backend README](../bechedaw-server/README.md) for the complete validated list.

## 8. Authentication and Authorization

### BetterAuth integration

- The browser-side client is `createAuthClient` from `better-auth/react` (`src/lib/auth-client.ts`), pointed at **same-origin** `/api/auth/*` with `credentials: "include"`, plus the `inferAdditionalFields` plugin declaring the backend's non-input `role` user field.
- The Next.js catch-all proxy (`/api/auth/[...all]`) forwards every auth request (GET/POST/PUT/PATCH/DELETE/OPTIONS/HEAD) to the backend's BetterAuth handler, preserving the raw body, forwarding `Set-Cookie` headers individually, stripping hop-by-hop headers, and rewriting only same-backend absolute redirects (external redirects such as Google OAuth pass through untouched). It also refuses to proxy to its own origin, preventing redirect loops.

### Email/password authentication

- Sign-up and sign-in go through `authClient.signUp.email` / `signIn.email` via the `AuthProvider` (`src/components/auth-provider.tsx`), which normalises BetterAuth error codes into user-safe messages (unknown user, wrong password, password policy, network failures).
- The client mirrors the server password policy in `src/lib/auth.ts` (8–128 characters, at least one uppercase and one lowercase letter) for instant feedback; the backend remains the authority and rejects non-compliant passwords server-side.
- A signup **intent** (`"buy"` \| `"sell"`) chooses the post-signup destination (buyer dashboard or become-a-seller flow). It is **not** a role: the server always creates `role: "user"`, `sellerStatus: "none"`, and `resolvePostSignupDestination` blocks open redirects and cross-role dashboard traversal.

### Google authentication

- `signInWithGoogle` calls BetterAuth's social sign-in through the same proxy; it activates automatically once the backend has `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` configured.
- OAuth callback errors (`?error=…`) are mapped to friendly, user-safe messages (`oauthCallbackErrorMessage` in `src/lib/auth.ts`); the raw provider description is never shown.

### Session handling

- The BetterAuth session lives in a cookie on the **frontend origin** (thanks to the same-origin proxy) and is read by `authClient.useSession()` for instant UI state.
- On top of the session, `AuthProvider` fetches the **authoritative marketplace profile** from `GET /api/me` (which proxies the backend's `/api/v1/me`). Role, seller status and avatar always come from that profile — a stale BetterAuth session role is never trusted as a fallback.
- `refreshAuthenticatedProfile` re-fetches the profile and session together after avatar/name changes so the UI never shows a pre-update state.

### Backend JWT exchange through protected server-side proxies

- `src/lib/api/server.ts` reads all cookies via `cookies()`, exchanges them at the backend's `GET /api/auth/token` for a short-lived (15-minute) BetterAuth JWT, and attaches `Authorization: Bearer <token>` to every `/api/v1/*` request it makes.
- This happens **only** in Server Components and Route Handlers — the token is never sent to the browser, and browser code has no way to obtain one.
- If the exchange fails (expired session), proxies return the backend-shaped `401 UNAUTHENTICATED` response; network failures become `502 NETWORK_ERROR`.

### User, seller, and admin access

- **Server-side gate:** `src/app/(dashboard)/layout.tsx` resolves the caller through `/api/v1/me` before any dashboard HTML renders; unauthenticated visitors are redirected to `/signin`. Transient backend failures deliberately fall through to the client guard instead of redirect-looping.
- **Client-side gate:** `DashboardAccessGuard` keeps each role inside its own dashboard section, sends cross-role access to the `/unauthorized` (403) page, and fences pending/rejected seller applicants to the application-status page at `/dashboard/seller`.
- These layers are **UX only** — the backend verifies the JWT, loads the marketplace profile, and enforces RBAC (`authorize(role)`, `requireApprovedSeller`) on every API call. Frontend checks never grant access the backend would deny.

### Seller application and approval experience

1. The buyer opens `/dashboard/buyer/become-seller` (or the public `/apply-seller` explainer) and submits the multi-step application: business name, description, phone, city, introduction and motivation (`src/lib/seller-application-form.ts`), plus an optional private verification document (PDF/JPEG/PNG) uploaded as raw binary through `/api/sellers/me/application/document`.
2. Submission sets the profile to `sellerStatus: "pending"`; the applicant sees a dedicated status page and is fenced out of seller routes.
3. After admin approval (backend-side), the profile becomes `role: "seller"`, `sellerStatus: "approved"`, with the approved business name/description copied onto it. The frontend picks this up via the profile refresh, unlocking the seller dashboard, listing creation and fulfilment actions.
4. Rejected applicants see the rejection reason and can edit and resubmit their application.

## 9. Application Structure

```
bechedaw-client/
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Root layout: fonts, AuthProvider, WishlistProvider, Toaster, AppShell
│   │   ├── globals.css            # Tailwind v4 @theme — brand palette, fonts, component classes
│   │   ├── error.tsx / not-found.tsx
│   │   ├── (public)/              # Public marketplace route group
│   │   ├── (dashboard)/           # Role-gated dashboards (buyer / seller / admin)
│   │   ├── api/                   # Next.js server routes proxying the Express API
│   │   └── unauthorized/          # 403 fallback page
│   ├── components/
│   │   ├── ui/                    # Shared shadcn/ui-style primitives (60+ components)
│   │   ├── dashboard/             # Dashboard feature components (shells, managers, guards, charts)
│   │   ├── checkout/              # Checkout header
│   │   ├── ai-assistant/          # Assistant widget, messages, product cards
│   │   └── *.tsx                  # Site-level components (navbar, hero, listing card, providers…)
│   ├── hooks/                     # use-mobile, use-highlighted-code
│   ├── lib/
│   │   ├── api/                   # Typed API layer (below)
│   │   ├── data/                  # Server-side data loaders for public pages
│   │   ├── auth-client.ts         # BetterAuth browser client (same-origin)
│   │   ├── auth.ts                # Password policy mirror, signup intents, OAuth error mapping
│   │   ├── auth-profile.ts        # Marketplace profile fetch/refresh + AppUser resolution
│   │   ├── avatar.ts              # Avatar upload validation helpers
│   │   ├── types.ts               # Shared domain types (AppUser, UserRole, SellerStatus…)
│   │   ├── navigation.ts          # Role → dashboard home mapping
│   │   ├── conditions.ts / locations.ts / browse-search.ts / get-category-counts.ts
│   │   └── utils.ts               # cn() and helpers
│   └── (no src/types directory — types live in src/lib/types.ts)
├── public/                        # Category images, listing placeholders, hero artwork, SVGs
├── .env.example
├── next.config.ts                 # React Compiler, image remote patterns, seller-profile redirect
├── components.json                # shadcn/ui configuration (base-nova style)
└── package.json
```

### `src/lib/api/` — the typed API layer

| Module | Responsibility |
|--------|----------------|
| `types.ts` | Mirrors the backend response envelope (`ApiSuccess` / `ApiError`). |
| `server.ts` | Server-only bridge: cookie → JWT exchange, `backendRequest`/`backendFetch`, raw binary proxy for document downloads. |
| `auth-proxy.ts` | Same-origin `/api/auth/*` forwarding logic. |
| `buyer.ts`, `orders.ts`, `seller.ts`, `seller-application.ts`, `seller-document.ts`, `admin.ts`, `public-seller.ts`, `notifications.ts`, `avatar.ts`, `ai.ts` | Domain-specific typed clients and DTOs for each backend area. |

### `src/app/api/` — proxy route groups

- `/api/auth/[...all]` — BetterAuth same-origin proxy.
- `/api/me`, `/api/categories`, `/api/listings/*`, `/api/sellers/*`, `/api/reviews/*`, `/api/orders/*`, `/api/wishlist/*`, `/api/notifications/*`, `/api/uploads/*`, `/api/ai/assistant` — marketplace proxies mirroring backend `/api/v1/*` paths.
- `/api/admin/*` — admin-only proxies (overview, users, listings, categories, orders, payments, reviews, sellers, seller-applications, uploads).
- `/api/demo-accounts` — dev-only demo-login helper (404 unless enabled).

## 10. Pages and Dashboard Organization

All routes verified in `src/app`. Route groups: `(public)` for the marketplace experience, `(dashboard)` for authenticated dashboards.

### Public marketplace pages (`src/app/(public)`)

| Route | Page |
|-------|------|
| `/` | Landing page — hero with search, featured listings, category sections, how-it-works, start-selling CTA |
| `/browse` | Marketplace browse with filters, search, sorting and pagination |
| `/categories` | Category discovery |
| `/listing/[id]` | Listing detail — gallery, seller card, reviews, wishlist and order actions |
| `/listing/create` | Create-listing flow (approved sellers; auth-gated layout) |
| `/seller/[sellerId]` | Public seller profile with active listings |
| `/checkout/[orderId]` | Order review → Stripe Checkout hand-off |
| `/checkout/success` · `/checkout/cancel` | Stripe return pages |
| `/signin` · `/signup` | Authentication pages (incl. demo panel when enabled) |
| `/apply-seller` | Public become-a-seller explainer |
| `/ai-assistant` | Full-page AI shopping assistant |
| `/about` · `/contact` · `/privacy` · `/terms` | Static/info pages |

### Buyer dashboard (`/dashboard/buyer/*`)

| Route | Page |
|-------|------|
| `/dashboard/buyer` | Buyer overview (orders summary, wishlist shortcut) |
| `/dashboard/buyer/orders` · `/orders/[id]` | Order history, order detail with receipt, cancel / confirm-delivery actions |
| `/dashboard/buyer/wishlist` | Saved listings |
| `/dashboard/buyer/reviews` | Submitted reviews + orders eligible for review |
| `/dashboard/buyer/become-seller` | Seller application wizard (status-aware) |
| `/dashboard/buyer/settings` | Profile settings (name, contact, preferences, avatar) |

### Seller dashboard (`/dashboard/seller/*` — approved sellers)

| Route | Page |
|-------|------|
| `/dashboard/seller` | Seller overview — KPIs, sales overview chart, application-status gate for pending/rejected applicants |
| `/dashboard/seller/listings` · `/listings/[id]` · `/listings/[id]/edit` | Listing management (create via `/listing/create`, edit, delete) |
| `/dashboard/seller/orders` | Order fulfilment (confirm, ship) |
| `/dashboard/seller/purchases` | Items the seller has bought as a buyer |
| `/dashboard/seller/settings` | Seller profile and business settings (avatar, business fields) |

`/dashboard/seller/profile` redirects to `/dashboard/seller/settings` (configured in `next.config.ts`).

### Admin dashboard (`/dashboard/admin/*`)

| Route | Page |
|-------|------|
| `/dashboard/admin` | Platform overview — user/listing/order/payment stats, revenue, activity chart |
| `/dashboard/admin/users` | User management (ban, role, seller suspension, per-user orders) |
| `/dashboard/admin/listings` | Listing moderation (approve, reject, feature, remove) |
| `/dashboard/admin/categories` | Category CRUD with image upload and active toggle |
| `/dashboard/admin/orders` | Order inspection with filters |
| `/dashboard/admin/payments` | Payment inspection, manual-review queue, refund initiation |
| `/dashboard/admin/reviews` | Review moderation (delete with reason) |
| `/dashboard/admin/sellers` | Seller directory and detail inspection |
| `/dashboard/admin/seller-applications` | Application review, document download, approve/reject |
| `/dashboard/admin/settings` | Admin profile settings |

## 11. API Integration

### How the frontend talks to the backend

1. **Browser → Next.js.** Client components never call the Express backend. They call same-origin Next.js routes (`/api/*`) using typed wrappers in `src/lib/api/*`.
2. **Next.js → Express.** Each route handler uses `backendRequest` / `backendFetch` from `src/lib/api/server.ts`, which exchanges the BetterAuth session cookie for a backend JWT and forwards the request with `Authorization: Bearer <token>`. Public reads required during server rendering go through `src/lib/data/*` loaders using the same bridge.
3. **Auth traffic.** `/api/auth/*` requests are forwarded byte-for-byte by the auth proxy (no JWT involved — the session cookie rides along).

### Why Next.js API proxy routes exist

- **Secret-free browser.** The browser never sees the backend origin's auth machinery, JWTs, or provider credentials; the cookie-to-JWT exchange happens server-side.
- **Cookie scoping.** BetterAuth cookies stay on the frontend origin, so server proxies can read them and the backend can issue auth redirects that resolve to the frontend origin.
- **Consistent envelopes.** Proxies return the backend's `{ success, message, data, meta }` envelope unchanged (mirrored by `src/lib/api/types.ts`), preserving upstream status codes.

### Error and response handling

- Typed clients return `{ status, body }` (or the envelope) and normalize absent bodies into safe fallback errors (`UNKNOWN_ERROR`, `UNEXPECTED_RESPONSE`).
- The server bridge maps failures to stable codes: `401 UNAUTHENTICATED` (session expired), `502 NETWORK_ERROR` (backend unreachable), `UPSTREAM_ERROR` (unexpected non-envelope response).
- Backend error codes are surfaced to UI affordances — e.g. `CONFLICT` for duplicate wishlist/review actions, `RATE_LIMITED` for the AI assistant, `PROVIDER_ERROR` for upload/AI outages — with toasts and inline states rather than raw dumps.
- Raw binary responses (admin verification-document downloads) are streamed through `backendRawResponse`, forwarding only safe headers.

For the complete endpoint reference, see the [backend README](../bechedaw-server/README.md); `src/lib/api/seller.ts` also documents its endpoints inline.

## 12. Image Uploads

All marketplace images are stored in **Cloudinary** by the backend; the frontend never holds Cloudinary credentials.

### Listing images

1. On the create/edit listing pages, the seller picks a local image; the client converts it to a base64 data URL and validates type/size before upload (`src/lib/api/seller.ts` → `uploadListingImage`).
2. The data URL is posted to the Next.js proxy `POST /api/uploads/listings`, which forwards it to the backend's `POST /api/v1/uploads/listings` with the seller's JWT.
3. The backend validates the image (MIME, canonical base64, decoded size, file signature) and uploads it to Cloudinary's `bechedaw/listings` folder, returning `{ secure_url, public_id }`. Those URLs are what the listing submission payload carries.

### Avatars

- `POST /api/uploads/avatar` (any authenticated user) and the legacy `POST /api/uploads/avatars` alias (approved sellers) follow the same base64 → proxy → backend → Cloudinary (`bechedaw/avatars`) flow (`src/lib/api/avatar.ts`, `AvatarUploader` component).
- The returned Cloudinary URL is persisted via the profile update endpoints; profile forms only accept URLs produced by this upload flow or an empty value to reset.

### Category images (admin)

- `POST /api/admin/uploads/categories` proxies to the backend's admin-only category upload endpoint (`bechedaw/categories` folder); the admin category manager then saves the returned `secure_url` with the category create/update payload.

### Display

- `next/image` is configured (`next.config.ts`) to allow remote images from `res.cloudinary.com` only; local placeholders (category art, `listing-placeholder.svg`, `avatar-demo.svg`) are served from `public/`.

> `IMGBB_API_KEY` in `.env.example` is **not used** by the current implementation — see [Environment Variables](#7-environment-variables).

## 13. UI Design System

### Brand palette

Defined once as Tailwind v4 CSS variables in `src/app/globals.css` (`@theme`) and consumed as utility classes (`bg-primary`, `text-muted-foreground`, …) throughout the app:

| Token | Value | Role |
|-------|-------|------|
| `--color-burgundy` | `#702D3C` | Primary brand color (buttons, accents, ring) |
| `--color-peach` | `#E9A18C` | Secondary accent |
| `--color-warm-ivory` | `#FFF4EF` | Page background (`--color-background`) |
| `--color-charcoal` | `#292326` | Foreground text |
| `--color-destructive` | `#b3261e` | Destructive actions |
| — | `color-mix` derivatives | Muted, border and input tokens derived from burgundy/charcoal |

### Typography & styling approach

- **Fonts:** Geist Sans and Geist Mono via `next/font/google`, exposed as `--font-sans` / `--font-mono`.
- **Tailwind CSS v4** with the CSS-first configuration (no `tailwind.config.js`); custom component classes (e.g. `.btn-primary`) are defined alongside the theme in `globals.css`.
- **shadcn/ui-style component library** (`components.json`: `base-nova` style, neutral base color, CSS variables, Lucide icons) — 60+ primitives in `src/components/ui` (buttons, dialogs, tables, toasts, sidebar, charts, etc.) composed into feature components rather than ad-hoc styling.
- **Motion design:** the `motion` library powers `MotionReveal` scroll reveals and micro-interactions; the AI assistant has dedicated markdown, message and product-card components.

### Responsive design

- Layouts are built with Tailwind responsive utilities and the shared `AppShell` (navbar + footer); dashboards use collapsible sidebar shells (`seller-shell`, `admin-shell`, `buyer-shell`) with a `use-mobile` hook for mobile-aware behaviour.
- Code blocks are highlighted server-side with `shiki` (`src/lib/highlighter.tsx`).

## 14. Available Scripts

All commands run with Bun (the repo pins `packageManager: bun@1.4.0`). Verified against `package.json`:

| Script | Command | What it does |
|--------|---------|--------------|
| `dev` | `next dev` | Starts the development server (Next.js 16 runs Turbopack by default) at `http://localhost:3000`. |
| `build` | `next build` | Produces the production build (also executed by CI). |
| `start` | `next start` | Serves the production build. |
| `lint` | `eslint` | Runs ESLint (`eslint-config-next`). |
| *(typecheck)* | `bunx tsc --noEmit` | TypeScript strict typecheck — not a package script, but the exact command the CI workflow runs. |

CI (`.github/workflows/ci.yml`) installs with `bun install --frozen-lockfile`, then runs `bunx tsc --noEmit` and `bun run build` on pushes/PRs to `main`.

## 15. Deployment

The repository is configured for **Vercel** (`.vercel/project.json`, project `bechedaw-client`) — standard Next.js deployment: `bun run build` output served by Vercel, no custom server required.

### Production environment variables

| Variable | Requirement |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | **Required.** The deployed backend's public HTTPS origin (e.g. `https://<backend-domain>`). Every proxied request depends on it. |
| `NEXT_PUBLIC_AUTH_URL` | The deployed frontend's own public origin; used as the SSR fallback for the auth client. |
| `API_URL` | Optional private override for the backend origin (preferred when you don't want the backend URL inlined client-side). |
| `DEMO_LOGIN_ENABLED` / `DEMO_LOGIN_PASSWORD` | **Leave unset in production.** The demo panel is disabled unless both are set. |
| `IMGBB_API_KEY` | Unused by current code — can be omitted. |

### Relationship with the deployed backend

The frontend and backend deploy independently but must agree on origins:

1. The backend's `CLIENT_ORIGINS` must include the deployed frontend origin (CORS).
2. The backend's `BETTER_AUTH_URL` must be the **frontend origin** — the deployed Next.js app proxies `/api/auth/*` same-origin, so BetterAuth callbacks and cookies resolve there.
3. Stripe's `STRIPE_SUCCESS_URL` / `STRIPE_CANCEL_URL` must point at the deployed frontend's `/checkout/success` and `/checkout/cancel` pages, and Stripe's webhook endpoint points at the **backend** origin (`/api/v1/webhooks/stripe`).
4. `next.config.ts` restricts `next/image` remote sources to `res.cloudinary.com` — the backend's upload domain must match.

### Verification after deploy

- Sign in with a real account (session cookie set on the frontend origin; `/api/me` returns the profile).
- Load `/browse` and a listing detail page (server-side data loaders reach the backend).
- Complete a Stripe test checkout and confirm the `/checkout/success` return page shows the paid order.
- `/unauthorized` renders when a signed-in user opens another role's dashboard section.

## 16. Related Documentation

Product and architecture documentation lives in [`../project-docs`](../project-docs):

| Document | Covers |
|----------|--------|
| [`00-PROJECT-OVERVIEW.md`](../project-docs/00-PROJECT-OVERVIEW.md) | Product goals and scope for Bechedaw.com |
| [`01-SRS.md`](../project-docs/01-SRS.md) | Software requirements specification |
| [`02-ARCHITECTURE.md`](../project-docs/02-ARCHITECTURE.md) | System architecture (frontend, backend, proxying, data flow) |
| [`03-DATABASE-DESIGN.md`](../project-docs/03-DATABASE-DESIGN.md) | MongoDB collections, schemas and indexes |
| [`04-API-DOCUMENTATION.md`](../project-docs/04-API-DOCUMENTATION.md) | Backend endpoint reference |
| [`05-AUTHENTICATION-RBAC.md`](../project-docs/05-AUTHENTICATION-RBAC.md) | BetterAuth integration, JWT flow, roles and seller approval |
| [`06-PAYMENT-FLOW.md`](../project-docs/06-PAYMENT-FLOW.md) | Stripe checkout, webhooks and refund lifecycle |
| [`07-AI-ASSISTANT.md`](../project-docs/07-AI-ASSISTANT.md) | AI assistant design and guardrails |
| [`08-UI-UX-PLAN.md`](../project-docs/08-UI-UX-PLAN.md) | Page map, screens and design system plan |
| [`10-TESTING-DEPLOYMENT.md`](../project-docs/10-TESTING-DEPLOYMENT.md) | Testing strategy and deployment notes |
| [`11-DECISIONS-AND-OPEN-QUESTIONS.md`](../project-docs/11-DECISIONS-AND-OPEN-QUESTIONS.md) | Engineering decisions log |
| [`12-FINAL-AUDIT-REPORT.md`](../project-docs/12-FINAL-AUDIT-REPORT.md) | Final implementation audit |

The backend's own README — [`../bechedaw-server/README.md`](../bechedaw-server/README.md) — documents its architecture, the complete API reference, environment variables, Stripe integration and deployment setup.
