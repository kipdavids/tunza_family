# SonarCloud Issue Report

Downloaded from **SonarCloud** for the public project `kipdavids_tunza_family`
(organization `kipdavids`).

- **Last analysis:** 2026-12-14, revision `1d4328a`
- **Total open issues:** 210
- **Security hotspots:** 0
- **Lines of code analysed:** 24,253
- **Duplication:** 3.5 %

> The SonarCloud token used to fetch this report is a credential. It was used
> only for the API calls and is not stored in this repository. Revoke or rotate
> it when you are done with it.

## Quality ratings

| Rating | Value | Meaning |
|---|---|---|
| Maintainability | A (`sqale_rating` 1.0) | 381 minutes of technical debt |
| Security | D (`security_rating` 4.0) | 28 vulnerabilities |
| Reliability | E (`reliability_rating` 5.0) | 104 bugs |

## Breakdown

| Severity | Count |
|---|---|
| BLOCKER | 2 |
| CRITICAL | 2 |
| MAJOR | 190 |
| MINOR | 16 |

| Type | Count |
|---|---|
| BUG | 104 |
| CODE_SMELL | 78 |
| VULNERABILITY | 28 |

| Language | Count |
|---|---|
| Web (HTML/Vue templates) | 150 |
| JavaScript | 56 |
| CSS | 2 |
| GitHub Actions | 2 |

---

## Issue families (all 210 issues)

### 1. `Web:InputWithoutLabelCheck` — 79 × MAJOR bug
_"input", "select" and "textarea" tags should be labeled._

Give every field an `id` and associate the visible `<label for="…">` (or
`aria-label` when there is no visible label).

<details><summary>All 79 locations</summary>

```
src/components/AuthWizardModal.vue:43, 47, 352, 356, 32, 87, 99, 22, 262, 378
src/components/ProfileModal.vue:136, 185, 62, 155, 201
src/views/AdminDashboardView.vue:267, 378, 144, 155, 166, 395, 404, 414, 423
src/views/AuthView.vue:142, 155, 223, 227, 275, 111, 124, 198, 210, 259
src/views/CuratorView.vue:1342, 208, 262, 331, 437, 1174, 1190, 1204, 1220
src/views/ProfilePickerView.vue:272, 195, 237, 251, 261, 279
extension/popup.html:67, 50, 70
src/views/KidsAppView.vue:34, 122
src/components/CancelSubscriptionModal.vue:86, 103
src/components/CategoryModal.vue:53, 89, 110
src/components/DeleteAccountModal.vue:37, 54
src/components/EditVideoModal.vue:107, 171, 188, 240
src/components/ExtensionTokenModal.vue:65
src/components/PoolModal.vue:50, 67
src/components/QuickAddModal.vue:105, 158, 220, 276, 360
src/components/VideoPlayer.vue:298
src/views/AdultWatchView.vue:118
src/views/KidModeView.vue:22
src/views/SafeView.vue:84
src/views/ShareToolView.vue:44, 83
```

</details>

### 2. `Web:S6853` — 67 × MAJOR code smell
_Label elements should have a text label and an associated control._

Same root fix as above: each `<label>` needs text and `for` pointing at the
control (or must wrap it).

<details><summary>All 67 locations</summary>

```
src/components/AuthWizardModal.vue:42, 46, 351, 355, 31, 86, 97, 21, 253, 377, 387, 406
src/components/ProfileModal.vue:106, 133, 184, 49, 61, 154, 198
src/views/AuthView.vue:141, 222, 226, 272, 110, 123, 154, 209, 258, 197
src/views/ProfilePickerView.vue:271, 194, 205, 236, 250, 260, 278, 292
src/components/CancelSubscriptionModal.vue:83
src/components/CategoryModal.vue:49, 86, 107
src/components/DeleteAccountModal.vue:34, 51
src/components/EditVideoModal.vue:48, 170, 187, 207
src/components/PoolModal.vue:49, 66, 104
src/components/QuickAddModal.vue:44, 154, 219, 243, 327
src/views/AdminDashboardView.vue:394, 403, 413, 422
src/views/CuratorView.vue:260, 1173, 1189, 1203, 1219
src/views/PricingView.vue:216
src/views/ShareHandlerView.vue:57, 82
```

</details>

### 3. `javascript:S9383` — 20 × MAJOR bug
_Promises should not be left unhandled._

Await the promise, return it, or add a rejection handler (`void` if the
rejection is intentionally ignored).

```
scripts/purge-all.cjs:4
src/components/ExtensionTokenModal.vue:231, 223
src/components/KidVideoPlayer.vue:252, 503
src/components/VideoPlayer.vue:798, 1218, 1385
src/views/AdminDashboardView.vue:483
src/views/KidsAppView.vue:327, 328, 392
src/views/SafeView.vue:614
src/views/ShareHandlerView.vue:240
src/views/ShareToolView.vue:274
src/views/WatchSharedView.vue:206, 221
extension/popup.js:236
src/components/QuickAddModal.vue:625, 631
```

### 4. `javascript:S2245` — 15 × MAJOR vulnerability
_Pseudorandom number generators should not be used in security contexts._

Use `crypto.randomUUID()` / `crypto.getRandomValues()` (server:
`crypto.randomBytes`) for anything a user could predict. The share-link
tokens are the most important ones.

```
server/routes/account.js:231
server/db.js:431
server/routes/auth.js:60, 81, 56, 72
server/routes/admin.js:295
server/routes/profiles.js:236, 243, 250
server/routes/share.js:16, 61
server/services/mpesa.js:110
server/routes/videos.js:300
src/components/AuthWizardModal.vue:655
```

### 5. `javascript:S7773` — 8 × MINOR code smell
_Prefer Number static methods over global equivalents._

```
extension/ad-skipper.js:26
server/lib/facebook.js:56
server/routes/account.js:204
server/services/safetyAnalyzer.js:459 (×2)
src/components/PinModal.vue:227
src/components/VideoPlayer.vue:742
src/views/CuratorView.vue:1939
```

### 6. `javascript:S4036` — 3 × MINOR vulnerability
_OS commands should not rely on PATH resolution._

```
scripts/package_build.cjs:28
scripts/start.cjs:41, 48
```

### 7. `githubactions:S6505` — 2 × MAJOR vulnerability
_Unrestricted package-manager scripts during install._

```
.github/workflows/ci.yml:20  (npm ci → add --ignore-scripts)
.github/workflows/ci.yml:23  (npm ci --prefix server → add --ignore-scripts)
```

### 8. `jssecurity:S5145` — 2 × MINOR vulnerability
_Logging should not be vulnerable to injection._

```
server/routes/mpesa.js:84
server/services/mpesa.js:84
```

### 9. `Web:S9379` + `autofocus` — 2 × MAJOR code smell
_DOM elements should not use the `autofocus` attribute._

```
src/views/AdultWatchView.vue:118
src/views/KidModeView.vue:22
```

### 10. Other single issues

| Rule | Severity | File:line | Meaning |
|---|---|---|---|
| `css:S9424` | **BLOCKER** | `src/views/PricingView.vue:529` | Unknown value `inherit` for `font-family` |
| `css:S4654` | **BLOCKER** | `extension/popup.css:92` | Invalid CSS property |
| `javascript:S2819` | **CRITICAL** | `src/components/KidVideoPlayer.vue:255` | `postMessage(..., '*')` — specify a target origin |
| `javascript:S2871` | **CRITICAL** | `src/views/AdultWatchView.vue:275` | `Array.sort()` without a compare function |
| `javascript:S8786` | MAJOR | `server/lib/facebook.js:85` | Regex with super-linear backtracking |
| `javascript:S6638` | MAJOR | `server/db.js:616` | Constant truthiness in `&&` |
| `jssecurity:S7044` | MAJOR | `server/lib/facebook.js:123` | Server-side request traversal via user URL |
| `javascript:S5122` | MAJOR | `server/server.js:65` | CORS allows any origin |
| `Web:S5254` | MAJOR | `extension/popup.html:2` | `<html>` missing `lang` |
| `jssecurity:S8476` | MINOR | `extension/popup.js:78` | Client-side request forgery via unsanitized server URL |
| `Web:S5725` | MINOR | `index.html:18` | Remote stylesheet without `integrity` |
| `javascript:S5689` | MINOR | `server/server.js:25` | Server discloses framework/version info |

---

## Suggested fix order

1. **Security, real risk**
   - `KidVideoPlayer.vue:255` — postMessage target origin.
   - `server/server.js:65` — restrict CORS to known origins.
   - `server/routes/share.js:16,61` and `server/lib/facebook.js:123` — crypto randomness and URL validation (only facebook.com hosts, no redirects).
   - `server/routes/mpesa.js:84` / `services/mpesa.js:84` — stop logging raw callback payloads.
   - `extension/popup.js:78` — validate the server URL scheme/host before fetching.
2. **Correctness bugs** — the two CSS blockers, the `sort()` compare function, the always-true `&&`, and the unhandled promises.
3. **Accessibility batch** — the 146 label/input findings can be fixed file-by-file: add `id` to each control and `for` to its label.
4. **Hygiene** — `Number.parseInt`, PATH-independent commands, `--ignore-scripts` in CI, remove `autofocus`.

## Re-running

SonarCloud re-analyses on every push. The full issue list is always available
at:

```
https://sonarcloud.io/project/issues?id=kipdavids_tunza_family&resolved=false
```
