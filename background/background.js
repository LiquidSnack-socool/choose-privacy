'use strict';
// Counters are updated in one queue so that parallel tabs do not overwrite each other.
let queue = Promise.resolve();
browser.runtime.onMessage.addListener(msg => {
  const key = msg?.stat;
  if (!Object.hasOwn(CP.statDefaults, key ?? '')) return undefined;
  queue = queue.then(async () => {
    const data = await browser.storage.local.get({ [key]: 0 });
    await browser.storage.local.set({ [key]: data[key] + 1 });
  }).catch(e => console.warn('Choose Privacy:', e));
  return queue;
});
