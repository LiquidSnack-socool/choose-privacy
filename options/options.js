'use strict';
const $ = id => document.getElementById(id);

async function render(withList) {
  const s = await browser.storage.local.get({ ...CP.defaults, ...CP.statDefaults });
  Object.keys(CP.statDefaults).forEach(k => { $(k).textContent = s[k]; });
  if (withList) $('exceptions').value = s.exceptions.join('\n');
}

$('save').addEventListener('click', async () => {
  const lines = $('exceptions').value.split('\n').filter(l => l.trim());
  const hosts = lines.map(CP.normHost);
  const bad = hosts.filter(h => !h).length;
  try {
    await browser.storage.local.set({ exceptions: [...new Set(hosts.filter(Boolean))] });
    await render(true);
    $('status').textContent = bad ? `Saved. Skipped invalid lines: ${bad}` : 'Saved';
  } catch { $('status').textContent = 'Could not save. Try again.'; }
});
browser.storage.onChanged.addListener(changes => render('exceptions' in changes));
render(true);
