# Changelog

All notable changes to Tunza are recorded here. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/), versioning is semantic.

## [Unreleased]

### Added
- Per-household isolation: no API route falls back to a shared default family.
- Device sessions for parents (30 days) and kids (180 days); only token hashes
  are stored server-side.
- Household join code and kid login by code + username + password.
- Parent / kid audience separation when adding or editing videos.
- Parent profiles can be created from the dashboard with their own PIN.
- Kid category chips are derived from the tags actually present in the
  child's shared library.
- Show/hide toggle for credential fields on the auth screens.
- `/about` marketing page; `/welcome` remains an alias.
- Household join code shown in Curator settings.

### Changed
- Auth is email + credential based; Google sign-in was removed from the UI.
- Login copy simplified to "Sign in".
- Saved accounts per device ("continue as") with an optional
  "Keep me signed in" switch.

### Fixed
- Parent entry "Sign in" now opens the sign-in form instead of registration.
- Facebook playback in Watch Mode uses the same embed as curator mode.
- M-Pesa callback and invoice contact details no longer point at an unrelated
  project domain.

### Security
- `.env`, databases, zip packages and generated `server/public` output are no
  longer tracked by git.
- Security headers and a rate limit on credential endpoints were added.
- PIN attempt lockout on parent verification.
