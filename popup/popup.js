'use strict';
const $ = id => document.getElementById(id);
const FLAGS = ['enabled', 'googleHider', 'cookieHelper'];
const MESSAGES = ['Choose another sign-in method.', 'Your privacy matters.', 'Only necessary cookies are needed for basic functionality.'];
let host = '';

const load = () => browser.storage.local.get({ ...CP.defaults, ...CP.statDefaults });

async function render() {
  const s = await load();
  FLAGS.forEach(k => { $(k).checked = s[k]; $(k).disabled = k !== 'enabled' && !s.enabled; });
  $('googleButtons').textContent = s.googleButtons;
  $('cookieHints').textContent = s.cookieHints;
  $('paused').disabled = !host;
  $('paused').checked = !!host && CP.isExcluded(host, s.exceptions);
  $('host').textContent = host || 'Unavailable here. Try reloading the page.';
}

async function init() {
  $('message').textContent = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
  FLAGS.forEach(k => $(k).addEventListener('change', () => browser.storage.local.set({ [k]: $(k).checked })));
  $('paused').addEventListener('change', async () => {
    const { exceptions } = await load();
    const h = CP.normHost(host);
    const rest = exceptions.filter(d => !CP.isExcluded(h, [d]));
    await browser.storage.local.set({ exceptions: $('paused').checked ? [...rest, h] : rest });
  });
  $('options').addEventListener('click', () => browser.runtime.openOptionsPage());
  browser.storage.onChanged.addListener(render);
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    host = await browser.tabs.sendMessage(tab.id, 'host') || '';
  } catch { host = ''; }
  await render();
}
init().catch(console.error);
