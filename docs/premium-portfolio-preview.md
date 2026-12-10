# Premium portfolio preview

This redesign is staged on a non-production branch for review. Open the Cloudflare Pages preview associated with the pull request and do not merge until the design and media are approved.

- Home introduces Applied AI Engineering and keeps the résumé, professional experience, project catalogue, and contact paths.
- The canonical WPH case study links to the live product and clearly marks local demonstrations and observed historical checks.
- The video gallery includes existing engineering clips, narrated Sweden, Norway, and Denmark clips, and the Post45 Nordic noir visualization. Rights mentioned in clips are not evidence of a published edition. Finished Iceland and Finland assets were not available for this branch.
- The architecture map works with the keyboard and without JavaScript. Existing interactive labs remain separate from the live product.
- Native players load no video data before playback. Narration captions are supplied as local WebVTT files, and research chart data is available as CSV.

## Acceptance

From the repository root, run:

```sh
node tests/portfolio-smoke.cjs
node tests/release-quality.cjs
node --test tests/*.test.mjs
node scripts/verify-premium-preview.mjs https://<cloudflare-preview-host>
```

For browser acceptance, make Playwright and its Chromium binary available on the test machine, then run:

```sh
node scripts/verify-premium-browser.cjs https://<cloudflare-preview-host>
```

Set `CHROMIUM_PATH` only when using a separately installed browser. To test locally, serve the repository with `python -m http.server 8168` and omit the preview URL. The HTTP test validates both full MP4 responses and optional byte-range responses. The browser test checks real playback and seeking.
