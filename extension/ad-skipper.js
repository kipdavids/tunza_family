// Tunza ad-skip helper (best-effort). Runs in YouTube/Vimeo pages/embeds.
// Based on the "YouTube Ad Delay Skipper" concept: detect skip button, wait briefly, click.
const SKIP_DELAY_MS = 1500;

const SKIP_SELECTORS = [
  '.ytp-skip-ad-button',
  '.ytp-ad-skip-button-modern',
  '.ytp-ad-skip-button',
  '.ytp-ad-skip-button-container button',
  '.videoAdUiSkipButton',
  '.ytp-ad-overlay-close-button',
  // Vimeo ad/overlay skip/close patterns (best-effort; Vimeo markup varies)
  '[class*="skip"] button',
  'button[aria-label*="Skip"]',
  'button[aria-label*="skip"]',
  '.vp-ad-skip',
  '.vjs-skip-ad-button'
];

let pendingTimer = null;
const attempted = new WeakSet();

function isVisible(el) {
  if (!el || !el.isConnected) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number.parseFloat(style.opacity) === 0) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findSkipButton() {
  for (const sel of SKIP_SELECTORS) {
    let nodes = [];
    try { nodes = document.querySelectorAll(sel); } catch (e) { continue; }
    for (const btn of nodes) {
      const label = (btn.getAttribute('aria-label') || btn.textContent || '').toLowerCase();
      // Avoid clicking random "skip" controls unrelated to ads where possible
      if (sel.includes('skip') || label.includes('skip') || btn.className.toString().toLowerCase().includes('ad')) {
        if (isVisible(btn)) return btn;
      }
    }
  }
  return null;
}

function requestTrustedClick(btn) {
  const rect = btn.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  try {
    chrome.runtime?.sendMessage?.({ type: 'trustedClick', x, y }, (resp) => {
      if (chrome.runtime?.lastError || !resp?.ok) {
        try { btn.click(); } catch (e) {}
      }
    });
  } catch (e) {
    try { btn.click(); } catch (_) {}
  }
}

function checkForSkipButton() {
  const btn = findSkipButton();
  if (!btn) {
    if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
    return;
  }
  if (attempted.has(btn) || pendingTimer) return;
  pendingTimer = setTimeout(() => {
    pendingTimer = null;
    const current = findSkipButton();
    if (current && !attempted.has(current)) {
      attempted.add(current);
      requestTrustedClick(current);
    }
  }, SKIP_DELAY_MS);
}

const observer = new MutationObserver(checkForSkipButton);
observer.observe(document.documentElement || document.body, {
  childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class']
});
setInterval(checkForSkipButton, 1000);
checkForSkipButton();
