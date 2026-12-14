/**
 * MWG service — Modern Web Guidance patterns shared across the Tunza UI.
 *
 * Each export maps to one guide and always provides the guide's documented
 * fallback. Nothing here assumes a network connection or a build-time polyfill.
 */

/* -------------------------------------------------------------------------- */
/* same-document-transitions                                                  */
/* -------------------------------------------------------------------------- */
export function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Run `update` inside a view transition when the browser supports it.
 * Falls back to calling `update` directly (Safari, reduced-motion users).
 */
export function startViewTransition(update) {
  if (!document.startViewTransition || prefersReducedMotion()) {
    return Promise.resolve(update());
  }
  try {
    return document.startViewTransition(update).finished.catch(() => {});
  } catch {
    return Promise.resolve(update());
  }
}

/* -------------------------------------------------------------------------- */
/* break-up-long-tasks                                                        */
/* -------------------------------------------------------------------------- */
/** Yield to the main thread. scheduler.yield() where available, setTimeout elsewhere. */
export async function yieldToMain() {
  if ('scheduler' in window && 'yield' in window.scheduler) {
    await scheduler.yield();
  } else {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/* -------------------------------------------------------------------------- */
/* transient-toast-notifications + accessible-error-announcement              */
/* -------------------------------------------------------------------------- */
let announcer = null;

/** Announce through ariaNotify() where supported, otherwise one polite region. */
export function announce(message, { priority = 'normal' } = {}) {
  if (document.body?.ariaNotify) {
    document.body.ariaNotify(message, { priority });
    return;
  }
  if (!announcer) {
    announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.setAttribute('role', 'status');
    announcer.className = 'visually-hidden';
    document.body.append(announcer);
  }
  // Clear first so repeated identical messages are still announced.
  announcer.textContent = '';
  setTimeout(() => { announcer.textContent = message; }, 80);
}

const toastRegionId = 'mwg-toast-region';

function ensureToastRegion() {
  let region = document.getElementById(toastRegionId);
  if (!region) {
    region = document.createElement('div');
    region.id = toastRegionId;
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', 'Notifications');
    region.style.position = 'fixed';
    region.style.inset = '0';
    region.style.pointerEvents = 'none';
    region.style.zIndex = '1199';
    document.body.append(region);
  }
  return region;
}

function stackToasts(region) {
  const open = [...region.querySelectorAll('.mwg-toast')].filter((el) => el.matches(':popover-open'));
  open.forEach((toast, index) => toast.style.setProperty('--i', String(open.length - 1 - index)));
}

function dismissToast(toast) {
  clearTimeout(toast._mwgDismissTimer);
  if (toast.matches?.(':popover-open')) toast.hidePopover?.();
  else toast.remove();
}

/** Show a non-critical toast; replace older notices and dismiss after four seconds. */
export function showToast({ title, body, tone = 'info' } = {}) {
  const region = ensureToastRegion();

  // A fresh update replaces the old toast so confirmations never cover newer work.
  region.querySelectorAll('.mwg-toast').forEach(dismissToast);

  const toast = document.createElement('div');
  toast.className = 'mwg-toast';
  toast.setAttribute('popover', 'manual');
  toast.dataset.tone = tone;

  const heading = document.createElement('strong');
  heading.textContent = title ?? '';
  const text = document.createElement('span');
  text.textContent = body ?? '';
  text.style.display = 'block';
  text.style.fontSize = '.82rem';
  text.style.opacity = '.8';

  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', `Dismiss ${title ?? 'notification'}`);
  close.style.cssText = 'float:right;border:0;background:none;color:inherit;cursor:pointer;font-size:1.1rem;line-height:1';
  close.addEventListener('click', () => dismissToast(toast));

  toast.append(close, heading, text);
  toast.addEventListener('toggle', (event) => {
    if (event.newState === 'closed') {
      clearTimeout(toast._mwgDismissTimer);
      toast.remove();
      stackToasts(region);
    }
  });

  region.append(toast);
  if (typeof toast.showPopover === 'function') {
    toast.showPopover();
  } else {
    // Fallback for browsers without the Popover API.
    toast.style.display = 'block';
    toast.style.opacity = '1';
    toast._mwgDismissTimer = setTimeout(() => dismissToast(toast), 4000);
  }
  if (typeof toast.showPopover === 'function') {
    toast._mwgDismissTimer = setTimeout(() => dismissToast(toast), 4000);
  }
  stackToasts(region);
  announce(`${title ?? ''}. ${body ?? ''}`);
  return toast;
}

/* -------------------------------------------------------------------------- */
/* declarative-dialog-popover-control                                         */
/* -------------------------------------------------------------------------- */
/** Delegate command/commandfor to DOM methods on browsers without Invoker Commands. */
export function installCommandFallback() {
  if ('commandForElement' in HTMLButtonElement.prototype) return;

  document.addEventListener('click', (event) => {
    const button = event.target.closest?.('button[command][commandfor]');
    if (!button) return;
    const target = document.getElementById(button.getAttribute('commandfor'));
    if (!target) return;

    switch (button.getAttribute('command')) {
      case 'show-modal': target.showModal?.(); break;
      case 'close': target.close?.(); break;
      case 'toggle-popover':
        if (target.matches?.(':popover-open')) target.hidePopover?.();
        else target.showPopover?.();
        break;
      case 'show-popover': target.showPopover?.(); break;
      case 'hide-popover': target.hidePopover?.(); break;
    }
  });
}

/* -------------------------------------------------------------------------- */
/* accessible-error-announcement                                              */
/* -------------------------------------------------------------------------- */
/** Keep aria-invalid and aria-describedby in step with :user-invalid. */
export function syncAria(el, { announceError = false } = {}) {
  if (!el?.matches?.('input, select, textarea')) return false;

  const invalid = el.matches(':user-invalid');
  const errorId = el.dataset.error;
  const errorNode = errorId ? document.getElementById(errorId) : null;

  if (invalid) {
    el.setAttribute('aria-invalid', 'true');
    if (errorNode) {
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
      el.setAttribute('aria-describedby', [...ids, errorId].join(' '));
    }
    if (announceError) announce(`${el.labels?.[0]?.textContent ?? 'Field'}: ${errorNode?.textContent ?? 'invalid'}`);
    return true;
  }

  if (el.getAttribute('aria-invalid') === 'true') {
    el.setAttribute('aria-invalid', 'false');
    if (errorNode) {
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/).filter((id) => id && id !== errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    }
  }
  return false;
}

/* -------------------------------------------------------------------------- */
/* support-global-calendar-systems                                            */
/* -------------------------------------------------------------------------- */
let temporalReady = null;

/** Format a date with Temporal when available, otherwise Intl.DateTimeFormat. */
export async function formatLocalizedDate(date, calendar = 'gregory') {
  const supported = (() => {
    try { return Intl.supportedValuesOf('calendar').includes(calendar); }
    catch { return true; }
  })();
  if (!supported) calendar = 'gregory';

  if (!temporalReady) {
    temporalReady = (async () => {
      if (globalThis.Temporal) return globalThis.Temporal;
      try {
        const mod = await Promise.race([
          import('https://esm.sh/temporal-polyfill'),
          new Promise((resolve) => setTimeout(() => resolve(null), 2500)),
        ]);
        if (mod?.Temporal) {
          globalThis.Temporal = mod.Temporal;
          return mod.Temporal;
        }
      } catch { /* offline — stay on the Intl path */ }
      return null;
    })();
  }

  const Temporal = await temporalReady;
  const locale = `en-u-ca-${calendar}`;
  if (Temporal) {
    const plain = Temporal.PlainDate.from(date).withCalendar(calendar);
    return plain.toLocaleString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  }
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`));
}

/* -------------------------------------------------------------------------- */
/* copy-button                                                                */
/* -------------------------------------------------------------------------- */
/** Copy text with the Async Clipboard API and a textarea fallback. */
export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through */ }

  // Fallback for non-secure contexts.
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;left:-9999px;top:0';
  document.body.append(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  area.remove();
  return ok;
}

/* -------------------------------------------------------------------------- */
/* state-aware-sticky-headers (fallback only)                                 */
/* -------------------------------------------------------------------------- */
/** Add .is-stuck to a sticky element when scroll-state queries are unavailable. */
export function watchSticky(element) {
  if (CSS.supports?.('container-type', 'scroll-state')) return () => {};
  const scroller = element.closest('[data-scroll-root]') ?? window;
  const onScroll = () => {
    const top = element.getBoundingClientRect().top;
    element.classList.toggle('is-stuck', top <= (element.dataset.stickyOffset ?? 0) + 1);
  };
  scroller.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  return () => scroller.removeEventListener('scroll', onScroll);
}

/* -------------------------------------------------------------------------- */
/* schedule-tasks-by-priority                                                 */
/* -------------------------------------------------------------------------- */
/** Run low-priority work through postTask when available. */
export async function runBackground(task) {
  if ('scheduler' in window && 'postTask' in window.scheduler) {
    try { return await scheduler.postTask(task, { priority: 'background' }); }
    catch { /* TaskController abort or unsupported options — run inline */ }
  }
  return task();
}
