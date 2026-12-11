import assert from 'node:assert/strict';

const base = new URL(process.argv[2] || 'http://127.0.0.1:8168');
const checks = [
  ['/', /I build AI systems/],
  ['/projects/wph-ai-platform/', /id="nordic-videos"/],
  ['/pages/resume.html', /Advisor360°/],
  ['/pages/projects.html', /World Publishing Houses/],
  ['/projects/wph-architecture/', /Two workers. One checkpoint/],
  ['/projects/wph-rag-explorer/', /trace back to a source/],
  ['/projects/ai-agent-evaluation/', /Compare expected and actual behavior/],
  ['/projects/wph-review-console/', /review console/i],
  ['/projects/postgresql-recovery-simulator/', /PostgreSQL/],
  ['/assets/video/captions/wph-rag-explorer.vtt', /^WEBVTT/],
  ['/assets/video/captions/wph-source-recovery.vtt', /^WEBVTT/],
  ['/assets/video/captions/sweden-sunes-jul.vtt', /^WEBVTT/],
  ['/assets/data/nordic-noir-english-bylines.csv', /^year,Denmark,Norway,Sweden/],
  ['/assets/resume/Tetiana_Kravchuk_Resume.pdf', /^%PDF/],
  ['/assets/portfolio-premium.css', /\.premium-hero/],
];
const videoFiles = [
  '/assets/video/wph-rag-explorer.mp4',
  '/assets/video/wph-source-recovery.mp4',
  '/assets/video/wph-agent-evaluation.mp4',
  '/assets/video/wph-cinematic-promo..mp4',
  '/assets/video/beyond-the-prompt.mp4',
  ...['denmark','norway','sweden-sunes-jul','nordic-noir-translations'].map(clip => `/assets/video/nordic/${clip}.mp4`),
];
async function request(route, options={}) {
  const response = await fetch(new URL(route, base), { redirect:'follow', signal:AbortSignal.timeout(20_000), ...options });
  assert.equal(new URL(response.url).origin, base.origin, `Unexpected redirect for ${route}`);
  assert.ok(response.ok, `${route} returned HTTP ${response.status}`);
  return response;
}
await Promise.all([
  ...checks.map(async ([route,expected]) => {
    const response = await request(route);
    assert.match(await response.text(), expected, route);
  }),
  ...videoFiles.map(async route => {
    const response = await request(route, { headers: { Range: 'bytes=0-1023' } });
    assert.match(response.headers.get('content-type') || '', /^video\/mp4\b/, route);
    // Some hosts or intermediary proxies return the complete MP4 to a Range request.
    if (response.status === 206) {
      assert.match(response.headers.get('content-range') || '', /^bytes 0-1023\/\d+$/, route);
    } else {
      assert.equal(response.status, 200, route);
    }
    const reader = response.body.getReader();
    const chunk = await reader.read();
    if (!chunk.done) await reader.cancel();
    assert.match(Buffer.from(chunk.value || []).subarray(0,32).toString('ascii'), /ftyp/, route);
  }),
]);
console.log(`Passed ${checks.length + videoFiles.length} HTTP checks on ${base.origin}.`);
