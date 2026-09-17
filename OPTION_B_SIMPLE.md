# Simple 3-Step Guide: Deploying Tunza to dukadash.co.ke/tunza

Since DukaDash and Node.js are already running on your server, follow these 3 simple steps:

---

### Step 1: Upload the Frontend (in cPanel / DirectAdmin File Manager)
1. In `public_html/`, create a new folder named **`tunza`** (so the path is `public_html/tunza/`).
2. Upload **`tunza_public_html.zip`** into that `tunza/` folder.
3. Extract it right there. (You'll see `index.html`, `assets/`, and `.htaccess`).

---

### Step 2: Start the Tunza Backend on Port 4100
1. On your server, create a folder outside webroot, e.g. `/home/youruser/tunza-backend`.
2. Upload **`tunza_backend.zip`** into that folder and extract it.
3. Run:
   ```bash
   npm install --production
   PORT=4100 node server.js &
   ```
   *(Or if you use PM2: `pm2 start server.js --name tunza -- 4100`)*

---

### Step 3: Done! Visit your site
Open your browser and go to:
👉 **`https://dukadash.co.ke/tunza/`**

- **Adult PIN**: `1234` (Unlocks Curator Mode)
- **Profiles**: David, Spouse, Baby (8mo), Amani (6yo), Baraka (14yo)
