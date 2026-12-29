/* Remove ChatGPT's referral tag from the address bar, not other URL data.
   Keep the original encoding/order of surviving parameters and history state. */
(() => {
  const { pathname, search, hash } = window.location;
  if (!search) return;
  const parts = search.slice(1).split('&');
  const keep = parts.filter(part =>
    new URLSearchParams(part).get('utm_source') !== 'chatgpt.com'
  );
  if (keep.length === parts.length) return;
  const query = keep.join('&');
  window.history.replaceState(window.history.state, '', pathname + (query ? '?' + query : '') + hash);
})();

// The home page already waits for this small same-origin startup script.
// Resolve its seasonal layout before parsing the body, avoiding a second
// layout when holiday.js initializes. Other pages keep the existing behavior.
if (typeof document !== 'undefined' && document.currentScript?.hasAttribute('data-home-startup')) {
  const now = new Date();
  const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 7);
  document.documentElement.toggleAttribute('data-home-holiday-season', inSeason);
  if (inSeason) {
    try {
      document.documentElement.toggleAttribute('data-home-snow-paused', sessionStorage.getItem('holiday-snow-paused') === '1');
    } catch { /* optional storage */ }
  }
}
