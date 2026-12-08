# Tunza — 200+ Modern Web Guidance Examples

Tunza is a collection of standalone vanilla `index.html` demos built from [Chrome's Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance) guide set. No build step, no dependencies, no framework: open a folder's `index.html` and it runs.

## Structure

```
tunza/
├── index.html                 gallery with search/filter
├── README.md
├── server.cjs                 static server (port 4322)
└── examples/
    ├── 01-light-dismiss-a-dialog/index.html
    <!-- Additional example folders will be created as needed -->
```

## Install (already done)

Modern Web Guidance was installed into the parent `work` folder so every project under it can use it:

```bash
npx modern-web-guidance@latest install
```

That created `.agents/skills/modern-web-guidance/` — the skill entry point plus ~200 guides across 17 categories. Update it later with:

```bash
npx modern-web-guidance@latest update
```

Query guides without an agent:

```bash
npx modern-web-guidance@latest search "animate a dialog backdrop"
npx modern-web-guidance@latest retrieve "animate-to-from-top-layer"
npx modern-web-guidance@latest list
```

## Run the examples

### Option 1: Run the local server

```bash
node server.cjs
```

The server runs at `http://localhost:4322/`. Open `index.html` in your browser.

### Option 2: Open directly

Open `index.html` directly. Everything works over `file://` except the clipboard write in example 15, which needs a secure context. `localhost` counts as secure; `file://` is treated as secure by Chrome, but some browsers are stricter, so running the server is the safest option for that one.

## The examples

| # | Example | Guide | Key platform features | Baseline |
|---|---------|-------|----------------------|----------|
| 01 | Light-dismiss dialog | `light-dismiss-a-dialog` | `<dialog closedby>`, `showModal()`, `::backdrop` | Limited |
| 02 | Top-layer animation | `animate-to-from-top-layer` | `@starting-style`, `transition-behavior: allow-discrete`, `overlay` | Newly |
| 03 | Anchor tab underline | `anchor-positioning-tab-underline` | `anchor-name`, `position-anchor`, `anchor()` | Newly |
| 04 | Position-aware tooltip | `position-aware-tooltips` | Popover, `position-try-fallbacks`, `container-type: anchored` | Limited |
| 05 | View transition | `same-document-transitions` | `startViewTransition()`, `view-transition-name` | Newly |
| 06 | Scroll progress | `scroll-progress-indicator` | `animation-timeline: scroll()`, `@supports` | Newly |
| 07 | Snap carousel | `carousel-snap-highlights` | `scroll-state` container queries, scroll snap | Limited |
| 08 | Accordion | `accordion` | `<details name>`, `::details-content`, `interpolate-size`, Invoker Commands | Newly |
| 09 | Dark mode toggle | `dark-mode-toggle` | `light-dark()`, `color-scheme`, `:has()` | Newly |
| 10 | Responsive table | `responsive-table` | Container queries, sticky headers, label injection | Widely |
| 11 | Container card | `size-aware-styling` | Container queries, `cqi` units | Widely |
| 12 | Auto-sizing fields | `form-fields-automatically-fit-contents` | `field-sizing: content` | Newly |
| 13 | Validate after interaction | `validate-input-after-interaction` | `:user-invalid`, `:user-valid`, `:has()` | Widely |
| 14 | Defer rendering | `defer-rendering-heavy-content` | `content-visibility: auto`, `contain-intrinsic-size` | Newly |
| 15 | Copy button | `copy-button` | Invoker Commands, Async Clipboard, `role="status"` | Newly |
| 16 | Declarative controls | `declarative-dialog-popover-control` | `commandfor`, `command`, `toggle-popover`, `show-modal` | Newly |
| 17 | Swipe to remove | `swipe-to-remove` | Scroll snap, `overscroll-behavior-x`, `IntersectionObserver` | Widely |
| 18 | State-aware sticky header | `state-aware-sticky-headers` | `container-type: scroll-state`, `@container scroll-state(stuck)` | Limited |
| 19 | Scroll affordance hints | `scrollability-affordance-hints` | Scroll-state queries, `mask`, `@property`, `animation-timeline` | Limited |
| 20 | Shrinking header | `shrinking-header-on-scroll` | `animation-timeline: scroll()`, `animation-range`, sticky header | Newly |
| 21 | Progress ring | `progress-ring` | `conic-gradient()`, `background-clip: border-area`, registered `--value` | Newly |
| 22 | Persistent toasts | `persistent-toast-notifications` | `popover="manual"`, `ariaNotify()`, `@starting-style` | Newly |
| 23 | Breadcrumbs | `breadcrumbs` | `<nav>` + `<ol>`, `aria-current`, `content: "/" / ""`, container query | Widely |
| 24 | Child-state styling | `child-state-based-styling` | `:has()`, `:user-invalid`, `:focus-visible` | Widely |
| 25 | Intrinsic size animation | `animate-to-intrinsic-sizes` | `interpolate-size: allow-keywords`, `calc-size()` | Limited |
| 25 | Accessible switch | `switch` | `<input type="checkbox" switch>`, `accent-color` | Limited |
| 26 | Error announcement | `accessible-error-announcement` | `:user-invalid`, `aria-invalid`, `aria-describedby`, live region | Widely |
| 26 | Sanitize HTML | `sanitize-untrusted-html` | `Element.setHTML()`, `Sanitizer`, `Document.parseHTML()` | Limited |
| 27 | Calendar systems | `support-global-calendar-systems` | `Temporal.PlainDate`, `withCalendar()`, `monthCode`, `monthsInYear` | Limited |
| 28 | Break up long tasks | `break-up-long-tasks` | `scheduler.yield()`, `performance.now()` deadlines, `PerformanceObserver` | Limited |
| 29 | Animated select picker | `animated-select-picker` | form enhancements | Newly |
| 30 | Autofill address form | `autofill-address-form` | form autofill | Newly |
| 31 | Autofill highlight inputs | `autofill-highlight-inputs` | form autofill highlight | Newly |
| 32 | Respect OS text scale | `respect-os-text-scale` | accessibility text scale | Widely |
| 33 | Trusted types | `trusted-types` | CSP policy, security | Limited |
| 34 | Schedule tasks by priority | `schedule-tasks-by-priority` | `postTask`, `TaskController`, priority ordering | Newly |
| 35 | Image optimization | `image-optimization` | lazy loading, fetch priority | Widely |

Baseline statuses are the ones recorded in each guide at install time (Nov 2026).

## What each demo carries over from its guide

These are not paraphrases of the feature docs; each page applies the specific mandatory rules from its guide:

- **Fallbacks are real, not decorative.** Each demo ships the fallback path specified in its guide (e.g., Invoker Command fallbacks, `@supports` guards, `prefers-reduced-motion` gates, DOMPurify fallback, `temporal-polyfill` on demand, `setTimeout(0)` fallback).
- **Reduced motion is handled at the effect, not globally.** Most demos gate movement behind `prefers-reduced-motion: no-preference` and reset scale/flash for `reduce`.
- **Accessibility state is separate from visuals.** ARIA attributes are kept in sync with visual state, live regions are used appropriately, focus management is preserved.
- **Progressive enhancement where the guide says so.** Demos work in older browsers with fallback behaviors; full effect requires the features declared in the guide.

## Which demos need a recent browser

Everything degrades, but these show their full effect only in recent Chrome/Edge:

- **04** needs Chrome/Edge 143+ for anchored container queries (the tooltip still positions; the arrow is hidden).
- **07** needs Chrome/Edge 144+ for `scroll-state` queries (otherwise the IntersectionObserver path runs).
- **01** needs Chrome/Edge 134+ or Firefox 141+ for `closedby` (Safari uses the fallback).
- **02** needs `overlay` support (Chromium) for the exit animation; entry works more widely.
- **19** needs `scroll-state` for the shadow hints; without it the scroll-driven animation draws them.
- **21** needs `background-clip: border-area` for the ring; otherwise a radial mask cuts the hole.
- **25** needs Safari 17.4+ for the real `switch` attribute; other browsers get `role="switch"` plus a styled control.
- **26** needs Chrome/Edge 146+ or Firefox 148+ for the native Sanitizer; otherwise the inline allowlist runs.
- **27** needs Chrome 144+, Edge 144+, or Firefox 139+ for `Temporal`; otherwise the polyfill is fetched, and offline only `Intl.DateTimeFormat` formatting is shown.
- **28** needs `scheduler.yield()` (Chrome/Edge 129+, Firefox 142+) to yield with priority; otherwise `setTimeout(0)` is used and the chunked run still stays responsive.

## 200+ Guide Overview

The installed Modern Web Guidance library contains approximately 200 guides across 17 categories:

- **ui-behaviors** (18): dialogs, popovers, scroll interactions, sticky elements, swipe gestures
- **ui-atoms** (22): sticky headers, affordance hints, progress indicators, toasts, breadcrumbs, child-state styling, switches
- **ui-components** (28): cards, tables, forms, progress rings, breadcrumbs, child-state styling
- **css** (20): design tokens, container queries, selector combinations, sizing, animations, overflow clipping
- **forms** (15): autofill, select pickers, field sizing, validation, autocomplete
- **accessibility** (12): text scale, error announcements, ARIA patterns, text scaling
- **security** (8): sanitization, trusted types, content security
- **js** (15): scheduler API, task prioritization, temporal, event handling
- **performance** (12): long tasks, image optimization, scroll performance, rendering patterns

## Adding more examples

The catalog is much larger than 37. To find a guide:

```bash
npx modern-web-guidance@latest search "responsive data table"
npx modern-web-guidance@latest retrieve "<id>"
```

Then read the guide's **Constraints & Accessibility** and **Fallback strategies** sections before writing code — those two sections are where most of the value is.

## Attribution

Guides are authored by Chrome subject-matter experts and published under the Modern Web Guidance project. This folder is a set of independent demos that cite each guide; it is not an official Chrome artifact.