// Service Worker for Tunza Browser Extension (Manifest V3)

chrome.runtime.onInstalled.addListener(() => {
  // Create Context Menu item
  chrome.contextMenus.create({
    id: 'tunza-send-link',
    title: 'Send to Tunza 🛡️',
    contexts: ['page', 'link', 'video']
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'tunza-send-link') {
    const targetUrl = info.linkUrl || info.srcUrl || info.pageUrl || tab?.url;
    if (!targetUrl) return;

    // Load saved settings
    chrome.storage.sync.get(['tunza_server_url', 'tunza_api_token'], async (data) => {
      const serverUrl = (data.tunza_server_url || 'http://localhost:4100').replace(/\/$/, '');
      const token = data.tunza_api_token || 'tunza_ext_dev_token_123';

      try {
        const resp = await fetch(`${serverUrl}/api/videos`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            url: targetUrl,
            category_tags: ['curated'],
            target_pool_ids: ['pool_shared']
          })
        });

        if (resp.ok) {
          // Flash green check badge on extension icon
          chrome.action.setBadgeText({ text: '✔' });
          chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
          setTimeout(() => {
            chrome.action.setBadgeText({ text: '' });
          }, 3000);
        } else {
          chrome.action.setBadgeText({ text: '!' });
          chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
          setTimeout(() => {
            chrome.action.setBadgeText({ text: '' });
          }, 4000);
        }
      } catch (err) {
        console.error('Background send error:', err);
        chrome.action.setBadgeText({ text: 'ERR' });
        chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
        setTimeout(() => {
          chrome.action.setBadgeText({ text: '' });
        }, 4000);
      }
    });
  }
});
