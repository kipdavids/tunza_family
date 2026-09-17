# Pushing Tunza to dukadash.co.ke/tunza — Deployment & Setup Guide

This guide provides clear, step-by-step instructions for deploying the **Tunza Family Video Curation Platform** to **`dukadash.co.ke/tunza`** (or `tunza.dukadash.co.ke`), directly mirroring the production architecture and 1-click sync flow used by the DukaDash project.

---

## 🏗️ 1. Architecture Overview

Tunza is built to deploy cleanly alongside DukaDash on your DirectAdmin / cPanel server:

1. **Frontend**: Vue 3 + Vite compiled into high-performance static assets with relative pathing (`base: './'`). This guarantees assets load flawlessly whether mounted at the root (`/`) or in a subpath (`/tunza/`).
2. **Backend**: Express.js server providing authenticated API endpoints (`/api/videos`, `/api/pools`, `/api/profiles`, `/api/metadata`, etc.) dual-mounted at both `/api` and `/tunza/api`.
3. **Database Tier**:
   - **Default (Zero-Config)**: Embedded SQLite database (`tunza.db`) powered by `@libsql/client`. Pre-seeded with David, Spouse, Baby (8mo), Amani (6yo), and Baraka (14yo) with realistic curated pools.
   - **Optional (Cloud Sync like DukaDash)**: Connects directly to Turso Cloud SQL (`libsql://...`) simply by adding `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to `.env`.
4. **1-Click Deployment Archive**: Automatically created at `tunza_cpanel_build.zip` using `node package_build.cjs`.

---

## 🚀 2. How to Build the Production Package

Whenever you make changes to Tunza in development:

```bash
cd "c:\Users\DKimutai.CIFOR-ICRAF\OneDrive - CIFOR-ICRAF\Documents\work\tunza"
node package_build.cjs
```

This script:
1. Runs `vite build` to compile the Vue 3 frontend.
2. Injects the built static bundle into `server/public/`.
3. Bundles the Express server, pre-seeded database, and public assets into **`tunza_cpanel_build.zip`** (excluding `node_modules`).

---

## 🌐 3. Deploying to dukadash.co.ke/tunza

You have three clean options for hosting Tunza on your server:

### Option A: DirectAdmin "Setup Node.js App" (Recommended)

1. Log into your **DirectAdmin** or **cPanel** control panel for `dukadash.co.ke`.
2. Go to **Setup Node.js App** -> **Create Application**:
   - **Node.js version**: 20.x or 22.x
   - **Application mode**: Production
   - **Application root**: `tunza` (or `apps/tunza`)
   - **Application URL**: `tunza` (or assign dedicated subdomain `tunza.dukadash.co.ke`)
   - **Application startup file**: `server.js`
3. Click **Create**.
4. Open the **File Manager**:
   - Upload `tunza_cpanel_build.zip` to your newly created application directory.
   - Extract `tunza_cpanel_build.zip`.
5. In **Setup Node.js App**:
   - Click **Run NPM Install** (or install dependencies: `@libsql/client`, `bcryptjs`, `cors`, `dotenv`, `express`, `jsonwebtoken`).
   - Click **Restart**.
6. If routing through Apache / reverse proxy to subpath `/tunza`:
   In your root `public_html/.htaccess` or DirectAdmin proxy configuration, route `/tunza` to the port assigned to Tunza (e.g., port `4100`):
   ```apache
   # Tunza Subpath Reverse Proxy
   RewriteRule ^tunza$ /tunza/ [R=301,L]
   RewriteCond %{REQUEST_URI} ^/tunza/(.*)$
   RewriteRule ^tunza/(.*)$ http://127.0.0.1:4100/tunza/$1 [P,L]
   ProxyPassReverse /tunza/ http://127.0.0.1:4100/tunza/
   ```

---

### Option B: Static Subfolder in public_html/tunza with Backend on Node Port

If your server already runs Node.js apps on a background port (e.g. via PM2 or systemd):
1. Extract `tunza_cpanel_build.zip` into a server directory (e.g. `/home/user/apps/tunza`).
2. Run `npm install --production` inside that directory.
3. Start the server on port 4100:
   ```bash
   PORT=4100 node server.js
   ```
4. Copy the contents of `server/public/` into `public_html/tunza/`.
5. Inside `public_html/tunza/.htaccess`, proxy the API calls to port 4100:
   ```apache
   <IfModule mod_rewrite.c>
     RewriteEngine On
     RewriteBase /tunza/

     # Proxy API calls to Node server
     RewriteRule ^api/(.*)$ http://127.0.0.1:4100/api/$1 [P,L]

     # Direct physical files
     RewriteCond %{REQUEST_FILENAME} -f [OR]
     RewriteCond %{REQUEST_FILENAME} -d
     RewriteRule ^ - [L]

     # Fallback to SPA index.html
     RewriteRule ^ index.html [L]
   </IfModule>
   ```

---

### Option C: Subdomain Deployment (tunza.dukadash.co.ke)

If you prefer a clean subdomain like `tunza.dukadash.co.ke`:
1. In DirectAdmin / cPanel, create a Subdomain **`tunza.dukadash.co.ke`**.
2. Point its document root to a new Node.js app.
3. Upload and extract `tunza_cpanel_build.zip`.
4. Install dependencies and start the app. The app automatically serves root `/` with zero subpath configuration needed!

---

## 🔑 4. Default Household Credentials

The pre-seeded database includes David's household profiles:

| Profile | Type | Age Band | Default PIN | Default Assigned Pools |
| :--- | :--- | :--- | :--- | :--- |
| **David** | Adult (Curator) | All | `1234` | All Pools + David's Private Playlist |
| **Spouse** | Adult (Curator) | All | `1234` | All Pools + Spouse's Private Playlist |
| **Baby** | Child | 0 - 2 yrs | None | Baby Sensory & Lullabies |
| **Amani** | Child | 6 - 9 yrs | None | Junior STEM & Stories, Shared Pool |
| **Baraka** | Teen | 13 - 17 yrs | None | Teen Coding & Docs, Shared Pool |

> **Adult PIN**: `1234` unlocks Curator Mode and allows exiting Kid Mode.

---

## 💻 5. Installing the Desktop Browser Extension

The desktop extension is located in the **`extension/`** folder:

1. Open Chrome or Edge and go to `chrome://extensions` (or `edge://extensions`).
2. Toggle on **Developer mode** in the top right.
3. Click **Load unpacked** and select the `tunza/extension` folder.
4. Click the **Tunza (🛡️)** icon in your browser toolbar -> click **Settings**:
   - **Server URL**: `https://dukadash.co.ke/tunza` (or `http://localhost:4100`)
   - **API Token**: `tunza_ext_dev_token_123` (or generate a custom one from Tunza -> Curator Mode -> Browser Extension)
5. Now, whenever you watch any YouTube, Vimeo, or TikTok video:
   - Click the toolbar icon to save with tags and pool selection.
   - Or right-click any video/link and select **"Send to Tunza 🛡️"**.

---

## 📱 6. Mobile Share Integration

### Android Native Share Target (PWA)
1. Open `https://dukadash.co.ke/tunza` in Google Chrome on your Android phone.
2. Tap the browser menu (three dots) -> **Install app** / **Add to Home screen**.
3. Once installed, open YouTube, TikTok, or Twitter:
   - Tap **Share** -> pick **Tunza**.
   - Tunza opens its quick-save screen to tag and assign the video to your household pools in 2 taps.

### iOS / iPadOS Shortcut Workaround
1. Open the **Shortcuts** app on iOS.
2. Create a new Shortcut with **"Receive URLs from Share Sheet"**.
3. Add action: **Get contents of URL**:
   - **URL**: `https://dukadash.co.ke/tunza/api/videos`
   - **Method**: `POST`
   - **Headers**:
     - `Content-Type`: `application/json`
     - `Authorization`: `Bearer tunza_ext_dev_token_123`
   - **Request Body (JSON)**:
     - `url`: `Shortcut Input`
     - `category_tags`: `["curated"]`
     - `target_pool_ids`: `["pool_shared"]`
4. Name the shortcut **"Send to Tunza"**. Now tap Share in YouTube or Safari and pick "Send to Tunza"!

---

## 🛠️ 7. Local Development Quick Reference

To launch both backend and frontend locally with live hot-reload:

```bash
cd "c:\Users\DKimutai.CIFOR-ICRAF\OneDrive - CIFOR-ICRAF\Documents\work\tunza"
node start.cjs
```

- Web App: `http://localhost:5174`
- Backend API: `http://localhost:4100`
- Subpath Test: `http://localhost:4100/tunza`
- Healthcheck: `http://localhost:4100/api/health`
