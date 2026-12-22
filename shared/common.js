'use strict';
const CP = {
  defaults: { enabled: true, googleHider: true, cookieHelper: true, exceptions: [] },
  statDefaults: { googleButtons: 0, googlePages: 0, cookieHints: 0, cookieChoices: 0 },

  normHost(value) {
    const v = String(value).trim().toLowerCase().replace(/^\*\./, '');
    if (!v || /\s/.test(v)) return '';
    try { return new URL(v.includes('://') ? v : `https://${v}`).hostname.replace(/^www\./, ''); }
    catch { return ''; }
  },
  isExcluded(host, list) {
    const h = host.replace(/^www\./, '');
    return list.some(d => h === d || h.endsWith(`.${d}`));
  },
  norm: s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(),
  labels(el) {
    return [el.textContent, el.innerText, el.value, el.getAttribute('aria-label'), el.getAttribute('title'),
      ...[...el.querySelectorAll('img[alt]')].map(i => i.alt)]
      .map(s => CP.norm(s).replace(/ (logo|icon)$/, '')).filter(Boolean);
  },
  stat(key) { browser.runtime.sendMessage({ stat: key }).catch(() => {}); },

  // Shared lifecycle of a content module: settings, exceptions, throttled observer.
  run(flag, scan, reset) {
    let active = false, timer = 0;
    const schedule = () => {
      if (timer || !active) return;
      timer = setTimeout(() => {
        timer = 0;
        if (!active) return;
        try { scan(api); } catch (e) { console.warn('Choose Privacy:', e); }
      }, 300);
    };
    const observer = new MutationObserver(schedule);
    const observe = root => observer.observe(root, {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ['aria-label', 'title', 'class', 'style', 'hidden', 'src', 'href']
    });
    const api = { observe, schedule };
    async function refresh() {
      try {
        const s = await browser.storage.local.get(CP.defaults);
        active = s.enabled && s[flag] && !CP.isExcluded(location.hostname, s.exceptions);
        observer.disconnect();
        if (!active) return reset();
        observe(document.documentElement);
        schedule();
        setTimeout(schedule, 1500);  // late shadow DOM banners
        setTimeout(schedule, 5000);
      } catch (e) { console.warn('Choose Privacy:', e); }
    }
    browser.storage.onChanged.addListener(changes => {
      if (Object.keys(changes).some(k => k in CP.defaults)) refresh();
    });
    refresh();
  }
};

if (/^https?:$/.test(location.protocol)) {
  browser.runtime.onMessage.addListener(msg => msg === 'host' ? Promise.resolve(location.hostname) : undefined);
}
