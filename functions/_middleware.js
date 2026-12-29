// Public HTML only. Static downloads, API assets and the private academy
// remain on the existing Pages static serving path.
// Cloudflare reads script-src nonces from the response header and applies
// them to its own injected challenge scripts. Never nonce arbitrary HTML.
export const SECURITY_HEADERS = Object.freeze({
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Permissions-Policy": "geolocation=(), camera=(), microphone=(), interest-cohort=()",
  "Content-Security-Policy": "default-src 'self'; base-uri 'self'; frame-ancestors 'self'; object-src 'self'; frame-src 'self' https://www.youtube-nocookie.com; img-src 'self' data: https://*.goatcounter.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' https://gc.zgo.at https://static.cloudflareinsights.com; connect-src 'self' https://*.goatcounter.com https://cloudflareinsights.com https://api.web3forms.com; form-action 'self' https://api.web3forms.com; upgrade-insecure-requests"
});

export function freshNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes));
}

export async function onRequest(context) {
  const { request } = context;
  const pathname = new URL(request.url).pathname;
  if (!['GET', 'HEAD'].includes(request.method) ||
      /^\/academy(?:\/|$)/i.test(pathname) ||
      /^\/(?:assets|cdn-cgi)(?:\/|$)/i.test(pathname)) {
    return context.next();
  }

  // Never reuse an HTML nonce through a conditional response or cache.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete('If-None-Match');
  requestHeaders.delete('If-Modified-Since');
  const response = await context.next(new Request(request, { headers: requestHeaders }));
  if (!/^text\/html(?:;|$)/i.test(response.headers.get('content-type') || '') ||
      (response.status >= 300 && response.status < 400)) return response;

  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  headers.set('Content-Security-Policy', SECURITY_HEADERS['Content-Security-Policy'].replace(
    /script-src ([^;]+)/, (_, sources) => `script-src ${sources} 'nonce-${freshNonce()}'`
  ));
  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.delete('ETag');
  headers.delete('Last-Modified');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
