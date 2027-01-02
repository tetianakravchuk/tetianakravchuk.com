const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const read = (path) => fs.readFileSync(path, 'utf8');
const home = read('index.html');
const about = read('pages/about.html');
const resume = read('pages/resume.html');
const projects = read('pages/projects.html');
const sitemap = read('sitemap.xml');
assert.match(home, /Beyond the Prompt: Engineering AI Systems You Can Trust/);
assert.match(home, /projects\/ai-agent-evaluation\//);
assert.match(home, /projects\/wph-architecture\//);
assert.match(about, /through October 2026/);
assert.match(resume, /Apr 2022 – (?:Oct )?2026/);
assert.doesNotMatch(resume, /Apr 2022 – Present/);
assert.match(projects, /HTTP 200 OK does not prove factual correctness/);
for (const path of ['projects/ai-agent-evaluation/', 'projects/wph-architecture/']) {
  assert.ok(fs.existsSync(path + 'index.html'), 'Missing linked page: ' + path);
  assert.ok(sitemap.includes('https://tetianakravchuk.com/' + path), 'Missing sitemap URL: ' + path);
}
const i18n = read('assets/i18n.js');
for (const key of ['nav.menu', 'nav.resume', 'nav.projects', 'nav.contact', 'a11y.skip']) {
  assert.ok(i18n.includes("'" + key + "'"), 'Missing navigation translation key: ' + key);
}
assert.match(resume, /AI ENGINEER \| AGENTIC AI, LLM EVALUATION/);
assert.match(resume, /Advisor360° — Software Engineer III — AI/);
assert.match(resume, /Peapod Digital Labs — Software Engineer/);
assert.match(resume, /Infomatrix Global — Software Engineer/);
assert.match(resume, /25 human-approved reference cases/);
assert.match(resume, /48 Swedish source-discovery regression cases/);
assert.match(resume, /Bachelor’s Degree in Agricultural Business/);
assert.ok(resume.indexOf('id="resume-skills"') < resume.indexOf('id="resume-experience"'), 'Skills must precede professional experience');
assert.match(resume, /World Publishing Houses — Founder &amp; AI Platform Engineer \| 2025 – Present/);
assert.match(resume, /Boston University<\/strong> — M\.S\., Data Science \| 2026/);
assert.doesNotMatch(resume, /Apr 2022 – Present/);
assert.ok(resume.indexOf('id="resume-experience"') < resume.indexOf('id="resume-project"'), 'Professional experience must precede WPH');
assert.match(resume, /Agricultural University, Mykolaiv, Ukraine/);
assert.match(resume, /Parrot AI/);
assert.match(home, /Software Engineer III — AI/);
assert.match(about, /Software Engineer III — AI/);
for (const page of ['pages/about.html','pages/projects.html','pages/resume.html']) {
  assert.ok(read(page).includes("raw.githubusercontent.com/tetianakravchuk/tetianakravchuk.com"), "Missing social image URL: " + page);
}
const redirects = read('_redirects');
assert.ok(redirects.includes("/pages/resume.html"), "Missing resume redirect");
assert.match(read('_headers'), /Content-Security-Policy/);
assert.ok(fs.existsSync('assets/resume/Tetiana_Kravchuk_Resume.pdf'), 'Resume PDF asset missing');
execFileSync(process.execPath, ['--test', 'tests/portfolio-premium.test.mjs', 'tests/wph-cinematic-promo.test.mjs'], { stdio: 'inherit' });
console.log('Portfolio source-level smoke checks passed.');
