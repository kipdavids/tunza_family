# Tunza homepage + product preview — current state

Two marketing views remain: the homepage (`/`) and the product preview (`/simulation`). They share **one** navigation.

## One menu

`src/components/SiteHeader.vue` is the only header definition. It is rendered by both `LandingView.vue` and `SimulationView.vue`; neither view defines its own nav or mobile drawer any more. The shared menu is a sticky dark-green bar with brand, How it works / Why Tunza / Compare / FAQ / See the app, a Sign in button, and a mobile `[popover]` drawer controlled by `commandfor` / `command="toggle-popover"`.

## `/simulation` now showcases the real login

The old view was a three-tab "interactive suite" (fake simulator, link generator, safety grader) with a second, conflicting menu. It is replaced with a calm, Kivvie-inspired product preview:

- Left: oversized headline and three factual points about the account.
- Right: a faithful rendering of the real login card — "Welcome Back", Continue with Google, email and password fields, and "Sign In to Sanctuary".
- The form and Google button hand off to the real login route `/auth?mode=login`, carrying the entered email along. A short note makes clear that sign-in happens on the real page.
- Below: "Three steps to a calmer feed" (create a profile → approve channels → hand over the app) and a final CTA.
- No tabs, no fake tools, no duplicate header.

The real login is `src/views/AuthView.vue`, which still owns the actual authentication UI and flow.

## Design references

- Kivvie (https://kivvie.app/) — dark forest hero, cream/sage sections, oversized type, pill labels, white cards.
- GitHub references used for design only: markmead/hyperui (Tailwind v4 sections), nolly-studio/cult-ui (motion), tailwindlabs/headlessui (accessible primitives), leoMirandaa/shadcn-vue-landing-page (Vue structure).

## Verified

- `npm run build` passes.
- `/` and `/simulation` each render exactly one `.site-header` and one mobile menu popover.
- Preview form submits to `#/auth?mode=login&email=...` and the real login renders "Welcome Back".
- Header links to `#why` scroll to the correct section on the homepage.
- FAQ is 5 native exclusive `<details>`; mobile popover opens via the invoker with `aria-expanded` synced.
- Server: `npm run dev` on http://localhost:4322/.
