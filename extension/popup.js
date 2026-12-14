// Browser Extension Popup Logic for Tunza
let detectedUrl = '';
let detectedTitle = '';
let detectedThumb = '';
let detectedPlatform = 'generic';

// Elements
const tabSend = document.getElementById('tab-send');
const tabSettings = document.getElementById('tab-settings');
const panelSend = document.getElementById('panel-send');
const panelSettings = document.getElementById('panel-settings');

const thumbImg = document.getElementById('thumb-img');
const titleElem = document.getElementById('video-title');
const platformElem = document.getElementById('video-platform');
const poolSelect = document.getElementById('pool-select');
const btnSend = document.getElementById('btn-send');
const statusBox = document.getElementById('status-box');

const serverUrlInput = document.getElementById('server-url');
const apiTokenInput = document.getElementById('api-token');
const btnSaveSettings = document.getElementById('btn-save-settings');
const settingsStatus = document.getElementById('settings-status');

// Switch tabs
tabSend.addEventListener('click', () => {
  tabSend.classList.add('active');
  tabSettings.classList.remove('active');
  panelSend.style.display = 'block';
  panelSettings.style.display = 'none';
});

tabSettings.addEventListener('click', () => {
  tabSettings.classList.add('active');
  tabSend.classList.remove('active');
  panelSettings.style.display = 'block';
  panelSend.style.display = 'none';
});

// Tag toggling
document.querySelectorAll('.tag-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    chip.classList.toggle('selected');
  });
});

// Load configuration
function getStorage(key, defaultVal) {
  return new Promise(resolve => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      chrome.storage.sync.get([key], res => {
        resolve(res[key] || defaultVal);
      });
    } else {
      resolve(localStorage.getItem(key) || defaultVal);
    }
  });
}

function setStorage(key, val) {
  return new Promise(resolve => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      const obj = {};
      obj[key] = val;
      chrome.storage.sync.set(obj, resolve);
    } else {
      localStorage.setItem(key, val);
      resolve();
    }
  });
}

// Only ever send the API token to a plain http(s) origin.
function stripTrailingSlashes(value) {
  let out = String(value || '');
  while (out.endsWith('/')) out = out.slice(0, -1);
  return out;
}

function normalizeServerUrl(value) {
  const raw = stripTrailingSlashes(String(value || '').trim());
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.origin + stripTrailingSlashes(parsed.pathname);
  } catch (e) {
    return '';
  }
}

async function loadPools() {
  const serverUrl = normalizeServerUrl(await getStorage('tunza_server_url', 'http://localhost:4100'));
  const token = await getStorage('tunza_api_token', '');
  if (!serverUrl || !token) return;
  try {
    const resp = await fetch(`${serverUrl}/api/pools`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!resp.ok) return;
    const pools = await resp.json();
    if (!Array.isArray(pools) || pools.length === 0) return;
    const current = poolSelect.value;
    poolSelect.innerHTML = '';
    pools.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name || p.id;
      poolSelect.appendChild(opt);
    });
    if ([...poolSelect.options].some(o => o.value === current)) poolSelect.value = current;
  } catch (e) {
    // Keep static fallback options
  }
}

async function init() {
  const savedUrl = await getStorage('tunza_server_url', 'http://localhost:4100');
  const savedToken = await getStorage('tunza_api_token', 'tunza_ext_dev_token_123');

  serverUrlInput.value = savedUrl;
  apiTokenInput.value = savedToken;

  await loadPools();

  // Detect active tab
  if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
    chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
      if (tabs && tabs[0]) {
        const activeTab = tabs[0];
        detectedUrl = activeTab.url || '';
        detectedTitle = activeTab.title || 'Web Video';
        inspectUrl(detectedUrl, detectedTitle);
      }
    });
  } else {
    // Fallback for previewing popup in browser
    detectedUrl = 'https://www.youtube.com/watch?v=yCjJyiqpAuU';
    detectedTitle = 'Twinkle Twinkle Little Star';
    inspectUrl(detectedUrl, detectedTitle);
  }
}

function inspectUrl(url, pageTitle) {
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
  if (ytMatch) {
    detectedPlatform = 'youtube';
    detectedThumb = `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
    thumbImg.src = detectedThumb;
    titleElem.textContent = pageTitle.replace(' - YouTube', '');
    platformElem.textContent = 'YouTube Video Detected';
    btnSend.disabled = false;
    return;
  }

  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/i);
  if (vimeoMatch) {
    detectedPlatform = 'vimeo';
    platformElem.textContent = 'Vimeo Video Detected';
    titleElem.textContent = pageTitle;
    thumbImg.style.display = 'none';
    btnSend.disabled = false;
    return;
  }

  const tiktokMatch = url.match(/tiktok\.com/i);
  if (tiktokMatch) {
    detectedPlatform = 'tiktok';
    platformElem.textContent = 'TikTok Video Detected';
    titleElem.textContent = pageTitle;
    thumbImg.style.display = 'none';
    btnSend.disabled = false;
    return;
  }

  titleElem.textContent = pageTitle || 'Current Webpage';
  platformElem.textContent = 'No supported video stream detected on page';
  thumbImg.style.display = 'none';
  btnSend.textContent = 'Save Page Link Anyway';
}

// Save Settings
btnSaveSettings.addEventListener('click', async () => {
  const urlVal = normalizeServerUrl(serverUrlInput.value);
  const tokenVal = apiTokenInput.value.trim();

  if (!urlVal) {
    settingsStatus.className = 'status-msg status-error';
    settingsStatus.textContent = '❌ Enter a valid http(s) server URL.';
    settingsStatus.style.display = 'block';
    return;
  }

  await setStorage('tunza_server_url', urlVal);
  await setStorage('tunza_api_token', tokenVal);

  await loadPools();

  settingsStatus.className = 'status-msg status-success';
  settingsStatus.textContent = '✅ Settings saved successfully!';
  settingsStatus.style.display = 'block';

  setTimeout(() => {
    settingsStatus.style.display = 'none';
  }, 2000);
});

// Send Video
btnSend.addEventListener('click', async () => {
  if (!detectedUrl) return;

  btnSend.disabled = true;
  btnSend.textContent = 'Sending to Tunza...';
  statusBox.style.display = 'none';

  const serverUrl = normalizeServerUrl(await getStorage('tunza_server_url', 'http://localhost:4100'));
  const token = await getStorage('tunza_api_token', 'tunza_ext_dev_token_123');

  if (!serverUrl) {
    statusBox.className = 'status-msg status-error';
    statusBox.textContent = 'Invalid server URL. Check the Settings tab.';
    statusBox.style.display = 'block';
    btnSend.disabled = false;
    btnSend.textContent = 'Try Again';
    return;
  }

  const selectedTags = Array.from(document.querySelectorAll('.tag-chip.selected')).map(el => el.getAttribute('data-tag'));
  const targetPool = poolSelect.value;

  const endpoint = `${serverUrl}/api/videos`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        url: detectedUrl,
        title: titleElem.textContent,
        thumbnail: detectedThumb,
        category_tags: selectedTags,
        target_pool_ids: [targetPool]
      })
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    statusBox.className = 'status-msg status-success';
    statusBox.textContent = '🎉 Saved to Tunza!';
    statusBox.style.display = 'block';
    btnSend.textContent = 'Saved!';

    setTimeout(() => {
      window.close();
    }, 1500);
  } catch (err) {
    statusBox.className = 'status-msg status-error';
    statusBox.textContent = `Failed: ${err.message}. Check Settings tab.`;
    statusBox.style.display = 'block';
    btnSend.disabled = false;
    btnSend.textContent = 'Try Again';
  }
});

init().catch((e) => console.error('Popup init failed:', e));
