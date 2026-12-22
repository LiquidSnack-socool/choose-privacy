'use strict';
(() => {
  const ATTR = 'data-cp-hidden';
  // Anchored: "Sign in with Google or Apple" never matches.
  const PHRASE = /^((sign ?(in|up)|log ?in|continue|register) (with|using|via) google( account)?|google sign ?in|(войти|вход|продолжить|зарегистрироваться|авторизоваться) (через|с помощью|с|со) (аккаунт(а|ом)? )?google( аккаунт)?)$/;
  const WIDGETS = '.g_id_signin, .g-signin2, #credential_picker_container, #credential_picker_iframe, iframe[src^="https://accounts.google.com/gsi/"]';
  const BUTTONS = 'button, a, [role="button"], input[type="button"], input[type="submit"], [class*="google" i], [data-provider^="google" i]';
  const OAUTH_URL = /\/(auth|oauth2?|login|signin)\/google([_-]oauth2)?([/?#]|$)|^https:\/\/accounts\.google\.com\/(o\/oauth2|gsi)\//i;
  const OAUTH_ATTR = /google.?(oauth|auth|login|sign.?in)|(oauth|auth|login|sign.?in|social).{0,3}google/i;
  const counted = new WeakSet();
  let pageCounted = false;

  function isGoogleLogin(el) {
    const raw = `${el.textContent} ${el.value} ${el.outerHTML.slice(0, 1500)}`;
    if (!/google/i.test(raw)) return false;
    const labels = CP.labels(el);
    if (labels.some(l => PHRASE.test(l))) return true;
    // Icon-only or "Google"-only buttons need an OAuth marker as well.
    if (!labels.every(l => l === 'google')) return false;
    const attrs = `${el.getAttribute('class')} ${el.id}`;
    return OAUTH_URL.test(el.getAttribute('href') || '') || OAUTH_ATTR.test(attrs) ||
      /^google(\.com)?$/i.test(el.dataset.provider || '');
  }

  function hide(el) {
    if (el === document.body || el === document.documentElement || el.closest(`[${ATTR}]`)) return;
    el.setAttribute(ATTR, '');
    if (counted.has(el)) return;
    counted.add(el);
    CP.stat('googleButtons');
    if (!pageCounted) { pageCounted = true; CP.stat('googlePages'); }
  }

  const reset = () => document.querySelectorAll(`[${ATTR}]`).forEach(el => el.removeAttribute(ATTR));

  function scan() {
    reset(); // synchronous re-evaluation: no flicker, reused SPA nodes reappear
    document.querySelectorAll(WIDGETS).forEach(hide);
    document.querySelectorAll(BUTTONS).forEach(el => { if (isGoogleLogin(el)) hide(el); });
  }

  CP.run('googleHider', scan, reset);
})();
