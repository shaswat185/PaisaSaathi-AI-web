# PaisaSaathi AI — Website

Static marketing/legal website for the **PaisaSaathi AI** Android app
([Google Play](https://play.google.com/store/apps/details?id=com.paisesaathi.ai)).
Plain HTML + CSS + ~1 KB of vanilla JS, hosted on Vercel at `https://www.paisasaathi.co.in`.

## Folder structure

```
public/                    <- everything that gets deployed (Vercel outputDirectory)
  index.html  about.html  support.html  guides.html
  privacy.html  terms.html  disclaimer.html  account-deletion.html  404.html
  budget-kaise-banaye.html  50-30-20-rule-hindi.html  emergency-fund-kya-hota-hai.html
  paise-kaise-bachaye.html  sip-kya-hai.html  expense-tracker-app-hindi.html     <- SEO guides
  css/style.css            <- single stylesheet (Bootstrap grid/utilities come from CDN)
  js/main.js               <- menu, FAQ accordion, sticky download bar
  assets/img/              <- logos (webp for pages, png for schema/manifest), og-image
  robots.txt  sitemap.xml  manifest.webmanifest  app-ads.txt
  .well-known/security.txt
  googled…html             <- Google Search Console verification (keep)
scripts/sync-layout.mjs    <- header / footer / shared <head> (single source of truth)
tests/site.test.mjs        <- SEO, DPDP, links, performance, hosting checks
vercel.json                <- outputDirectory, redirects, security + cache headers
```

## Day-to-day

```bash
npm run serve        # preview at http://localhost:3000
npm run sync         # after editing NAV / FOOTER / shared head in scripts/sync-layout.mjs
npm run verify       # sync check + all tests (run before every deploy)
```

* Header, nav, footer and shared `<head>` tags are written as **real HTML** into every page by
  `scripts/sync-layout.mjs` (so Google sees them without running JS). Never edit the blocks between
  `<!--SITE-HEADER-->`, `<!--SITE-FOOTER-->`, `<!--HEAD-COMMON-->` and `<!--SCRIPTS-->` by hand — edit the script and run `npm run sync`.
* Play Store URL lives in `SITE.playUrl` in `scripts/sync-layout.mjs` (and in the homepage JSON-LD).
* **New guide:** copy `paise-kaise-bachaye.html`, change content + JSON-LD + canonical, add a card in
  `guides.html`, a row in `sitemap.xml` and (optionally) the footer list, then `npm run verify`.

## Things only you can finish (before / right after deploy)

1. **app-ads.txt** — paste your real AdMob line (publisher ID) into `public/app-ads.txt`.
2. **Play Console** — set Website = `https://www.paisasaathi.co.in`, Privacy Policy = `/privacy.html`,
   Account deletion URL = `/account-deletion.html`, and make the **Data safety** form match `privacy.html`
   (account info, user-entered finance data, AI chat text, device/crash data, advertising ID; voice/notification permissions if used).
3. **DPDP** — the policy promises: grievances acknowledged in 3 working days / resolved in 30 days, deletion within 30 days.
   Change the numbers in `privacy.html` + `account-deletion.html` if you cannot keep them, and have a lawyer review the policy.
4. **Search Console / Bing Webmaster** — submit `https://www.paisasaathi.co.in/sitemap.xml`; request indexing for the 3 new guides.
5. **Domain** — make `www` the primary domain in Vercel; the apex domain redirects to it via `vercel.json`.
6. Optional: add the official Google Play badge image from the Play brand-guidelines page if you want it instead of the built-in button.

## Performance notes
* No Bootstrap JS (replaced by `js/main.js`), scripts are `defer`, fonts load non-blocking, images are webp with width/height.
* Bootstrap CSS is still loaded from jsDelivr. For the last bit of speed, download it into `public/css/` and self-host
  (this workspace had no network access to do that).
