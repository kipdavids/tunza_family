# Tunza Family Video Platform

**Complete site & product documentation**

> A household video platform where parents curate exactly what kids can watch, kids get a calm feed with no algorithm, and the whole family shares one library. This document describes the site as implemented in the source tree, top to bottom: every route, screen, feature, API endpoint, database table, service, and known quirk.

- **Live production:** https://tunza-topaz.vercel.app/
- **Repository:** https://github.com/kipdavids/tunza_family
- **Stack:** Vue 3 + Vite + Pinia + Tailwind CSS v4 (frontend) · Express (API) · libSQL / SQLite / Turso (database) · Vercel (hosting)
- **Default adult PIN in seeded data:** `1234`

---

## Table of contents

1. [What Tunza is](#1-what-tunza-is)
2. [Product pillars](#2-product-pillars)
3. [People and roles](#3-people-and-roles)
4. [The core mental model](#4-the-core-mental-model)
5. [System architecture](#5-system-architecture)
6. [Tech stack](#6-tech-stack)
7. [Repository map](#7-repository-map)
8. [Route-by-route tour](#8-route-by-route-tour)
9. [Video players](#9-video-players)
10. [Toddler Screen Lock](#10-toddler-screen-lock)
11. [Parental controls and approval flows](#11-parental-controls-and-approval-flows)
12. [PWA and installability](#12-pwa-and-installability)
13. [Share-to-Tunza flows](#13-share-to-tunza-flows)
14. [Desktop browser extension](#14-desktop-browser-extension)
15. [Curator dashboard](#15-curator-dashboard)
16. [Kid experience](#16-kid-experience)
17. [Adult Watch Mode](#17-adult-watch-mode)
18. [Public share links](#18-public-share-links)
19. [Channel Safety Check](#19-channel-safety-check)
20. [Plans, billing and M-Pesa](#20-plans-billing-and-m-pesa)
21. [Admin / Superadmin board](#21-admin--superadmin-board)
22. [Database schema](#22-database-schema)
23. [API reference](#23-api-reference)
24. [Themes and design system](#24-themes-and-design-system)
25. [Modern Web Guidance practices used](#25-modern-web-guidance-practices-used)
26. [Security, privacy and compliance notes](#26-security-privacy-and-compliance-notes)
27. [Deployment and operations](#27-deployment-and-operations)
28. [Local development](#28-local-development)
29. [Known quirks, stale artifacts and limitations](#29-known-quirks-stale-artifacts-and-limitations)
30. [File-by-file inventory](#30-file-by-file-inventory)
31. [Glossary](#31-glossary)
32. [Prelaunch multi-household accounts and sessions](#32-prelaunch-multi-household-accounts-and-sessions)

---

## 1. What Tunza is

Tunza is a child-safe, parent-curated video platform built for a household with children from **8 months to 15 years old** plus adults. It replaces the open YouTube app with a closed library: an adult adds a video once, tags it, assigns it to one or more pools (playlists), and a child sees only that. There is no algorithmic recommendation, no Shorts feed, no comments, and no open search into the wider internet.

The product has three faces:

| Face | Who uses it | What it is |
|---|---|---|
| **Entry / kid login** (`/`) | Everyone | "Who is using Tunza?" Kid or Parent. Kids log in with a username + password; parents sign in with an account or a PIN. |
| **Curator dashboard** (`/curator`) | Parents / guardians | The full library manager: videos, pools, categories, profiles, billing, settings, extension tokens. |
| **Kid stream** (`/kid`) + **Watch Mode** (`/adult`) | Children / adults | A light, minimal feed and player with a toddler screen lock; adults get a richer watch surface. |

A public marketing site (`/about`, `/pricing`, `/simulation`, `/safe`, `/share`, `/watch`) surrounds the app.

---

## 2. Product pillars

1. **Curated, not recommended.** The only videos a child can see are the ones a parent put in a pool assigned to that child's profile.
2. **Per-child isolation.** Every profile has its own pools, age band, and feed. Younger siblings do not inherit an older child's library.
3. **Frictionless adding.** A parent can add a video from the web app, the desktop browser extension, the Android share sheet ("Share → Tunza"), or an iOS Shortcut.
4. **Age-appropriate surfaces.** Age bands (`0-4`, `5-8`, `9-12`, `13+`) change the category labels, empty-state copy and fallback pool.
5. **Toddler-proofing.** A screen lock arms after a configurable idle period during playback, so an 8-month-old cannot accidentally exit or change videos.
6. **Multi-platform playback.** YouTube, Vimeo, TikTok, Facebook and generic links are recognized through a provider abstraction (embed-only; nothing is downloaded).
7. **Household account model.** One account ("household"), many profiles (adults and children), shared and personal pools.
8. **Commercializable later.** Plans, trials, M-Pesa billing, invoices and an admin board exist so the household product can become a subscription product for other Kenyan families.

---

## 3. People and roles

| Role | Where it lives | Can do |
|---|---|---|
| **Account owner** (`users` row, `is_admin`) | `/auth` → `/curator` | Everything in the household; admin board if flagged. |
| **Primary owner** (adult profile, `role='primary_owner'`) | Profile picker / Curator | Manage the household. Cannot be deleted. |
| **Secondary guardian** (adult profile) | Curator → Profiles | Co-parent, nanny, grandparent, tutor. PIN-protected. |
| **Child profile** (`type='child'`) | Kid login / Kid stream | Watch only. Never writes to pools. Can ask a parent for help. |
| **Dormant child** (`status='dormant_locked'`) | Hidden from kid lists | Locked because a free account has more than one child profile, or suspended. |
| **Superadmin** (`users.is_admin=1` or `ADMIN_SECRET`) | `/admin` | Global metrics, account overrides, transactions, churn. |
| **Guest** (no account) | `/watch?s=token`, `/share` | Watch a shared Tunza link; create a 1-hour guest link. |

---

## 4. The core mental model

```
Account (household)
 ├── Users[]              parent logins (phone/email + password, Google)
 ├── Profiles[]           Netflix-style identities
 │    ├── adult (PIN)     primary_owner | secondary_guardian
 │    └── child (age)     username + password, age_band, assigned pools
 ├── Pools[]              playlists (shared, personal, or age-band)
 │    └── Profile-Pool    many-to-many assignment
 ├── Videos[]             one library entry per video
 │    └── Video-Pool      many-to-many: one video can live in several pools
 ├── Categories[]         reusable curation tags
 ├── Subscriptions       plan, trial, period, cancellation
 ├── Invoices / M-Pesa    money trail
 └── API tokens           extension / shortcut access
```

Key invariants implemented in the code:

- A video is stored **once** and attached to pools through `video_pools`.
- A profile's feed is the **union** of its assigned pools' videos, de-duplicated by video id.
- Children never write to pools; all curation is adult-side.
- Adult access requires a PIN; child access requires a child password (or a parent approval request).

---

## 5. System architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Browser / PWA / Extension                                               │
│                                                                         │
│  Vue 3 SPA (src/)                                                       │
│   ├─ vue-router (hash history: /#/curator, /#/kid …)                    │
│   ├─ Pinia stores (auth, videos, pools)                                 │
│   ├─ services/api.js  ── fetch + x-account-id / x-profile-id headers    │
│   └─ services/providers (YouTube, Vimeo, TikTok, Facebook, generic)     │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │  /api/*   (or /tunza/api/* on cPanel)
┌───────────────────────────────▼─────────────────────────────────────────┐
│ Express API (server/server.js)                                          │
│  routes: auth profiles videos pools categories metadata plans mpesa    │
│          share billing admin account safety tokens                     │
│  services: mpesa (Daraja STK), safetyAnalyzer                           │
│  lib: facebook (og: metadata)                                           │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │  @libsql/client
┌───────────────────────────────▼─────────────────────────────────────────┐
│ Database                                                               │
│  Local: SQLite file  server/tunza.db                                    │
│  Cloud: Turso (libsql://…) via DATABASE_URL + TURSO_AUTH_TOKEN          │
└─────────────────────────────────────────────────────────────────────────┘

Hosting
  Vercel:  dist/ static build + api/[...path].js serverless function
  cPanel:  public_html/tunza (static) + .htaccess reverse proxy → Node on :4100
```

The API is **dual-mounted**: every route exists at both `/api/...` and `/tunza/api/...` so the same server works at a domain root or a subfolder.

---

## 6. Tech stack

**Frontend**

| Dependency | Version | Role |
|---|---|---|
| `vue` | ^3.5.13 | UI framework (Composition API, `<script setup>`) |
| `vue-router` | ^4.5.0 | Routing, hash history |
| `pinia` | ^2.3.1 | State stores |
| `tailwindcss` + `@tailwindcss/vite` | ^4.0.9 | Utility CSS (v4, no config file; `@import "tailwindcss"`) |
| `lucide-vue-next` | ^0.475.0 | Icon components |
| `firebase` | ^12.19.0 | Optional Google sign-in |

**Backend**

| Dependency | Version | Role |
|---|---|---|
| `express` | ^4.21.2 | HTTP API |
| `@libsql/client` | ^0.17.2 | SQLite locally / Turso in the cloud |
| `bcryptjs` | ^3.0.3 | Password and PIN hashing |
| `cors` | ^2.8.5 | Cross-origin access (extension, subpaths) |
| `dotenv` | ^16.4.7 | `.env` loading |
| `jsonwebtoken` | ^9.0.2 | Listed, but no JWT is issued or verified in the current code |

**Build / dev**

- Vite 6 with `@vitejs/plugin-vue`, `@vitejs/plugin-basic-ssl` (HTTPS dev server), Tailwind v4 plugin.
- Vite runs on **port 4322** with `strictPort`, proxying `/api` and `/tunza/api` to `http://127.0.0.1:4100`.
- Express runs on **port 4100** by default.

**Hosting**

- **Vercel** (production): `vercel.json` builds with `npm run build` to `dist/`, rewrites `/api/(.*)` to the serverless function `api/[...path]`, and everything else to `index.html`.
- **cPanel / DirectAdmin** (alternative): static frontend in `public_html/tunza` + Node backend on port 4100, proxied by `.htaccess`.
- **Turso** cloud SQLite for the production database.

---

## 7. Repository map

> The tree was cleaned for public release after this guide was first written: local databases, `.env`, zip packages, generated `server/public` output and the MWG demo files were removed from the repository, docs moved to `docs/`, and maintenance scripts to `scripts/`. See `README.md` for the current top-level layout.

```
tunza/
├── api/
│   └── [...path].js            Vercel serverless entry: wraps the Express app
├── src/
│   ├── main.js                app bootstrap, view transitions, service worker
│   ├── App.vue                <router-view> shell
│   ├── router/index.js        all routes + share-target normalization
│   ├── views/                 14 page-level views
│   ├── components/            17 reusable components
│   ├── stores/                authStore, videoStore, poolStore
│   ├── services/              api client, firebase, mwg helpers, providers/
│   └── styles/main.css        Tailwind import + 6 theme palettes
├── server/
│   ├── server.js              Express app, mounts every router twice
│   ├── db.js                  schema, migrations, seeds (815 lines)
│   ├── seed.js                household demo seed
│   ├── purge.js               wipe + baseline reseed
│   ├── purge-all.cjs          lighter data purge
│   ├── routes/                13 routers
│   ├── services/              mpesa.js, safetyAnalyzer.js
│   ├── lib/facebook.js        Facebook URL + og: metadata helpers
│   ├── public/                packaged frontend copy (cPanel build)
│   └── tunza.db               local SQLite database
├── public/
│   ├── sw.js                  service worker (v3)
│   ├── manifest.webmanifest   main PWA manifest + share target
│   ├── manifest-kids.webmanifest  kid-branded manifest
│   └── icon-192/512, icon-kids-192/512
├── extension/                 Chrome MV3 "Send to Tunza" + ad skipper
├── examples/                  one Modern Web Guidance demo page
├── index.html                 SPA shell (fonts, icons, skip link, theme pre-paint)
├── vite.config.js             HTTPS dev server :4322, API proxy
├── vercel.json                build + rewrites
├── package.json               scripts and dependencies
├── .htaccess                  cPanel SPA + API proxy rules
├── server.cjs                 standalone static server for the MWG demo gallery
├── start.cjs                  spawns backend + Vite together
├── package_build.cjs          builds cPanel zip artifacts
├── tunza-specs.md             original product spec / build prompt
├── README.md                  (stale) MWG example-gallery readme
├── MWG-UPGRADES.md            notes on the marketing homepage refactor
├── OPTION_B_SIMPLE.md         ­3-step cPanel deployment guide
├── DEPLOYMENT.md              full cPanel / Vercel deployment guide
├── Tunza_Product_Presentation.html / .pdf   marketing deck
└── tunza_cpanel_build.zip, tunza_backend.zip, tunza_public_html.zip
```

---

## 8. Route-by-route tour

Router: `createWebHashHistory` (`/#/…`), defined in `src/router/index.js`. Unknown paths redirect to `/`. Route changes use the View Transitions API when supported (see §25).

| Path | Name | Component | What you see |
|---|---|---|---|
| `/` | entry | `KidsAppView` | "Who is using Tunza?" Kid / Parent entry screen |
| `/about` (alias `/welcome`) | landing | `LandingView` | Marketing homepage: hero, problem, why, how, compare, pricing, FAQ |
| `/pricing` | pricing | `PricingView` | Three tiers, annual/monthly toggle, M-Pesa banner, FAQ |
| `/simulation` | simulation | `SimulationView` | Animated parent-curation → kid-playback walkthrough |
| `/demo` | — | redirect | → `/simulation` |
| `/auth`, `/login`, `/register` | auth | `AuthView` | Register / sign-in card |
| `/signup` | — | redirect | → `/register` |
| `/admin` | admin-dashboard | `AdminDashboardView` | Superadmin metrics, households, transactions, churn |
| `/share` | share-tool | `ShareToolView` | YouTube → clean Tunza link generator |
| `/watch` | watch-shared | `WatchSharedView` | Public safe player for a shared link |
| `/s/:token` | — | redirect | → `/watch?s=:token` |
| `/safe` | safe-grader | `SafeView` | YouTube channel safety & appropriateness grader |
| `/kids` | kids-app | `KidsAppView` | Same entry, but with the kid-branded manifest |
| `/profiles` | profile-picker | `ProfilePickerView` | "Who is watching?" profile grid |
| `/app` | — | redirect | → `/profiles` |
| `/curator` | curator | `CuratorView` | The parent dashboard |
| `/kid` | kid-mode | `KidModeView` | The child's curated feed |
| `/adult` | adult-mode | `AdultWatchView` | TunzaWatch: adult watch surface |
| `/share-handler` | share-handler | `ShareHandlerView` | Incoming OS share intent → categorize → save |
| `/:pathMatch(.*)*` | — | redirect | → `/` |

### 8.1 `/` — Entry screen (`KidsAppView`)

The first thing a family sees. Two large choices: **Kid** and **Parent**.

- **Kid side:** lists child profiles (name, avatar, age band, username). Tapping one opens a password modal. On success the child is trusted locally (`tunza_kids_profile_id` + `tunza_kids_pin_rev_<id>`) and routed to `/kid`.
  - "Forgot password? Ask parent" creates a `kid_login_requests` row and polls it every 4 s; when a parent approves, the child is let in automatically.
  - If a child has no password and was used before on this device, they are auto-entered.
- **Parent side:** "Sign in with account" → `/auth`; "Sign in with PIN" lists adult profiles → PIN modal → `/curator`.
  - Once a parent is authenticated, pending kid login requests appear with an **Approve** button (approval itself requires the parent PIN).
- **Install behavior:** this route is the PWA start URL and uses the main manifest. The `/kids` route switches the `<link rel="manifest">` to the kid-branded manifest (start URL `./#/kids`) while mounted, and restores it on unmount.
- Visually: light paper background, brand mark "📺 Tunza", tagline "Family video, made safe.", rounded choice cards, footer "Parents control what kids watch."

### 8.2 `/about` (and `/welcome`) — Marketing homepage (`LandingView`)

The full pitch, with the shared `SiteHeader`:

1. **Hero** — "YouTube, limited to what you approve." + lead + trial CTA + "See it in action" + M-Pesa/no-commitment note. A mock "Tunza Child View" app card shows approved-channel tiles and a "Shorts feed off" badge.
2. **The problem** — "Keep the YouTube library. Set the list yourself." with a versus card: default YouTube (recommendations, Shorts, blocking after the fact) vs Tunza (approved channels only, no home/Shorts/comments/search, separate list per child).
3. **Why Tunza** — three numbered cards: set the list before screen time, keep channels kids already love, separate lists per child.
4. **How it works** — three steps: make a profile → choose the good stuff → hand over a calmer feed.
5. **Compare** — a table: what can appear, who chooses next, Shorts/comments, more than one child.
6. **Pricing** — Free / Household KES 600/mo / Annual KES 6,000.
7. **FAQ** — five `<details>` items (YouTube Kids difference, single-video approval, M-Pesa, students, devices).
8. **CTA + footer.**

### 8.3 `/pricing` (`PricingView`)

- Hero with painterly SVG scenery, "Protection & focus for every household and classroom."
- Billing toggle (monthly / annual; annual is the default).
- Three tiers:
  - **Free Starter** (KES 0): 1 profile, 5 channels, 25 saved videos, 24-hour share links.
  - **Family & Student** (KES 350/mo or 4,200/yr): 3 profiles, 10 channels, 50 videos, 72-hour links, CBC playlists, PIN lock, M-Pesa.
  - **Tunza Unlimited** (KES 600/mo or 6,000/yr, marked "7-day free trial"): unlimited profiles/channels/videos, permanent links, multi-guardian, priority support.
- M-Pesa trust box, pricing FAQ accordion.
- CTAs route to `/auth?mode=register&plan=…`.

### 8.4 `/simulation` (`SimulationView`)

A calm interactive product preview (replaces an older three-tab "simulator").

- Left hero: "See Tunza in motion.", three points (parent adds → approved into a child pool → kid plays), CTAs.
- Right: a faithful mock login card (email + PIN). The form hands off to the real `/auth?mode=login` (carrying a typed email). A note says sign-in happens on the real page.
- Below: a **walkthrough** with Parents / Kids tabs, a Play/Pause auto-advance (3.2 s per step, disabled for reduced motion), step buttons, a progress bar, and mocked scenes (login → curator add → assign to child → success; kid profile pick → feed → player). Tabs support arrow-key navigation.

### 8.5 `/auth` (`AuthView`)

One card in two modes (toggled by tabs or `?mode=register|login`):

- **Register:** name, email, PIN (4–8 digits) + confirm PIN, and "Keep me signed in on this device". "Create Family Account."
- **Sign in:** email + PIN.
- **Saved accounts:** accounts used on this device appear as "continue as" cards; tapping one fills the email and asks for the PIN. They can be removed individually.
- **Forgot PIN?** opens a set/reset panel: email + the PIN of a parent profile in that household + a new PIN (4–8 digits). This is also how an existing account gets its first sign-in PIN.
- No Google sign-in: the flow is email + PIN only.
- On success both flows go to `/profiles`.
- Backend: `POST /api/auth/register|login`. The PIN is bcrypt-hashed (stored in `users.password_hash`), a session token is issued, and registration creates a new `accounts` row, a `users` row, and the parent's own adult profile (with the same PIN).

### 8.6 `/profiles` (`ProfilePickerView`)

"Who is watching?" Netflix-style grid of profiles.

- Child profile → select and go to `/kid` (no PIN).
- Adult profile → PIN modal → `/curator`.
- Each adult card also has a **"▶ Watch mode"** shortcut that goes through the same PIN gate but lands on `/adult`.
- Top bar: back home, palette picker, admin link (if the current user looks like an admin), "+ Add Profile", "Log out".
- Add-profile modal: name, type (child/adult), avatar emoji grid, child age band, child username + password (set by parent), or adult 4-digit PIN.
- Empty state offers "Add Child Profile" or "Enter Curator Control Center" (creates a guardian with PIN `1234` and opens the dashboard).

### 8.7 `/kid` — Kid feed (`KidModeView`)

The child's home, deliberately YouTube-mobile-like but stripped down:

- Sticky top bar with the child's avatar and "Tunza Kids" wordmark, a search toggle and a parent-options avatar button.
- Search sheet (scoped to the curated library only).
- Age-aware category chips (Toddler / CBC Junior / Tween / Teen label sets).
- Video grid (1 column on phones, 2 on tablets, 3 on desktop) with thumbnail, duration badge, play pill, title, and expandable "More" author/category line.
- Empty state: "No videos yet in this pool" with an "Ask Parent to Approve Content" button.
- Data: loops over the profile's assigned pools (`GET /api/pools/:id/videos`), deduplicates, falls back to the age-band pool, then `pool_general`.
- Parent lock (avatar button): PIN modal → parent control sheet with:
  - "Load <age> yrs Curated Videos" quick-approve starter pack,
  - approve a custom video URL,
  - switch profile,
  - Curator Center (the only path that unlocks the curator from kid mode, and only after the PIN was verified).
- Tapping a video opens `KidVideoPlayer` (see §9). The toddler lock is not shown on the feed itself; it arms during playback.

### 8.8 `/curator` — Parent dashboard (`CuratorView`)

The command center. Guarded by `authStore.isCuratorUnlocked` (sessionStorage), otherwise redirects to `/`.

**Sidebar:** brand + household name, "Add New Video", navigation (Library, Profiles, Pools, Categories, Billing, Settings) with counts, theme palette picker, Superadmin board link (if admin), Extension setup, Kid Stream preview, **Watch Mode** link (`/adult`), Tunza Kids App link (`/kids`), active parent profile + lock/switch.

**Top bar:** global search (title/author/tag), free-plan video counter with Upgrade, refresh.

**Views:**

- **Library:** quick-add URL bar; pool and category filter dropdowns with their own autocomplete search; video cards with platform badge, duration, assigned pools, tags, preview/edit/share/delete. Empty state with a 3-step first-run checklist.
- **Categories:** CRUD cards for taxonomy tags (icon, name, slug, description, age band, system vs custom, video count).
- **Pools:** CRUD cards (shared / personal / age-band), assigned viewers, video count, "view videos", edit/delete.
- **Profiles:** CRUD cards for adults and children, role badges (owner / co-guardian / child), age band, accessible pools, notes, PIN-protected vs safe-kid-stream labels, dormant badge.
- **Billing:** current plan, days remaining, valid-through, household billing form (household name, M-Pesa phone, KRA PIN, receipt email), invoice ledger with printable receipts, upgrade / manage subscription, cancel/pause modal, delete-account modal.
- **Settings:** toddler screen lock slider (0–60 s), numeric input (0–600 s), presets (Off/3/5/10/15/30/60), save per household. Copy explains it applies only while a video plays and syncs to every kid device.

### 8.9 `/adult` — Watch Mode (`AdultWatchView`)

A parent's own viewing surface ("TunzaWatch"), not the curation dashboard.

- Slide-in/sticky playlist sidebar: scope tabs **My playlists / Everything**, "All my videos", each pool with counts, a **Screen lock** switch (default off, persisted per profile in `localStorage` as `tunza_adult_lock_<profileId>`), links to Curator and Switch profile.
- Main column: sticky header, search, category chips derived from the loaded videos, video grid.
- Uses `KidVideoPlayer` with `lock-optional`, `show-volume`, and `v-model:lock-enabled`.
- Adults only: a non-adult profile is redirected to `/kid`.

### 8.10 Public marketing tools

- **`/safe` (`SafeView`)** — YouTube channel safety & appropriateness check. Popular benchmark channels (Ms Rachel, Numberblocks, Mark Rober, Josh Johnson…), a search bar, an overall score / grade, and four 0–25 dimensions (Content Appropriateness, Shorts & Dopamine Factor, Age Clarity & Intent, Educational Value), each with description and bullet findings, plus sampled recent videos with verdicts. "Whitelist in Tunza" and "Share Report" actions. Live analysis calls `POST /api/safety/analyze`.
- **`/share` (`ShareToolView`)** — paste a YouTube link, get a clean shareable Tunza link (guest links last 1 hour). Result card offers copy, WhatsApp share and "Watch in Safe Player", and explains the expiry ladder (guest 1 h → free account 24 h → Household permanent).
- **`/watch` (`WatchSharedView`)** — the public safe player for a shared link: YouTube-nocookie embed with shields over the top banner and the bottom-right "more videos" area, expiry countdown, expired state, WhatsApp share, "Save to Family Pool" link to the curator.
- **`/share-handler` (`ShareHandlerView`)** — the PWA share target (see §13).

### 8.11 `/admin` (`AdminDashboardView`)

Owner-only superadmin board.

- Metric cards: MRR, total collected, active paid, trials, grace period, households / curated videos.
- Tabs: **Households directory** (searchable/filterable table with plan, subscription status, profiles, videos, total paid, period end, override and suspend/activate actions), **M-Pesa transactions stream**, **Retention & exit surveys** (cancellations with reasons and feedback).
- Override modal: plan, status, days to extend, internal note → `POST /api/admin/accounts/:id/override-subscription`.

---

## 9. Video players

Tunza has two players with different jobs.

### 9.1 `KidVideoPlayer` — used by Kid Mode and Watch Mode

A full-screen `<dialog>` (`showModal()`), body scroll locked.

**Layout**

- Header: close, title (expandable `<details>` with author), fullscreen toggle.
- Frame: the video itself + overlays.
- Bottom: Prev / Next navigation.

**Playback**

- **YouTube:** created through the YouTube IFrame Player API into a target div. Player vars: `autoplay=1`, `controls=0`, `rel=0`, `modestbranding=1`, `playsinline=1`, `iv_load_policy=3`, `disablekb=1`, `fs=0`. Custom seek bar with pointer capture and a `role="slider"` progress readout; progress polled every 400 ms.
- **Vimeo:** `player.vimeo.com/video/<id>?autoplay=1&dnt=1`.
- **Facebook:** official Video plugin (`plugins/video.php`) built by `fbEmbedSrc()`; the iframe is sandboxed with `allow-scripts allow-same-origin allow-presentation` and `allow="autoplay; fullscreen; encrypted-media; picture-in-picture"`. Since the FB player exposes no external play/pause handle, the play/pause shield reloads the iframe with `autoplay=1|0`.
- **Generic:** the source URL in an iframe.
- **Shield:** a transparent button over the whole frame captures every tap so a child can never reach YouTube's own links. For YouTube it toggles play/pause; for Facebook it reloads the embed; otherwise it posts player commands.

**Fullscreen**

- Tries the native Fullscreen API on the player frame with a **1.2-second bounded race** (some engines leave the promise pending forever).
- Falls back to an in-page "faux fullscreen" for iOS / unsupported browsers, which keeps the lock overlay renderable (native video fullscreen would hide web content).
- Listens to `fullscreenchange` / `webkitfullscreenchange`; an exit-fullscreen button lives inside the frame because the header is not part of the fullscreen subtree.

**Extras**

- Adult Watch Mode: optional lock switch at top-center (same spot as the kid padlock), volume slider (YouTube only), `lockOptional`.
- Lock is passed to `KidScreenLock` with `enabled = isPlaying && (!lockOptional || lockOn)`.

### 9.2 `VideoPlayer` — the curator preview player

A richer, dark-themed dialog used from the Curator library.

- Header with video title, active account and playlist position; video-list toggle; share (emits to parent); loop; close.
- YouTube via the IFrame API with `controls=0` and a **fully custom control bar**: play/pause, ±10 s, mute + volume slider, time display, scrubber with hover time tooltip, buffered and played progress, keyboard-accessible slider, loop and fullscreen.
- Big centered play button when paused, buffering spinner, "Tunza Safe Stream · Clean Playback Active" banner.
- "Up Next" floating card during the final ~20 seconds with a countdown and "Play Next".
- Custom end screen with next video / replay.
- Playlist navigation (Prev / Next Video) and a video list beneath the player with tabs for the current account playlist and all pool videos.
- High-quality preloader with blurred thumbnail backdrop and a manual-start fallback if the browser blocks autoplay.
- Vimeo / TikTok / Facebook / generic embeds for non-YouTube videos.
- Global keyboard shortcuts (space/k play-pause, arrows seek, f fullscreen, m mute, etc.).

---

## 10. Toddler Screen Lock

`KidScreenLock.vue` is the core of the "toddler proofing" feature. It is mounted inside the player frame (the element that gets fullscreened), so it works in normal and fullscreen playback without timing hacks.

**Behavior**

1. After `idleSeconds` without activity the overlay locks the whole screen.
2. Activity = `pointerdown`, `pointermove`, `touchstart`, `wheel`, `keydown`.
3. When locked, the scrim covers everything (`role="dialog"`, `aria-modal="true"`) and blocks interaction underneath.
4. A padlock appears at middle-top with a "Hold to unlock" label and a filling ring.
5. The whole lock (scrim + pad) **fades out after 1.5 s**, but stays mounted and keeps blocking. Any movement fades it back in.
6. **Unlock = press and hold 1.5 s.** Releasing early cancels the hold and restarts the fade timer. Keyboard Space/Enter also hold.
7. `idleSeconds = 0` (or negative) disables the lock entirely.
8. `enabled=false` immediately unlocks (e.g. when the video pauses or a parent sheet opens).

**Where it applies**

- Kid stream/player: arms only while a video is playing (`isPlaying`), not while browsing the feed.
- Watch Mode: same, but the adult can turn it off with the in-player switch; the choice is remembered per profile.

**Settings:** parents set the idle timeout in Curator → Settings. It is stored on the `accounts.kid_lock_seconds` column and read by every kid device via `GET /api/account/kid-lock`.

**Details:** `prefers-reduced-motion` disables the fades; the padlock ring uses `stroke-dasharray: 182.2` (circumference of r=29) for the hold progress.

---

## 11. Parental controls and approval flows

| Flow | Trigger | Mechanism |
|---|---|---|
| **Adult PIN** | Profile picker, kid parent-lock, curator entry | 4–8 digit PIN created at registration (or set later), bcrypt `profiles.pin_hash`; successful verify sets `tunza_curator_unlocked` in sessionStorage |
| **Child password** | Kid login on `/` | `profiles.username` + `password_hash`, scoped to the account |
| **Kid login request** | "Forgot password? Ask parent" | `kid_login_requests` row; kid polls, parent approves with PIN |
| **Quick approve (starter pack)** | Kid mode parent sheet | Assigns `pool_general` + age-band pool to the child |
| **Quick approve (URL)** | Kid mode parent sheet | Creates the video and attaches it to the child's age pool + general pool |
| **Toddler lock** | Playback idle | `KidScreenLock`, timeout from the account setting |
| **Dormant children** | Free plan with >1 child | Extra children get `status='dormant_locked'` and are hidden from kid lists |
| **Curator re-lock** | Switch/lock profile | Clears sessionStorage flag and active profile |

---

## 12. PWA and installability

**Two manifests**

- `manifest.webmanifest` (main): id `/`, name "Tunza — Family Video", short "Tunza", start `./`, standalone, theme `#1d8f76`, icons 192/512, and a `share_target` (`action: "share-handler"`, GET, params title/text/url).
- `manifest-kids.webmanifest`: id `/kids`, "Tunza Kids — Safe Videos", start `./#/kids`, kid icons, same share target.

`KidsAppView` swaps the manifest link while on `/kids` so installing from that entry produces the kid-branded app, and restores the main manifest elsewhere (the main one is what Chrome reads for the home-screen install and carries the Share Target).

**Service worker (`public/sw.js`, cache `tunza-cache-v3`)**

- `install`: `skipWaiting()`.
- `activate`: delete all other caches, `clients.claim()`.
- `fetch`:
  - Only same-origin GETs are handled; API calls and cross-origin (YouTube/CDN) pass straight through.
  - Navigation/HTML requests: **network-first** with cache fallback, so a new deploy is never masked by a stale `index.html`.
  - `…/assets/…`: **cache-first** (hashed, immutable filenames), fetched into the cache on miss.
- Registration in `main.js` with `updateViaCache: 'none'`, update checks on load and on visibility change, and a single reload when a new worker takes control (`controllerchange`) if one was already controlling the page.

**Install flows**

- Android/Chrome: install from `/` (main manifest, share target) or `/kids` (kid manifest).
- iOS: no PWA share target; the documented workaround is an iOS Shortcut that POSTs to the API.
- Desktop: installable via the browser.

---

## 13. Share-to-Tunza flows

There are four ways content gets into Tunza.

### 13.1 Android PWA share target (`/share-handler`)

1. In any app (YouTube, browser, WhatsApp), tap Share → Tunza.
2. The manifest delivers `title`, `text`, `url` as query parameters. The router normalizes both possible shapes (`/share-handler?…` and `/?…#/share-handler`) to `/#/share-handler?…` before boot.
3. `ShareHandlerView` extracts the URL (from `url`, or the first URL inside `text`, or a URL-shaped `title`).
4. It resolves a preview through the provider registry (YouTube/Vimeo/TikTok/Facebook/generic), falling back to server metadata, and lets the parent edit the title.
5. The parent picks target pools (defaults to Family Library `pool_general`) and tags (account categories + evergreen suggestions + custom tags).
6. Save → `POST /api/videos` → redirects to `/curator`.
7. Requires the PWA to be installed (Chrome on Android).

### 13.2 Desktop extension

See §14. Popup or right-click "Send to Tunza" → `POST /api/videos` with a Bearer token.

### 13.3 iOS Shortcut

Documented in `PUSH_TO_DUKADASH.md`: a Shortcut that receives URLs from the share sheet and POSTs `{url, category_tags, target_pool_ids}` to `/api/videos` with the extension token.

### 13.4 In-app quick add

Curator Library's quick-add bar, or the full Add Video modal (URL, profile, pools, tags). The modal resolves metadata from the server/provider before saving.

---

## 14. Desktop browser extension

Folder `extension/`, Manifest V3, name "Tunza — Family Video Sender" v1.1.0.

- **Permissions:** `activeTab`, `contextMenus`, `storage`, `tabs`, `debugger`; host permission `<all_urls>`.
- **Content scripts** on YouTube, YouTube-nocookie, Vimeo pages and embeds: `ad-skipper.js`.
- **Popup** (`popup.html` + `popup.js`):
  - "Send" tab: detects the active tab's platform (YouTube/Vimeo/TikTok/other), shows thumbnail/title, lets the parent pick a pool (loaded live from `GET /api/pools`) and tag chips, then sends to `POST /api/videos` with `Authorization: Bearer <token>`.
  - "Settings" tab: Tunza server URL (default `http://localhost:4100`) and API bearer token (default dev token), saved in `chrome.storage.sync`.
- **Background service worker:**
  - Creates a right-click context menu "Send to Tunza 🛡️" for page/link/video; sends the URL to the API and shows a ✔/!/ERR badge.
  - Provides trusted click synthesis for the ad skipper: attaches the Chrome debugger (`Input.dispatchMouseEvent`) so YouTube registers a real user click (synthetic `element.click()` is ignored).
- **Ad skipper:** watches for visible YouTube/Vimeo ad skip/close buttons, waits 1.5 s, then requests the trusted click. Best-effort (platform markup changes break it).
- **Install:** load unpacked via `chrome://extensions` (developer mode) or temporary add-on in Firefox; Safari needs Xcode packaging.

> Note: `debugger` is a powerful permission. The extension only uses it to dispatch a trusted click in the active tab, but a browser may warn the user.

---

## 15. Curator dashboard

Deep feature list (`CuratorView.vue`):

**Library**
- Quick add by URL.
- Filters: pool dropdown with its own search, category dropdown with its own search, global search, clear filters.
- Video cards: platform, duration, pool chips, tag chips, preview (opens `VideoPlayer`), share link, edit, delete.
- Empty states for first run and "no matches".
- Free-plan limit: 25 videos (upgrade sheet instead of the add modal).

**Pools** (`PoolModal`)
- Create/edit name, description, shared flag, and assigned profiles.
- Delete non-shared pools; the shared pool is protected server-side.

**Categories** (`CategoryModal`)
- Create/edit icon, name, slug (generated), description, age band.
- Delete; system categories are visible to every account.

**Profiles** (`ProfileModal`)
- Create/edit adult and child profiles: name, avatar emoji, type, age band, PIN, child username/password, assigned pools, notes.
- Role badges and dormant state.

**Billing**
- Plan card + billing details form + invoice ledger + printable invoice modal.
- Manage subscription (pause/cancel) modal and permanent account deletion modal.

**Settings**
- Toddler screen-lock configuration.

**Sidebar tools**
- Theme palette picker (six palettes, synced to the account).
- Extension/mobile setup modal with API token generation and revocation.
- Kid stream preview (selects a child and opens `/kid`).
- Watch Mode and Tunza Kids App shortcuts.
- Admin board link when the user is an admin.

---

## 16. Kid experience

- The kid logs in on the entry screen with a username + password (set by a parent), or gets in through a parent approval request.
- The feed contains only videos from the child's assigned pools (deduplicated), with age-band and general fallbacks.
- Category chips are cosmetic shortcuts into the same library.
- There is a search button, but it only searches the curated library.
- Nothing in the kid UI links out to YouTube/Vimeo/etc. The player overlays a shield that eats all taps.
- Parent controls are always behind the PIN lock; the child cannot leave the curated surface without it.
- During playback the toddler lock can freeze the screen after a few seconds of inactivity.

---

## 17. Adult Watch Mode

`/adult` gives parents a distraction-free viewing experience separate from curation.

- Two scopes: my playlists (pools assigned to the adult) and everything (all household pools).
- Per-pool loading with caching; dedupe when "all" is selected.
- Category chips and search built from the loaded library.
- Player supports prev/next through the current filtered playlist.
- Optional screen lock (off by default) and a volume slider for YouTube.
- Sidebar shortcuts to Curator, switch profile, and the lock toggle.

---

## 18. Public share links

The "Tunza Link" system lets a parent send one clean video to anyone (e.g. a grandparent or a school WhatsApp group) without the recipient installing anything.

- `POST /api/share/create` accepts a YouTube URL and a duration type:
  - `guest_1h` (default) → expires in 1 hour,
  - `user_24h` → 24 hours,
  - `permanent` → never expires.
- The server fetches YouTube oEmbed metadata (title, author, thumbnail) and stores a `shared_links` row with a short random token (`tz_` + 6 chars).
- `GET /api/share/:token` returns the video or an `is_expired` response; views are counted asynchronously.
- `/watch?s=<token>` renders a YouTube-nocookie embed with shields and a countdown.
- `/share` is the public generator UI. Curator's share button uses the same API with the household's plan-dependent duration.

---

## 19. Channel Safety Check

`/safe` + `server/services/safetyAnalyzer.js`.

**Input:** a channel name, `@handle`, or YouTube channel URL.

**Resolution order:**

1. A curated benchmark database of known channels (Ms Rachel, Numberblocks, SciShow Kids, CoComelon, Mark Rober, and others) with verified audit data.
2. A live fetch of the channel's `/videos` page (4.5 s timeout, desktop UA), parsing `ytInitialData` for channel name and up to 30 videos.
3. A heuristic fallback that generates representative samples from the query.

**Scoring:** four dimensions, each 0–25:

- **Content appropriateness** (adult/shock/commercial pattern matching over titles),
- **Shorts & dopamine factor** (short-form ratio, cut density, hype patterns),
- **Age clarity & intent**,
- **Educational value** (educational keyword patterns, long-form ratio).

The response includes total score, grade (A+…F), summary, dimension descriptions/bullets, and evaluated sample videos. `GET /api/safety/benchmarks` exposes the curated list.

**Caveat:** this is a best-effort heuristic based on public titles/metadata, not a frame-by-frame content review.

---

## 20. Plans, billing and M-Pesa

### Plans (seeded in `plans`)

| id | Name | KES | Cycle | Highlights |
|---|---|---|---|---|
| `free` | Free Explorer | 0 | free | 1 profile, 5 channels, 25 videos, 24 h links |
| `student_family` | Family & Student | 350 | monthly | 3 profiles, 10 channels, 50 videos, 72 h links, strict mode, pacing filter, schedules |
| `monthly` | Tunza Unlimited Monthly | 600 | monthly | unlimited everything, multi-guardian, priority support |
| `annual_limited` | Tunza Unlimited Annual | 6,000 (was 7,200) | annual | unlimited everything + early access, "founding family" |

Plan entitlement keys: `max_profiles`, `max_channels`, `max_videos`, `share_link_hours`, `channel_whitelist_enabled`, `strict_mode_enabled`, `anti_brain_rot_pacing`, `multiple_guardians`, `screen_time_schedules`, `priority_support`, `early_access_features`.

### Subscription lifecycle

- Statuses: `free`, `trialing`, `active`, `cancelling`, `expired` (+ grace handling).
- 7-day trial: `POST /api/plans/start-trial` writes `trialing` + `trial_ends_at`; expired trials demote to free on read.
- Cancelling keeps access until the period ends (`auto_renew=0`, reason + feedback captured).
- Reactivate reverses it; Pause is a seasonal (school-term) variant.
- Grace period: 48 h after period end before expiry (computed by `/api/billing/subscription`).
- Dormant profiles wake when a paid plan is activated or an admin grants a plan.

### M-Pesa (Safaricom Daraja)

- `server/services/mpesa.js` supports sandbox and production endpoints.
- Without real credentials it returns a **simulated** STK response so the UI can be tested.
- `POST /api/mpesa/stkpush` → creates an `mpesa_transactions` row (pending).
- `POST /api/mpesa/callback` (public webhook) → records result, and on success activates the subscription, writes an invoice, updates the user plan, and wakes dormant profiles.
- `GET /api/mpesa/status/:checkoutRequestId` polls, `GET /api/mpesa/config` shows safe configuration, `POST /api/mpesa/simulate-confirm` fakes a successful payment for development.
- Callback URL is configured by `MPESA_CALLBACK_URL` (default `https://tunza-topaz.vercel.app/api/mpesa/callback`).

---

## 21. Admin / Superadmin board

`/admin`, guarded on the server by `requireAdmin`:

- accepted if `x-admin-key` equals `ADMIN_SECRET`, or
- `x-user-id` belongs to a `users` row with `is_admin=1`.

Frontend `authStore.canAccessAdmin` is deliberately permissive for showing the link (admin flag, `user.is_admin`, email containing "david", or a localStorage flag), but the API still enforces the real check.

Screens: executive metrics, household directory with search/plan/status filters, override subscription (plan, status, days, note → subscription update + complimentary invoice + audit log + wake dormant profiles), suspend/activate account, M-Pesa transaction stream, and churn/exit surveys.

---

## 22. Database schema

SQLite via `@libsql/client`. Schema created idempotently in `server/db.js`; columns are added by a migration list; the `videos.platform` CHECK constraint is rebuilt once to add `facebook` (with a backup copy of `video_pools` to avoid the cascade wipe).

| Table | Columns | Purpose |
|---|---|---|
| `accounts` | id PK, name, household_name, household_code, billing_phone, billing_email, kra_pin, organization_name, status, theme_preference, kid_lock_seconds, deleted_at, created_at | Households |
| `users` | id PK, account_id FK, name, email, phone, password_hash, provider, plan_id, is_admin, created_at | Parent logins |
| `profiles` | id PK, account_id FK, name, avatar, type CHECK(adult/child), role, status, age_band, pin_hash, personal_playlist_id, preferences, notes, pin_rev, username, password_hash, password_rev, created_at | Family identities |
| `pools` | id PK, account_id FK, name, description, is_shared, is_personal, owner_profile_id, created_at | Playlists |
| `profile_pools` | profile_id FK, pool_id FK, created_at; PK(profile_id, pool_id) | Assignment |
| `videos` | id PK, account_id FK, source_url, platform CHECK(youtube/vimeo/tiktok/facebook/generic), platform_video_id, title, thumbnail, duration, author, category_tags, age_band_min, age_band_max, added_by_profile_id, created_at | Library entries |
| `video_pools` | video_id FK, pool_id FK, created_at; PK(video_id, pool_id) | Video ↔ pool |
| `categories` | id PK, account_id FK, name, slug, icon, description, age_band, is_system, created_at | Taxonomy |
| `api_tokens` | id PK, account_id FK, profile_id FK, token UNIQUE, name, last_used_at, created_at | Extension/shortcut auth |
| `feature_definitions` | key PK, name, description, category, value_type, default_value, created_at | Dynamic feature catalog |
| `plans` | id PK, name, description, price_kes, original_price_kes, billing_cycle, discount_label, is_limited_offer, features JSON, is_active, sort_order, created_at, updated_at | Subscription tiers |
| `mpesa_transactions` | checkout_request_id PK, merchant_request_id, account_id, phone_number, amount_kes, plan_id, status, mpesa_receipt_number, result_code, result_desc, raw_callback, created_at, updated_at | Payment attempts |
| `shared_links` | id PK, token UNIQUE, video_url, platform, platform_video_id, title, thumbnail, author, created_by_name, expires_at, duration_type, view_count, created_at | Public links |
| `subscriptions` | account_id PK, plan_id, status, trial_started_at, trial_ends_at, current_period_started_at, current_period_ends_at, grace_period_ends_at, cancelled_at, cancel_reason, cancel_feedback, auto_renew, mpesa_receipt, created_at, updated_at | Household subscription |
| `invoices` | id PK, account_id FK, invoice_number UNIQUE, mpesa_receipt, amount_kes, plan_id, period_start, period_end, status, created_at | Receipts |
| `admin_audit_logs` | id PK, admin_user_id, target_account_id, action, details, created_at | Admin trail |
| `kid_login_requests` | id PK, account_id, profile_id FK, status, created_at, resolved_at, resolved_by_profile_id | Kid unlock queue |
| `sessions` | id PK, account_id FK, profile_id, role, token_hash UNIQUE, device_label, created_at, last_used_at, expires_at, revoked_at | Parent and kid device sessions (only the SHA-256 hash of the token is stored) |

**Seeded by default** (`initDb`): two default accounts (`acc_household_1`, `acc_default`), 11 feature definitions, 4 plans, 5 age-band pools, a parent guardian (PIN `1234`) and a child (if no profiles exist), an admin user, and 11 system categories. Starter videos are intentionally disabled (`if (false && …)`).

`server/seed.js` (run manually) adds a richer Kimutai household: 6 pools, 5 profiles, 7 sample videos, and a dev extension token. `server/purge.js` wipes and reseeds a minimal baseline; `server/purge-all.cjs` deletes household data while keeping system categories/pools/plans.

---

## 23. API reference

All routes are mounted at both `/api` and `/tunza/api`. Identity is passed in headers (`x-account-id`, `x-profile-id`, `x-user-id`) or query/body fields; there is no session token (see §26).

### Health
- `GET /api/health` → `{status:'ok', service, version, timestamp}`

### Auth
- `POST /api/auth/register` `{name, phone?, email?, pin, plan?}` → returns `session_token`, `user.household_code`, and creates the parent's own adult profile (email is the primary identifier; PIN is 4–8 digits)
- `POST /api/auth/login` `{identifier, pin}` → returns `session_token`
- `POST /api/auth/google` `{uid, name, email, avatar?, plan?}` → returns `session_token`
- `GET /api/auth/session` → current session, account and profile
- `POST /api/auth/logout` → revokes this device's session
- `POST /api/auth/set-pin` `{new_pin, email?, profile_pin?}` → sets/resets the account sign-in PIN (valid session, or email + a parent profile PIN)

### API tokens
- `GET /api/auth/tokens`
- `POST /api/auth/token` `{name?, profile_id?}`
- `DELETE /api/auth/tokens/:id`

### Profiles
- `GET /api/profiles?account_id=`
- `POST /api/profiles` (create or update; includes pools)
- `POST /api/profiles/verify-pin` `{profile_id, pin}`
- `GET /api/profiles/kids?household_code=` → kid-safe child profile list for one household
- `POST /api/profiles/kid-login` `{username, password, household_code?, account_id?}` → returns `session_token` and kid profile
- `POST /api/profiles/:id/ask-parent` `{account_id?}`
- `GET /api/profiles/login-requests/list?account_id=`
- `GET /api/profiles/login-requests/:id`
- `POST /api/profiles/login-requests/:id/approve` `{parent_profile_id, pin}`
- `POST /api/profiles/:id/quick-approve` `{pin, video_url?}`
- `DELETE /api/profiles/:id`

### Videos
- `GET /api/videos?pool_id=&category=&age_band=&search=`
- `POST /api/videos` `{url, title?, thumbnail?, duration?, author?, category_tags?, target_pool_ids?, age_band_min?, age_band_max?, profile_id?}` (Bearer token or `x-profile-id`)
- `PUT /api/videos/:id` (metadata, tags, pools, profile)
- `DELETE /api/videos/:id`

### Pools
- `GET /api/pools`
- `GET /api/pools/:id/videos`
- `POST /api/pools` `{name, description?, is_shared?, assigned_profile_ids?}`
- `PUT /api/pools/:id`
- `DELETE /api/pools/:id`

### Categories
- `GET /api/categories`
- `POST /api/categories` `{name, icon?, description?, age_band?}`
- `PUT /api/categories/:id`
- `DELETE /api/categories/:id`

### Metadata
- `GET /api/metadata?url=` → platform, id, title, thumbnail, duration, author, source_url (YouTube/Vimeo oEmbed; Facebook og: tags; generic fallback)

### Plans
- `GET /api/plans`
- `GET /api/plans/system/features`
- `POST /api/plans/system/features`
- `GET /api/plans/:id`
- `PUT /api/plans/:id`
- `POST /api/plans/:id/features` `{key, value}`
- `DELETE /api/plans/:id/features/:featureKey`
- `POST /api/plans/start-trial` `{account_id?, plan_id?}`
- `GET /api/plans/subscription/:accountId`
- `POST /api/plans/check-expiry`

### M-Pesa
- `GET /api/mpesa/config`
- `POST /api/mpesa/stkpush` `{phone_number, plan_id?, account_id?}`
- `POST /api/mpesa/callback` (Safaricom webhook)
- `GET /api/mpesa/status/:checkoutRequestId`
- `POST /api/mpesa/simulate-confirm` `{checkout_request_id}`

### Share links
- `POST /api/share/create` `{url, duration_type?, created_by_name?}`
- `GET /api/share/:token`

### Billing
- `GET /api/billing/subscription`
- `GET /api/billing/history`
- `GET /api/billing/invoice/:id`
- `POST /api/billing/cancel` `{reason?, feedback?}`
- `POST /api/billing/reactivate`
- `POST /api/billing/pause` `{pause_months?, resume_date?}`

### Account
- `PUT /api/account/billing-details`
- `PUT /api/account/theme` `{theme}`
- `GET /api/account/kid-lock`
- `PUT /api/account/kid-lock` `{seconds}` (0–600, 0 = off)
- `DELETE /api/account` `{pin?, confirmation:'DELETE'}`

### Admin (requires `x-admin-key` or an admin `x-user-id`)
- `GET /api/admin/metrics`
- `GET /api/admin/accounts?search=&plan=&status=`
- `GET /api/admin/accounts/:id`
- `POST /api/admin/accounts/:id/override-subscription` `{plan_id, status, extend_days, note}`
- `POST /api/admin/accounts/:id/status` `{status, reason}`
- `GET /api/admin/transactions`
- `GET /api/admin/cancellations`

### Safety
- `GET /api/safety/benchmarks`
- `POST /api/safety/analyze` `{query}`

---

## 24. Themes and design system

`src/styles/main.css` defines six palettes as CSS custom properties on `:root[data-palette="…"]`:

| Palette | Mood |
|---|---|
| `savannah` (default) | Oceanic navy + fresh teal |
| `lavender` | Soft lilac / purple |
| `forest` | Cedar highlands + pine sage |
| `tunza-dark` | Deep violet + soft lavender (dark) |
| `midnight` | Obsidian + vibrant cyan (dark) |
| `espresso` (alias `terracotta`) | Roasted clay + terracotta (dark) |

Each palette defines surface tokens (`--paper`, `--card`, `--line`, `--ink`, `--ink-soft`), accent tokens (`--teal`, `--accent`, `--accent-soft`), and curator-specific tokens (`--bg-app`, `--bg-sidebar`, `--sidebar-*`, `--accent-primary`, `--accent-glow`). `data-theme="light|dark"` is set alongside.

`PalettePicker.vue` displays a swatch + name, groups bright vs dark palettes, applies `data-palette`/`data-theme`, stores `tunza-palette` in localStorage, and syncs the choice to the backend (`PUT /api/account/theme`).

There is also a separate "Kivvie-inspired" token set (`--kivvie-*`) used by the marketing homepage.

---

## 25. Modern Web Guidance practices used

Tunza was built with Chrome's Modern Web Guidance (the `modern-web-guidance` skill lives in the parent `work` folder). Concrete uses in `src/services/mwg.js` and components:

- **Same-document view transitions** between routes (`startViewTransition`, falling back to a plain navigation and disabled for reduced motion).
- **Declarative dialog/popover control** with `command`/`commandfor` and a delegated fallback for browsers without Invoker Commands.
- **Persistent toast notifications** as `popover="manual"` with a fallback timeout.
- **Accessible announcements** via `ariaNotify()` when available, otherwise a polite live region.
- **Accessible error announcements** keeping `aria-invalid`/`aria-describedby` in sync with `:user-invalid`.
- **Temporal / Intl date formatting** with a lazy polyfill only when needed.
- **Async clipboard** with a textarea fallback for non-secure contexts.
- **Sticky-header fallback** when scroll-state container queries are unavailable.
- **`scheduler.postTask` / `scheduler.yield()`** for background/low-priority work with fallbacks.
- **`content-visibility: auto`** on kid video cards to defer off-screen rendering.
- **Native `<dialog>`**, popover mobile menus, `@starting-style` animations, and `prefers-reduced-motion` gates throughout.
- **`<details name>`** for exclusive FAQ accordions.

The `examples/` folder and the stale `README.md` are leftovers from an earlier MWG demo-gallery phase of the folder.

---

## 26. Security, privacy and compliance notes

These are observations about the current implementation, stated plainly.

**Strengths**

- Passwords and PINs are hashed with bcrypt (10 rounds), never stored in plain text.
- Child logins are scoped by `account_id`, and parent approval requires the parent PIN.
- The kid player shields the iframe so children cannot reach platform links.
- Account deletion implements Kenya Data Protection Act intent: confirmation word, optional PIN, purge of profiles/pools/videos/tokens, M-Pesa phone anonymization, and a soft-deleted account record.
- Admin mutations are audit-logged.
- Service worker excludes API traffic from caching, and HTML is network-first to avoid stale deploys.

**Weaknesses / risks to be aware of**

- **Header fallback identity.** Device sessions now exist and are authoritative, but when no valid session is presented the API still trusts `x-account-id` / `x-profile-id` / `x-user-id` headers (kept for the browser extension and legacy flows). CORS is `*`. `jsonwebtoken` is a dependency but is not used. Do not treat the header path as a security boundary.
- **Admin gating** depends on a shared `ADMIN_SECRET` header or a database-flagged user id; the frontend's permissive "canAccessAdmin" heuristic is convenience only.
- **Public payment endpoints.** `POST /api/mpesa/simulate-confirm` is unauthenticated (development helper). The Daraja callback is necessarily public and should be validated against Safaricom signatures in production.
- **Tracked secrets and data.** `server/.env`, `server/tunza.db`, the root `tunza.db`, and prebuilt zip files are committed to git. Rotate any real credentials and remove these from version control.
- **Facebook iframe** uses `sandbox="allow-scripts allow-same-origin allow-presentation"`. Combining scripts and same-origin weakens the sandbox; it is used because the FB player requires it.
- **CSP not configured** in the app shell; third-party fonts/icons/scripts are loaded from CDNs.
- **No rate limiting** on auth, PIN, or kid-login endpoints.

---

## 27. Deployment and operations

### Vercel (primary, live)

- `vercel.json`: build `npm run build` → `dist/`; rewrites `/api/(.*)` → `/api/[...path]`; all other paths → `index.html`.
- `api/[...path].js`: Vercel serverless entry that requires the Express app (via `createRequire`), awaits `ensureDb()`, and forwards the request.
- Database: Turso cloud SQLite (`DATABASE_URL` + `TURSO_AUTH_TOKEN`).
- Deploy from the project folder: `npx -y vercel@latest --prod --yes` (the CLI can exit non-zero even on success; confirm the "ready" message).
- Live URL: `https://tunza-topaz.vercel.app` (production alias).

### cPanel / DirectAdmin (alternative)

- `package_build.cjs` produces:
  - `tunza_public_html.zip` → static frontend for `public_html/tunza/`,
  - `tunza_backend.zip` → Node backend for a non-webroot folder,
  - `tunza_cpanel_build.zip` → everything combined.
- `.htaccess` proxies `^api/(.*)` to `http://127.0.0.1:4100/api/$1`, serves real files, and falls back to `index.html`.
- Backend started with `npm install --production && PORT=4100 node server.js` (or PM2).
- Full instructions: `PUSH_TO_DUKADASH.md`; quick version: `OPTION_B_SIMPLE.md`.

### Environment variables

| Variable | Used by | Meaning |
|---|---|---|
| `DATABASE_URL` | server/db.js | `file:…` or `libsql://…` |
| `TURSO_AUTH_TOKEN` | server/db.js | Turso auth |
| `PORT` | server.js | API port (default 4100) |
| `ADMIN_SECRET` | admin route | Admin header secret |
| `MPESA_ENV`, `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`, `MPESA_CALLBACK_URL` | mpesa | Daraja configuration |
| `VITE_API_URL` | frontend | Optional API base override |
| `VITE_FIREBASE_*` | frontend | Google sign-in (optional) |

`.env.example` documents the Firebase keys; the M-Pesa/Turso keys live in `server/.env` (not described here because it is committed and may contain real values).

---

## 28. Local development

```bash
# Backend (Express, port 4100)
npm run server

# Frontend (Vite HTTPS, port 4322, proxies /api → 4100)
npm run dev

# Or both at once
npm start          # runs start.cjs: spawns server + vite

# Seed the demo household (optional)
npm run seed

# Production build
npm run build
```

Open `https://localhost:4322/` (the dev server uses a self-signed certificate via `@vitejs/plugin-basic-ssl`). Default household PIN `1234`.

---

## 29. Known quirks, stale artifacts and limitations

1. **`README.md` is stale** — it describes the old Modern Web Guidance example gallery ("200+ MWG examples"), not the Tunza app.
2. **`server.cjs` is stale** — it serves a hardcoded old path (`…\Documents\work\tunza`) on port 4322 for the MWG gallery demo, which now collides with the Vite dev port.
3. **`start.cjs` says Vite runs on 5174**, but `vite.config.js` pins port 4322 (`strictPort`).
4. **`WatchSharedView.vue`** uses `currentTheme` in the template and assigns `currentTheme.value` in `onMounted`, but never declares it (the assignment is inside a `try/catch`, so it is silently swallowed; the template attribute resolves to undefined). It also reads `route.params.token`, though `/watch` has no params (the `/s/:token` redirect supplies `?s=`).
5. **`PalettePicker` fallback** calls `applyPalette('calm')` when nothing is saved, but `calm` is not one of the six palettes; the label falls back to Savannah while `data-palette="calm"` matches no CSS block. Two theme keys also coexist (`tunza-palette` vs the legacy `tunza-theme` used by the pre-paint script and some marketing views).
6. **Auth is header-trusted** with no session/JWT (§26). `jsonwebtoken` is installed but unused.
7. **Tracked environment and database files** (`server/.env`, `tunza.db`, `server/tunza.db`) plus binary zips are committed.
8. **Starter video seed is disabled** in `db.js` (`if (false && …)`), so a fresh database starts with zero videos.
9. **Dormant-child policy is computed on read** (`GET /profiles`) rather than persisted, and only for the free plan with more than one child.
10. **`student_family_annual`** is linked by `PricingView` but only `student_family` (monthly) is seeded in `db.js`.
11. **Kid feed category chips** are hardcoded age-band labels (e.g. "Math", "Sensory") that may not match the actual lowercase tags stored on videos, so some chips can show an empty feed.
12. **`KidVideoPlayer`'s `hasPrev` is always true**, so "Prev" is never disabled.
13. **Raw `/api` fetches** in `ShareToolView` and `WatchSharedView` bypass the subpath-aware `api.js` base; they work at the domain root (Vercel) but need a proxy/VITE_API_URL under `/tunza`.
14. **Google sign-in falls back to a demo user** when Firebase is not configured.
15. **Facebook autoplay is best-effort** — the FB plugin may still require a user gesture or gate some content by login; the embed URL is the official one.
16. **`server/public` contains dozens of stale hashed build assets** from previous builds; only the latest `index.html`-referenced ones matter.
17. **The kiosk `/kids` manifest switch** only happens while `KidsAppView` is mounted; a hard refresh on another route restores the main manifest.
18. **`/about` and `/welcome` render the same `LandingView`** (an alias), so editing one changes both.
19. **`SiteHeader`'s section links** now target `/about#…` after this documentation round; previously they pointed at `/#…` where the sections no longer exist.
20. **`examples/`** contains a single MWG demo and the README references many more that do not exist in this folder.

---

## 30. File-by-file inventory

### Root
| File | Role |
|---|---|
| `index.html` | SPA shell: fonts, Tabler icons, theme pre-paint, skip link, `#app`, noscript |
| `package.json` | Scripts/dependencies |
| `vite.config.js` | HTTPS dev server :4322, API proxy, relative base |
| `vercel.json` | Vercel build + rewrites |
| `.htaccess` | cPanel SPA fallback + API reverse proxy |
| `server.cjs` | Static server for the old MWG gallery (:4322) |
| `start.cjs` | Spawns backend + Vite together |
| `package_build.cjs` | Builds the three deployment zips |
| `README.md` | Stale MWG gallery readme |
| `tunza-specs.md` | Original product specification |
| `MWG-UPGRADES.md` | Homepage/simulation refactor notes |
| `OPTION_B_SIMPLE.md` | 3-step cPanel deploy |
| `PUSH_TO_DUKADASH.md` | Full deploy + credentials + extension + share guide |
| `.env.example` | Firebase env template |
| `.gitignore` | node_modules, dist, logs, .vercel … |
| `Tunza_Product_Presentation.html/.pdf` | Marketing deck |
| `generate_tunza_pdf.cjs` | Deck → PDF generation |
| `tunza.db`, `server/tunza.db` | Local SQLite databases |
| `tunza_public_html.zip`, `tunza_backend.zip`, `tunza_cpanel_build.zip` | Prebuilt deployment packages |

### `api/`
| File | Role |
|---|---|
| `[...path].js` | Vercel serverless entry wrapping the Express app |

### `src/`
| File | Role |
|---|---|
| `main.js` | Bootstrap, route view transitions, SW registration |
| `App.vue` | Router-view shell |
| `router/index.js` | Routes, share-target normalization, scroll behavior |
| `styles/main.css` | Tailwind import, six palettes, base styles, skip link |
| `services/api.js` | Subpath-aware API client with identity headers and all endpoint wrappers |
| `services/firebase.js` | Optional Google auth with demo fallback |
| `services/mwg.js` | Modern Web Guidance helpers (transitions, toasts, announcements, clipboard, Temporal, postTask…) |
| `services/providers/VideoProvider.js` | Base provider interface |
| `services/providers/YouTubeProvider.js` | YouTube URL/ID/embed |
| `services/providers/VimeoProvider.js` | Vimeo |
| `services/providers/TikTokProvider.js` | TikTok |
| `services/providers/FacebookProvider.js` | Facebook ID/embed via API metadata |
| `services/providers/ProviderRegistry.js` | Chooses a provider per URL and resolves previews |
| `stores/authStore.js` | User, profiles, plan, curator unlock, billing, themes |
| `stores/videoStore.js` | Video list, filters, active player |
| `stores/poolStore.js` | Pools CRUD state |

### `src/views/` (14)
`AdminDashboardView`, `AdultWatchView`, `AuthView`, `KidModeView`, `KidsAppView`, `LandingView`, `PricingView`, `ProfilePickerView`, `SafeView`, `ShareHandlerView`, `ShareToolView`, `SimulationView`, `WatchSharedView`, `CuratorView`.

### `src/components/` (17)
`AuthWizardModal`, `CancelSubscriptionModal`, `CategoryModal`, `DeleteAccountModal`, `EditVideoModal`, `ExtensionTokenModal`, `InvoiceModal`, `KidScreenLock`, `KidVideoPlayer`, `PalettePicker`, `PinModal`, `PoolModal`, `ProfileModal`, `QuickAddModal`, `SiteHeader`, `UpgradeSheetModal`, `VideoPlayer`.

### `server/`
| File | Role |
|---|---|
| `server.js` | Express app, CORS, body parsing, dual mounts, static SPA, 404/error handlers |
| `db.js` | Schema, migrations, seeds |
| `seed.js` | Demo household seed |
| `purge.js` | Wipe + minimal reseed |
| `purge-all.cjs` | Delete household data, keep system defaults |
| `_listusers.cjs` | Debug: dump users |
| `test_api.js` | Smoke test of health/profiles/pools/videos/subpath |
| `test_safety.js` | Debug: scrape a YouTube channel page |
| `routes/auth.js` | Register/login/Google |
| `routes/profiles.js` | Profiles, PIN, kid login, login requests, quick approve |
| `routes/videos.js` | Library CRUD + platform parsing |
| `routes/pools.js` | Pools CRUD + playlist |
| `routes/categories.js` | Categories CRUD |
| `routes/metadata.js` | URL → metadata for all platforms |
| `routes/plans.js` | Plans, feature definitions, trial, subscription |
| `routes/mpesa.js` | STK push, callback, status, simulate |
| `routes/share.js` | Public share links |
| `routes/billing.js` | Subscription, history, invoices, cancel/reactivate/pause |
| `routes/admin.js` | Metrics, accounts, overrides, transactions, churn |
| `routes/account.js` | Billing details, theme, kid lock, deletion |
| `routes/tokens.js` | API tokens |
| `routes/safety.js` | Benchmarks + analyze |
| `services/mpesa.js` | Daraja OAuth/STK/query + sandbox simulation |
| `services/safetyAnalyzer.js` | Channel benchmarks, scrape, 4-dimension scoring |
| `lib/facebook.js` | FB URL detection, ID extraction, canonical/embed URL, og: metadata |

### `public/`
`sw.js` (service worker v3), `manifest.webmanifest`, `manifest-kids.webmanifest`, four PNG icons.

### `extension/`
`manifest.json` (MV3), `background.js` (context menu, badge, trusted click via debugger), `popup.html/.css/.js` (send + settings), `ad-skipper.js`, `README.md`.

### `examples/`
`01-light-dismiss-a-dialog/index.html` — a standalone MWG demo.

---

## 31. Glossary

- **Account / household** — top-level tenant; one family or classroom.
- **Profile** — an identity inside an account (adult or child), Netflix-style.
- **Pool** — a playlist; videos are many-to-many with pools. Types: shared, personal, age-band.
- **Curator** — a parent/guardian managing content.
- **Kid stream** — the child-facing feed (`/kid`).
- **Watch Mode** — the adult viewing surface (`/adult`).
- **Tunza Kids** — the kid-branded PWA install (separate manifest).
- **Tunza Link** — a public clean-player share link (`/watch?s=`).
- **Share target** — Android PWA integration that puts Tunza in the system share sheet.
- **Toddler lock** — the idle screen lock during playback.
- **Dormant profile** — a child locked by plan limits until the household upgrades.
- **STK Push** — Safaricom Lipa na M-Pesa prompt on the customer's phone.
- **Daraja** — Safaricom's M-Pesa developer API.
- **MWG** — Modern Web Guidance (Chrome's web-platform best-practice guides used in this codebase).

## 32. Prelaunch multi-household accounts and sessions

### The problem it fixes

Before this change, every API route fell back to `acc_david` when no account was supplied, and the entry screen loaded profiles with no account context. Anyone opening the site saw the seeded David / Amani household. Parents who registered got their own `accounts` row, but the UI never used it on the entry screen.

### Household isolation

- No route has a hard-coded household fallback anymore. Account context comes from, in order: the device session, an explicit header/query/body, or nothing.
- With no context, read endpoints return empty lists (`/api/profiles`, `/api/videos`, `/api/pools`) instead of another family's data.
- Registering creates a new account **with its own adult profile** (primary owner, named after the parent) and a unique **household code** (6 characters, e.g. `MDYJ96`). No shared defaults are copied.
- Kid usernames are only unique inside an account, so the household code is what identifies the family on a new kid device.

### Device sessions

| Property | Parent session | Kid session |
|---|---|---|
| Created by | `register`, `login` | `kid-login` |
| Lifetime | 30 days | 180 days |
| Stored on device | `tunza_session_token` (localStorage) | `tunza_session_token` + `tunza_kid_session` (localStorage) |
| Server storage | `sessions.token_hash` (SHA-256), never the raw token | same |
| Revoked by | Logout | Logout, parent logout, or deleting the profile |

The Express middleware resolves the token before every route and makes the session's account/profile authoritative, overriding client-supplied headers. The frontend attaches the token automatically in `services/api.js`.

### Login and "download" behavior

- **Parent phone/tablet:** register or sign in once with **email + PIN (4–8 digits)**. `tunza_user` + `tunza_session_token` persist in localStorage, so the installed PWA reopens signed in. The account appears in the "Accounts on this device" list on `/auth` for one-tap return (PIN still required). Unchecking "Keep me signed in" stores the session in sessionStorage and skips that list. The curator still re-locks at app close (sessionStorage), so a PIN is required to re-enter parent controls.
- **Kid device:** the parent creates the child profile (username + password), installs Tunza Kids on the kid device, and the kid signs in once with the household code + username + password. The kid session persists in localStorage, so the PWA opens straight into `/kid` for up to 180 days. A parent can end it by logging out on that device or changing/deleting the kid profile.
- **Android/Chrome:** the installed PWA shares localStorage with the browser tab, so an existing session carries into the download.
- **iOS:** the home-screen web app has separate storage from Safari. After installing, sign in once inside the installed app; it persists from then on. For a kid device this is a one-time step by the parent.
- **Shared devices:** parent and kid sessions are separate keys. The kid session is only auto-restored when no parent is signed in.

### Entry screen states

1. **No context on the device** → kid sees a household-code field; parent sees "Sign in with account" / "Create a parent account".
2. **Parent signed in** → the Kid / Parent choice with only that household's profiles.
3. **Kid session saved** → the app goes directly to the kid feed.
4. **Parent signed in on a kid device** → parent PIN controls still hide behind the avatar button.

### Related files

`server/lib/session.js`, `server/db.js` (sessions table, household_code), `server/server.js` (session middleware), `server/routes/auth.js`, `server/routes/profiles.js`, `src/services/api.js`, `src/stores/authStore.js`, `src/views/KidsAppView.vue`.

---

*End of document. Generated from the source tree of `kipdavids/tunza_family`.*
