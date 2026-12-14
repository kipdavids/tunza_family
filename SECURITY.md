# Security

Tunza handles children's profiles and family data, so security reports are
taken seriously.

## Reporting a vulnerability

Please **do not** open a public issue for a security problem.

Email the maintainers with:

- a description of the issue and its impact,
- steps to reproduce (or a proof of concept),
- the affected URL, version or commit.

You should get an acknowledgement within a few days. We will coordinate a fix
and a disclosure date with you.

## Scope

- The web app (`src/`), API (`server/`), PWA (`public/`), and extension
  (`extension/`).
- Out of scope: third-party embeds (YouTube, Vimeo, TikTok, Facebook), and
  issues that require physical access to an already-unlocked device.

## Baseline expectations

- Passwords and PINs are hashed with bcrypt.
- Device sessions store only a SHA-256 hash of the token.
- `.env` files, databases and build artifacts are never committed.
- If a secret ever leaks, rotate it immediately; removing it from git is not
  enough.
