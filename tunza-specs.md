# Tunza — Family Video Curation Platform
### Full Build Prompt for AI Coding Agent

---

## 1. Project Summary

Tunza is a child-safe, curated video platform for a household with children ranging from **8 months to 15 years old**, plus adults. The problem it solves: raw YouTube screentime limits don't work — the fix isn't "less time," it's "controlled content." Tunza replaces the YouTube app as the family's video-watching surface. Parents (and eventually the household's adults collectively) curate what goes in; kids and adults pick from curated pools rather than the open YouTube feed.

Tunza already has a foundation: a Curator Mode (for parents) and Kid Mode (for children), built on the YouTube IFrame Player API. This spec extends that foundation into a full ecosystem: web app, desktop browser extension, mobile share-target integration, multi-profile accounts, and (eventually) multi-platform video sources.

**Deployment target:** Vercel (`https://tunza-topaz.vercel.app`) or a cPanel/DirectAdmin subpath/subdomain

---

## 2. Goals

1. Centralize all family video watching inside Tunza instead of native platform apps.
2. Make adding content to Tunza nearly frictionless from wherever a parent finds it (desktop browser, phone, another app).
3. Support a household account model where adults share a curation pool but can also keep individual playlists.
4. Age-band content appropriately — an 8-month-old and a 15-year-old need very different UIs and curation rules, not just a single "kids" bucket.
5. Start with YouTube as the sole content source, architected so additional platforms (Vimeo, TikTok, Facebook) can be added via official embed/API integrations only — no scraping or downloading.
6. Stabilize Tunza inside the household first — prove it's good enough to fully replace the native YouTube app for daily family use before expanding scope.
7. Commercialize Tunza for other Kenyan families once it's stable at home. This phase isn't being built now, but the data model and account structure (§3) should be designed so multi-tenancy, subscriptions, and per-household billing can be added later without a rewrite.
8. Extend into broader parental controls (screen time enforcement, device/app blocking) as a natural next step once content curation itself is solid — Tunza's content-first approach comes first, device-level controls layer on top later.

---

## 3. Core Data Model

```
Account (household)
 ├── Profiles[] (Netflix-style)
 │     ├── type: "adult" | "child"
 │     ├── age_band (for child profiles): e.g. 0-2, 3-5, 6-9, 10-12, 13-17
 │     ├── display_name, avatar
 │     └── personal_playlist_id (nullable — adults may have one, children usually don't)
 │
 ├── Pools[] (shared playlists)
 │     ├── "household_shared" pool — both adults contribute here by default
 │     └── optional per-child pools (curated subset of shared pool, or dedicated)
 │
 └── Videos[] (the actual library entries)
       ├── source_url
       ├── platform (enum: youtube | vimeo | tiktok | facebook | ...)
       ├── platform_video_id
       ├── title, thumbnail, duration (fetched via platform API/oEmbed)
       ├── category_tags[] (e.g. "children", "adults", "manners", "bedtime")
       ├── age_band_min / age_band_max (optional finer control than category alone)
       ├── added_by_profile_id
       ├── added_to_pool_id(s) — a video can belong to more than one pool
       └── created_at
```

**Key relationships to get right:**
- A video is added once but can be attached to multiple pools (e.g. shared pool + a specific child's pool).
- Adults each have their own `personal_playlist_id` even though they share `household_shared`. When either adult adds a video "to the shared pool," it must show up for both.
- Child profiles should never write directly to pools — they *select from* them. All curation is adult-side.

---

## 4. Feature Requirements

### 4.1 Curated Video Web App
- Build on the existing Curator Mode / Kid Mode split.
- Curator Mode: search/add videos, tag category + age band, assign to pool(s), review recently added, remove/edit entries.
- Kid Mode: large-tap-target, distraction-free player UI pulling only from the profile's assigned pool(s); no search bar, no related-video rabbit holes, no comments.
- Playback via the YouTube IFrame Player API (already in use) — extend the player wrapper to be platform-agnostic (see §5).

### 4.2 Desktop Browser Extension (Chrome, Firefox, Safari)
**Purpose:** Let a parent, while browsing, send any video link straight into Tunza with a category, without opening the Tunza app.

**Shared logic (Chrome + Firefox — both use the WebExtension / Manifest V3 API):**
- Context-menu entry: "Send to Tunza" on any link or on the current page (for YouTube video pages).
- Toolbar popup showing: detected URL/title/thumbnail (via oEmbed where possible), a category selector (Children / Adults, plus optional sub-tags), and a "Send" button.
- On send: authenticated `POST` to Tunza's API (`/api/videos`) with `{ url, category, profile_or_pool_target }`.
- Auth: extension should store a long-lived API token or use OAuth device-code style flow tied to the household account — avoid re-login on every browser session.

**Safari-specific:**
- Safari extensions must be packaged as a **Safari Web Extension** inside a native macOS app shell, built and signed via Xcode. The JS/HTML/CSS logic can be ~95% shared with the Chrome/Firefox build; only the packaging and distribution differ (App Store or notarized direct download).
- Plan for this as a separate build/release step, not extra feature work.

### 4.3 Mobile Share-Target Integration
**Purpose:** From any app (YouTube, browser, WhatsApp, etc.), the user taps native "Share," picks Tunza, and gets a lightweight categorization screen before the link is saved.

**Android:**
- Register the Tunza PWA as a Web Share Target via `share_target` in the manifest:
  ```json
  "share_target": {
    "action": "/share-handler",
    "method": "GET",
    "params": { "title": "title", "text": "text", "url": "url" }
  }
  ```
- `/share-handler` route: parse the incoming URL, show a minimal categorize-and-save screen, then POST to the same `/api/videos` endpoint the extension uses.

**iOS:**
- Safari/iOS does **not** support PWA share targets. Two viable paths — decide before building:
  1. **Native shell app** (or Capacitor-wrapped Tunza) that registers a proper iOS Share Extension. More work, but a real "Share → Tunza" entry in the iOS share sheet.
  2. **iOS Shortcuts workaround**: ship a pre-built Shortcut that the user adds once; it grabs the shared URL and POSTs it to the Tunza API, then deep-links into Tunza's categorize screen. Zero App Store dependency, faster to ship, slightly clunkier UX (extra "Shortcuts" step in the share sheet instead of "Tunza" directly).
- Recommendation: ship the Shortcuts workaround first as an MVP; revisit a native wrapper only if the friction proves to be a real problem.

### 4.4 Accounts & Profiles (Netflix-style)
- One household `Account`. Adults (David + spouse) are separate `Profiles` under it.
- Both adult profiles write into the same `household_shared` pool by default — this is the "shared pool" behavior.
- Each adult profile can *also* maintain a `personal_playlist` not visible to other profiles, for content they aren't ready to promote to the shared pool yet (or just personal viewing).
- Child profiles are scoped to age band; their available pool(s) are assigned by an adult, not self-selected.
- Auth: simple household login (single set of credentials) with a profile-picker screen post-login, mirroring the Netflix pattern. No need for separate logins per adult unless requested later.

### 4.5 "Only App We Use" Goal
- Ensure the player experience (search-free for kids, full curation for adults) is good enough to replace opening YouTube directly.
- This is partly a product/UX bar, partly a device-level habit (e.g., removing the YouTube app shortcut from kids' devices) — flag to David as a parallel non-code action item, not something the app itself can enforce.

### 4.6 Multi-Platform Support (Phase 2+)
See §5 for the provider abstraction. Priority order:
1. **YouTube** — already integrated via IFrame Player API.
2. **Vimeo** — has a clean, reliable embeddable Player SDK; treat as the next provider to add.
3. **TikTok** — official oEmbed/embed API exists but is restrictive (no reliable curated-autoplay experience) and prone to being changed/blocked by TikTok. Build as best-effort, not a core dependency.
4. **Facebook** — embedding requires a registered Facebook App and review for most non-public content; treat as lowest priority / possibly out of scope depending on effort-to-value.

---

## 5. Provider Abstraction (Architecture Requirement)

Do not hard-code YouTube throughout the app. Build a `VideoProvider` interface so new platforms are additive:

```
interface VideoProvider {
  matchUrl(url: string): boolean
  extractId(url: string): string
  fetchMetadata(id: string): { title, thumbnail, duration }
  getEmbedComponent(id: string): Component // or embed URL/config
}
```

- `YouTubeProvider` wraps the existing IFrame Player API logic.
- New platforms register a provider; the video-add flow calls `matchUrl()` across registered providers to detect platform automatically from a pasted link.
- Category/pool/profile logic stays entirely platform-agnostic — only playback and metadata-fetching are provider-specific.

---

## 6. API Surface (Minimum Viable)

- `POST /api/videos` — add a video: `{ url, category_tags[], target_pool_ids[], profile_id }`. Used by web app, browser extension, and mobile share handler alike — single source of truth.
- `GET /api/pools/:id/videos` — fetch a pool's playlist for playback.
- `GET /api/profiles` — list household profiles (for the profile-picker screen).
- `POST /api/auth/token` — issue a long-lived token for the browser extension (device-linked, revocable from the web app's settings).
- Auth on all endpoints must resolve to the correct `Account` → `Profile`, not just a bare user record — profile context is required for correct pool attribution.

---

## 7. Suggested Stack

Given the existing stack in use for other household/business projects (Laravel + Vue 3 + PHP), Tunza's web app and API should follow the same pattern unless there's a specific reason to diverge:
- **Backend:** Laravel (API + auth + video/provider logic)
- **Frontend:** Vue 3 (Curator Mode, Kid Mode, profile picker, share-handler page)
- **PWA layer:** Vue app with a manifest supporting `share_target` (Android) and standard installability
- **Browser extension:** vanilla JS/TS WebExtension codebase, shared between Chrome/Firefox, wrapped separately for Safari

---

## 8. Phased Build Plan

**Phase 1 — MVP**
- Data model: Account, Profiles, Pools, Videos (YouTube only)
- Curator Mode: add/tag/assign videos manually via web UI
- Kid Mode: play from assigned pool
- Household login + profile picker
- Shared pool behavior for the two adult profiles

**Phase 2 — Frictionless Adding**
- `/api/videos` endpoint finalized and token-auth'd
- Chrome + Firefox extension (shared codebase)
- Android share-target integration

**Phase 3 — iOS + Safari**
- iOS Shortcuts-based share workaround
- Safari Web Extension packaging

**Phase 4 — Multi-Platform**
- Provider abstraction refactor
- Vimeo provider
- TikTok provider (best-effort)
- Facebook provider (evaluate feasibility before committing effort)

**Phase 5 — Polish**
- Personal playlists for adult profiles
- Per-child pool curation (subset of shared pool)
- Age-band-aware UI variants (8-month-old vs 15-year-old are not the same UI)

---

## 9. Open Questions for David (resolve before/while building)

1. iOS: ship the Shortcuts workaround first, or invest directly in a native share-extension wrapper?
2. Should child profiles ever have *any* self-curation ability (e.g., a "request to add" queue an adult approves), or strictly adult-only curation?
3. For TikTok/Facebook: is "best effort, may break" an acceptable bar, or should these be deprioritized entirely until there's a robust integration path?
4. Should the household login be single shared credentials, or do the two adults want separate logins into the same account (more like true multi-user Netflix)?
