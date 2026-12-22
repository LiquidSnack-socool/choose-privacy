'use strict';
(() => {
  // This module never clicks anything: it only outlines a button and shows a hint.
  const X = '(strictly )?(necessary|essential|required)';
  const RU = '( cookie| cookies| куки| файлы cookie)?';
  const REJECT = new RegExp(`^((reject|decline|deny|refuse) all( cookies)?|(reject|decline|deny) (all )?(non essential|optional|unnecessary)( cookies)?|(accept|allow|use) (only )?${X}( cookies)?( only)?|only ${X}( cookies)?|${X}( cookies)? only|отклонить (все|необязательные)${RU}|((принять|разрешить) )?только (строго )?(необходимые|обязательные)${RU})$`);
  const SHORT = /^(reject|decline|deny|refuse|disagree|отклонить|отказаться)( |$)/;
  const ACCEPT_ALL = /(accept|allow) all|принять все|разрешить все/;
  const ACCEPT = /accept|allow|agree|got it|^ok$|принять|разрешить|соглас|хорошо/;
  const KNOWN = '#onetrust-reject-all-handler, .ot-pc-refuse-all-handler, #CybotCookiebotDialogBodyButtonDecline, #CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll, [data-testid="uc-deny-all-button"], #didomi-notice-disagree-button, .cky-btn-reject, .cmplz-deny';
  const CMP = '#onetrust-banner-sdk, #onetrust-pc-sdk, #CybotCookiebotDialog, #didomi-notice, .cky-consent-container, .cmplz-cookiebanner';
  const GENERIC = '[id*="cookie" i], [class*="cookie" i], [id*="consent" i], [class*="consent" i], [role="dialog"], [role="alertdialog"], [aria-modal="true"]';
  const BUTTONS = 'button, a, [role="button"], input[type="button"], input[type="submit"]';

  const marked = new Map();      // button -> previous inline outline
  const listening = new WeakSet();
  let toast = null, toastShown = false, unsureSince = 0;

  const visible = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

  function isReject(el) {
    const labels = CP.labels(el);
    if (labels.some(l => ACCEPT_ALL.test(l))) return false;
    return labels.some(l => REJECT.test(l) || (el.matches(KNOWN) && SHORT.test(l)));
  }

  function banners(api) {
    const roots = [...document.querySelectorAll(CMP)];
    document.querySelectorAll('#usercentrics-root, #usercentrics-cmp-ui').forEach(host => {
      if (host.shadowRoot) { api.observe(host.shadowRoot); roots.push(host.shadowRoot); }
    });
    document.querySelectorAll(GENERIC).forEach(el => {
      if (el === document.body || el === document.documentElement) return;
      const text = el.textContent;
      if (text.length < 5000 && /cookie|куки/i.test(text)) roots.push(el);
    });
    return roots;
  }

  function highlight(btn) {
    if (marked.has(btn)) return;
    marked.set(btn, [btn.style.outline, btn.style.outlineOffset]);
    btn.style.setProperty('outline', '3px solid #2f8f7b', 'important');
    btn.style.setProperty('outline-offset', '2px', 'important');
    if (listening.has(btn)) return;
    listening.add(btn);
    btn.addEventListener('click', e => {
      if (e.isTrusted && marked.has(btn)) CP.stat('cookieChoices');
    }, { capture: true });
  }

  function showToast(text) {
    if (toastShown) return;
    toastShown = true;
    toast = document.createElement('div');
    const root = toast.attachShadow({ mode: 'closed' });
    root.innerHTML = `<style>
      div{position:fixed;left:16px;bottom:16px;z-index:2147483647;max-width:280px;padding:12px 36px 12px 14px;border-radius:8px;background:#1f2624;color:#f4f6f5;font:13px/1.45 system-ui,sans-serif;box-shadow:0 4px 18px #0004}
      button{position:absolute;top:6px;right:6px;border:0;background:none;color:inherit;font-size:18px;cursor:pointer}
    </style><div role="status"><span></span><button type="button" aria-label="Close">×</button></div>`;
    root.querySelector('span').textContent = text;
    const el = toast;
    root.querySelector('button').addEventListener('click', () => el.remove());
    document.documentElement.append(el);
    setTimeout(() => el.remove(), 12000);
  }

  function reset() {
    marked.forEach(([outline, offset], btn) => Object.assign(btn.style, { outline, outlineOffset: offset }));
    marked.clear();
    toast?.remove();
    unsureSince = 0;
  }

  function scan(api) {
    let found = false, unsure = false;
    for (const root of banners(api)) {
      const buttons = [...root.querySelectorAll(BUTTONS)].filter(visible);
      const reject = buttons.filter(isReject);
      if (reject.length) { found = true; reject.forEach(highlight); }
      else if (buttons.some(b => CP.labels(b).some(l => ACCEPT.test(l)))) unsure = true;
    }
    if (found) {
      if (!toastShown) CP.stat('cookieHints');
      showToast('Only necessary cookies are needed for basic functionality. The outlined button declines the rest. You decide.');
    } else if (unsure) {
      if (!unsureSince) { unsureSince = Date.now(); setTimeout(api.schedule, 2000); }
      else if (Date.now() - unsureSince >= 1800) {
        showToast('No clear “reject” button found, so nothing was changed. Look for cookie settings in this banner.');
      }
    }
  }

  CP.run('cookieHelper', scan, reset);
})();
