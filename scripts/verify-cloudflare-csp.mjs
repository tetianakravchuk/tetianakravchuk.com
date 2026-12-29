// Run against a Wrangler Pages preview, or an explicitly authorized preview URL.
// Does not visit external links or the private academy.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SECURITY_HEADERS } from '../functions/_middleware.js';
const base = process.argv[2];
assert.ok(base, 'Pass a portfolio preview base URL');
const original = SECURITY_HEADERS['Content-Security-Policy'];
const paths = ['/', '/pages/resume', '/pages/about', '/projects/wph-ai-platform/', '/assistant/'];
const nonces = new Set();
for (const path of paths) {
  const res = await fetch(new URL(path,base), {redirect:'manual'});
  assert.equal(res.status,200,path);
  assert.match(res.headers.get('content-type'),/text\/html/);
  const csp=res.headers.get('content-security-policy');
  const nonce=csp?.match(/'nonce-([A-Za-z0-9+/]{32})'/)?.[1];
  assert.ok(nonce,path+' has a cryptographic response nonce');
  assert.equal(csp.replace(" 'nonce-"+nonce+"'",""),original);
  assert.ok(!nonces.has(nonce),'nonce must not be shared');
  nonces.add(nonce);
  assert.match(res.headers.get('cache-control'),/no-store/);
  for (const [key,value] of Object.entries(SECURITY_HEADERS)) if(key!=='Content-Security-Policy') assert.equal(res.headers.get(key),value);
  await res.arrayBuffer();
}
const again=await fetch(new URL('/',base),{headers:{'If-None-Match':'"old"','If-Modified-Since':'Tue, 01 Dec 2026 00:00:00 GMT'}});
assert.equal(again.status,200);
assert.ok(!nonces.has(again.headers.get('content-security-policy').match(/'nonce-([A-Za-z0-9+/]{32})'/)[1]));
await again.arrayBuffer();
for(const path of ['/index.html','/pages/resume.html','/pages/world-publishing-houses.html']) {
 const response=await fetch(new URL(path,base),{redirect:'manual'});
 assert.ok([301,302,307,308].includes(response.status),path+' canonical redirect: '+response.status);
}
for(const path of ['/assets/resume/Tetiana_Kravchuk_Resume.pdf','/assets/holiday.css','/assets/holiday.js','/assets/holiday/christmas-village-poster.webp']) {
 const res=await fetch(new URL(path,base));
 assert.equal(res.status,200,path);
 assert.doesNotMatch(res.headers.get('content-security-policy')||'',/'nonce-/);
 const hash=x=>createHash('sha256').update(x).digest('hex');
 assert.equal(hash(Buffer.from(await res.arrayBuffer())),hash(readFileSync('.'+path)),path);
}
console.log('Public HTML nonce, policy parity, canonical redirects and protected static assets: PASS');
