# Tunza 🛡️

**Family video, made safe.** Tunza is a parent-curated video platform for households: parents approve exactly which videos their kids can watch, and kids get a calm, algorithm-free feed built only from that list.

- **Live app:** https://tunza-topaz.vercel.app/
- **Full documentation:** [docs/TUNZA_SITE_GUIDE.md](docs/TUNZA_SITE_GUIDE.md)

---

## What it does

Instead of handing a child the open YouTube app, a parent builds a library inside Tunza:

- **Curated, not recommended** — a child sees only videos a parent added and assigned to their pool. No home feed, Shorts, comments, or open search.
- **Per-child isolation** — every profile has its own age band, pools and feed. Younger siblings never inherit an older child's library.
- **Parent controls behind a PIN** — 4–8 digit PINs (bcrypt-hashed) gate curator mode, settings, profile switching and approvals.
- **Toddler screen lock** — after a few idle seconds during playback the screen locks; it unlocks only by pressing and holding the padlock for 1.5 seconds. The timeout is parent-configurable (0 = off) and syncs to every kid device.
- **Multi-platform playback** — YouTube, Vimeo, TikTok, Facebook and generic links through an embed-only provider abstraction.
- **Frictionless adding** — add from the web dashboard, the desktop browser extension, the Android share sheet ("Share → Tunza"), or an iOS Shortcut.
- **Two viewing surfaces** — a minimal Kid Mode for children and a full Watch Mode for adults, plus a Curator dashboard for managing everything.
- **Clean public share links** — send one safe video to a grandparent or a class WhatsApp group; links expire by tier (1 hour guest, 24 hours free account, permanent on paid plans).

## The screens

| Route | What it is |
|---|---|
| `/` | Entry: "Who is using Tunza?" Kid login or parent sign-in |
| `/about`, `/welcome` | Marketing homepage |
| `/pricing` | Plans in KES with M-Pesa billing |
| `/simulation` | Animated parent-curation → kid-playback walkthrough |
| `/auth` | Parent register / sign in with email + PIN |
| `/profiles` | Netflix-style profile picker |
| `/curator` | Parent dashboard: library, pools, categories, profiles, billing, settings |
| `/kid` | The child's curated feed + player |
| `/adult` | TunzaWatch — adult watch mode |
| `/share-handler` | Incoming OS share intent → categorize → save |
| `/share`, `/watch` | Public safe-link generator and player |
| `/safe` | YouTube channel safety & appropriateness grader |
| `/admin` | Owner superadmin board |

## Tech stack

- **Frontend:** Vue 3, Vite, Pinia, Vue Router, Tailwind CSS v4, lucide icons
- **Backend:** Express (Node.js), mounted at both `/api` and `/tunza/api`
- **Database:** libSQL / SQLite locally, Turso in the cloud
- **Hosting:** Vercel (production), with a cPanel/DirectAdmin packaging option
- **PWA:** installable, Android share target, service worker with network-first HTML

## Run it locally

```bash
npm install

# API (Express, port 4100)
npm run server

# Frontend (Vite HTTPS, port 4322, proxies /api to 4100)
npm run dev
```

Or start both at once:

```bash
npm start
```

Open the app at `https://localhost:4322/` (the dev server uses a self-signed certificate).

Build and test:

```bash
npm run build   # production bundle
npm test        # unit tests
```

### Environment

Create the server environment file as needed:

```ini
DATABASE_URL=file:./tunza.db      # or libsql://... for Turso
TURSO_AUTH_TOKEN=                # only for Turso
PORT=4100
ADMIN_SECRET=                    # optional admin header secret
# M-Pesa Daraja (optional; sandbox simulator runs without real keys)
MPESA_ENV=sandbox
MPESA_CONSUMER_KEY=
MPESA_CONSUMER_SECRET=
MPESA_SHORTCODE=
MPESA_PASSKEY=
MPESA_CALLBACK_URL=
```

The database schema and default data are created automatically on first boot.

## Project layout

```
api/            Vercel serverless entry
src/            Vue app (views, components, stores, services, styles)
server/         Express API, database, routes, services
public/         PWA manifest(s), service worker, icons
extension/      Chrome MV3 "Send to Tunza" browser extension
```

## Deploy

- **Vercel:** `npx vercel --prod` (builds with `npm run build`; the API runs as a serverless function).
- **cPanel:** `npm run package` produces the frontend/backend/all-in-one zips. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Notes

- Built with care for children and parents, with a strong emphasis on accessibility, calm design, and a kid-safe experience.
- Product specification: [docs/](docs/).
- License: [MIT](LICENSE).
