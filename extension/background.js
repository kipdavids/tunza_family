// Tunza Extension background (MV3)
// - Context menu: send current page/video to Tunza
// - Trusted click helper for ad-skipper content script (YouTube ignores synthetic clicks)

const attachedTabs = new Set();
const attaching = new Map();

function ensureAttached(tabId) {
  if (attachedTabs.has(tabId)) return Promise.resolve();
  if (attaching.has(tabId)) return attaching.get(tabId);
  const p = new Promise((resolve, reject) => {
    chrome.debugger.attach({ tabId }, '1.3', () => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message || 'attach failed'));
      attachedTabs.add(tabId); resolve();
    });
  }).finally(() => attaching.delete(tabId));
  attaching.set(tabId, p); return p;
}

function detach(tabId) {
  return new Promise((resolve) => {
    if (!attachedTabs.has(tabId)) return resolve();
    chrome.debugger.detach({ tabId }, () => { attachedTabs.delete(tabId); void chrome.runtime.lastError; resolve(); });
  });
}

function sendCommand(tabId, method, params) {
  return new Promise((resolve, reject) => {
    chrome.debugger.sendCommand({ tabId }, method, params, (result) => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message || 'command failed'));
      resolve(result);
    });
  });
}

async function trustedClick(tabId, x, y) {
  await ensureAttached(tabId);
  try {
    const px = Math.round(x), py = Math.round(y);
    await sendCommand(tabId, 'Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
    await sendCommand(tabId, 'Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
    await sendCommand(tabId, 'Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
  } finally {
    await detach(tabId);
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'tunza-send-link', title: 'Send to Tunza 🛡️', contexts: ['page', 'link', 'video'] });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'tunza-send-link') return;
  const targetUrl = info.linkUrl || info.srcUrl || info.pageUrl || tab?.url;
  if (!targetUrl) return;
  chrome.storage.sync.get(['tunza_server_url', 'tunza_api_token'], async (data) => {
    const serverUrl = (data.tunza_server_url || 'http://localhost:4100').replace(/\/$/, '');
    const token = data.tunza_api_token || '';
    try {
      const resp = await fetch(`${serverUrl}/api/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ url: targetUrl, category_tags: ['curated'], target_pool_ids: ['pool_shared'] })
      });
      chrome.action.setBadgeText({ text: resp.ok ? '✔' : '!' });
      chrome.action.setBadgeBackgroundColor({ color: resp.ok ? '#10b981' : '#ef4444' });
      setTimeout(() => chrome.action.setBadgeText({ text: '' }), resp.ok ? 3000 : 4000);
    } catch (err) {
      console.error('Background send error:', err);
      chrome.action.setBadgeText({ text: 'ERR' });
      chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
      setTimeout(() => chrome.action.setBadgeText({ text: '' }), 4000);
    }
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== 'trustedClick') return;
  const tabId = sender.tab && sender.tab.id;
  if (typeof tabId !== 'number') { sendResponse({ ok: false, error: 'no tab id' }); return; }
  trustedClick(tabId, Number(msg.x), Number(msg.y))
    .then(() => sendResponse({ ok: true }))
    .catch((err) => sendResponse({ ok: false, error: String(err?.message || err) }));
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => { attachedTabs.delete(tabId); });
