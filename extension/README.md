# Tunza Desktop Browser Extension

This extension allows parents to send YouTube, Vimeo, or TikTok videos directly into the Tunza Family Video platform with 1 click, right from their desktop browser.

---

## 🚀 How to Install

### 1. Google Chrome, Microsoft Edge, Brave, or Opera

1. Open your browser and navigate to:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
2. Toggle on **Developer mode** (switch located at the top-right corner).
3. Click the **Load unpacked** button.
4. Select this directory:
   ```
   c:\Users\DKimutai.CIFOR-ICRAF\OneDrive - CIFOR-ICRAF\Documents\work\tunza\extension
   ```
5. The **Tunza** extension icon (🛡️) will appear in your browser toolbar! Pin it for quick access.

### 2. Mozilla Firefox

1. Open Firefox and go to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**
3. Select `manifest.json` inside this directory.

### 3. Safari (macOS)

Safari requires Web Extensions to be wrapped inside a lightweight macOS app container using Xcode:
1. Open Terminal on macOS:
   ```bash
   xcrun safari-web-extension-converter /path/to/tunza/extension --project-location ~/TunzaSafariExtension
   ```
2. Open the generated Xcode project and click **Run**.
3. In Safari Settings -> Extensions, enable the **Tunza** extension.

---

## ⚙️ Initial Configuration

1. Click the Tunza icon in your browser toolbar.
2. Click the **Settings** tab.
3. Configure:
   - **Tunza Server URL**:
     - Local dev: `http://localhost:4100`
     - Production: `https://tunza-topaz.vercel.app`
   - **API Bearer Token**: Paste the token generated from Tunza's Curator Mode (default dev token: `tunza_ext_dev_token_123`).
4. Click **Save Settings**.

---

## 🎯 How to Use

1. **Toolbar Popup**: While viewing any YouTube video, click the Tunza extension icon in your toolbar. The video title and thumbnail will auto-detect. Select your categories (e.g. Bedtime, STEM) and target pool, then click **"Save to Tunza"**.
2. **Context Menu**: Right-click any video or link on the web and select **"Send to Tunza 🛡️"**. A green checkmark badge will confirm the video has been added to your household's shared pool!
