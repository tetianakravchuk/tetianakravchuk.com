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
