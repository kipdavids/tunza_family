# Contributing

Thanks for helping Tunza.

## Setup

```bash
npm install
npm run dev        # https://localhost:4322  (frontend)
npm run server     # http://localhost:4100   (API)
```

Create `server/.env` from `server/.env.example`. Never commit it.

## Before you open a PR

1. `npm test` passes.
2. `npm run build` passes.
3. No new secrets, database files or build artifacts in the diff
   (`git status` should be clean of them).
4. The change keeps the kid surfaces free of external links and keeps
   parent-only content out of child feeds.

## Commit style

Conventional Commits, e.g.:

```
feat: add household join code to kid login
fix: exclude parent videos from kid feeds
docs: rewrite README for the Tunza app
```

## Code style

- Vue 3 `<script setup>`; keep components focused.
- Server code is CommonJS under `server/`.
- All user input is validated on the server.
- Theme values come from the CSS variables in `src/styles/main.css`, not
  hard-coded hex colours.

## Security

Please read [SECURITY.md](SECURITY.md) before reporting a vulnerability.
