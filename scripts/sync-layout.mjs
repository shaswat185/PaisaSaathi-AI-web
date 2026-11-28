#!/usr/bin/env node
/**
 * PaisaSaathi AI — static layout sync
 * ------------------------------------
 * Header, footer, shared <head> tags and scripts live HERE (single source of truth) and are
 * written as plain HTML into every page in /public, so search engines see them without running JS.
 *
 *   node scripts/sync-layout.mjs          # rewrite all pages
 *   node scripts/sync-layout.mjs --check  # exit 1 if any page is out of date (CI)
 *
 * Pages only need these four marker pairs (the script fills them):
 *   <!--HEAD-COMMON--><!--/HEAD-COMMON-->   <!--SITE-HEADER--><!--/SITE-HEADER-->
 *   <!--SITE-FOOTER--><!--/SITE-FOOTER-->   <!--SCRIPTS--><!--/SCRIPTS-->
 * Guides also use <!--UPDATED--><!--/UPDATED--> (right after the h1) and
 * <!--RELATED-GUIDES--><!--/RELATED-GUIDES--> (end of the article).
 * plus an auto BreadcrumbList for inner pages that do not define their own.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');

export const SITE = {
  name: 'PaisaSaathi AI',
  origin: 'https://www.paisasaathi.co.in',
  email: 'shaswat185dubey@gmail.com',
  playUrl: 'https://play.google.com/store/apps/details?id=com.paisesaathi.ai',
  instagram: 'https://www.instagram.com/paisasaathiai/',
  facebook: 'https://www.facebook.com/profile.php?id=61597206832924',
};

const NAV = [
  { label: 'Home', href: '/' },
  { label: 'Features', href: '/#features' },
  { label: 'Guides', href: '/guides.html' },
  { label: 'About', href: '/about.html' },
  { label: 'Support', href: '/support.html' },
];

// Single source of truth for the Hinglish guides (footer + "Aur padhein" internal links).
export const GUIDES = [
  ['budget-kaise-banaye.html', 'Budget kaise banaye'],
  ['50-30-20-rule-hindi.html', '50/30/20 rule'],
  ['emergency-fund-kya-hota-hai.html', 'Emergency fund kya hota hai'],
  ['paise-kaise-bachaye.html', 'Paise kaise bachaye'],
  ['sip-kya-hai.html', 'SIP kya hai'],
  ['expense-tracker-app-hindi.html', 'Expense tracker kaise use kare'],
];

const FOOTER_COLS = [
  { title: 'Explore', links: [
    ['Home', '/'], ['Features', '/#features'], ['FAQ', '/#faq'], ['Guides', '/guides.html'], ['About us', '/about.html'],
  ] },
  { title: 'Guides', links: GUIDES.map(([f, label]) => [label, `/${f}`]) },
  { title: 'Legal', links: [
    ['Privacy Policy', '/privacy.html'], ['Terms of Use', '/terms.html'], ['Disclaimer', '/disclaimer.html'],
    ['Account Deletion', '/account-deletion.html'], ['Grievance Officer', '/privacy.html#grievance'],
  ] },
];

const CRUMBS = {
  'about.html': 'About', 'support.html': 'Support', 'privacy.html': 'Privacy Policy', 'terms.html': 'Terms of Use',
  'disclaimer.html': 'Disclaimer', 'account-deletion.html': 'Account Deletion', 'guides.html': 'Guides',
};

const FONTS = 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@700;800&display=swap';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const PLAY_ICON = '<svg class="play-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3.6 2.3c-.3.2-.5.6-.5 1.1v17.2c0 .5.2.9.5 1.1l9.6-9.7L3.6 2.3zm10.6 8.7 2.7-2.7L5.4 1.8l8.8 9.2zm0 2-8.8 9.2 11.5-6.5-2.7-2.7zm3.8-1.8-3 3 3 3 3.3-1.9c.6-.4.6-1.3 0-1.7L18 11.2z"/></svg>';
export const playButton = (cls, label = 'Get it on Google Play') =>
  `<a class="btn btn-play ${cls}" href="${SITE.playUrl}" target="_blank" rel="noopener" data-cta="play">${PLAY_ICON}<span>${label}</span></a>`;

const headCommon = () => `<!--HEAD-COMMON-->
  <meta name="author" content="Shaswat Dubey">
  <meta name="application-name" content="${SITE.name}">
  <meta name="format-detection" content="telephone=no">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32.png">
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preload" as="image" href="/assets/img/logo-96.webp" type="image/webp">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="${FONTS}" rel="stylesheet" media="print" onload="this.media='all'">
  <noscript><link href="${FONTS}" rel="stylesheet"></noscript>
  <link href="/css/style.css" rel="stylesheet">
  <!--/HEAD-COMMON-->`;

function headerHTML(file) {
  const page = file === 'index.html' ? '/' : '/' + file;
  const items = NAV.map((n) => {
    const active = n.href === page;
    return `<li class="nav-item"><a class="nav-link${active ? ' active' : ''}"${active ? ' aria-current="page"' : ''} href="${n.href}">${esc(n.label)}</a></li>`;
  }).join('');
  return `<!--SITE-HEADER-->
  <a class="skip-link" href="#main">Skip to content</a>
  <nav class="navbar navbar-expand-lg fixed-top" aria-label="Main navigation">
    <div class="container">
      <a class="navbar-brand d-flex align-items-center gap-2" href="/">
        <img src="/assets/img/logo-96.webp" width="42" height="42" alt="PaisaSaathi AI logo" class="site-logo">
        <span>PaisaSaathi <small>AI</small></span>
      </a>
      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation"><span class="navbar-toggler-icon"></span></button>
      <div class="collapse navbar-collapse" id="mainNav">
        <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-3">${items}<li class="nav-item ms-lg-2">${playButton('btn-primary-green btn-sm px-4', 'Download app')}</li></ul>
      </div>
    </div>
  </nav>
  <!--/SITE-HEADER-->`;
}

function footerHTML() {
  const cols = FOOTER_COLS.map((c) => `<div class="col-6 col-lg-2"><h2 class="footer-title">${esc(c.title)}</h2>${c.links.map(([l, h]) => `<a href="${h}">${esc(l)}</a>`).join('')}</div>`).join('');
  return `<!--SITE-FOOTER-->
  <footer class="site-footer">
    <div class="container">
      <div class="row gy-4">
        <div class="col-lg-4">
          <a class="navbar-brand d-inline-flex align-items-center gap-2" href="/"><img src="/assets/img/logo-96.webp" width="42" height="42" alt="PaisaSaathi AI logo" class="site-logo site-logo-footer" loading="lazy"><span>PaisaSaathi <small>AI</small></span></a>
          <p class="footer-copy mt-3">Budget planner and AI money coach in simple Hinglish. For educational use only — not personalised financial, investment, tax or legal advice.</p>
          ${playButton('btn-light-green btn-sm')}
        </div>
        ${cols}
        <div class="col-6 col-lg-2">
          <h2 class="footer-title">Get in touch</h2>
          <a href="/support.html">Support &amp; contact</a>
          <a href="mailto:${SITE.email}">${SITE.email}</a>
          <a href="${SITE.instagram}" target="_blank" rel="noopener me">Instagram</a>
          <a href="${SITE.facebook}" target="_blank" rel="noopener me">Facebook</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} ${SITE.name}. All rights reserved. Made in India 🇮🇳</span>
        <span>Educational information only. Investments are subject to market risk.</span>
      </div>
    </div>
  </footer>
  <div class="sticky-cta" aria-hidden="false">${playButton('btn-primary-green w-100', 'Download PaisaSaathi AI')}</div>
  <!--/SITE-FOOTER-->`;
}

const scriptsHTML = () => `<!--SCRIPTS-->
  <script src="/js/main.js" defer></script>
  <!--/SCRIPTS-->`;

const breadcrumbLD = (file) => {
  const name = CRUMBS[file];
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE.origin + '/' },
    { '@type': 'ListItem', position: 2, name, item: `${SITE.origin}/${file}` },
  ] };
  return `<!--BREADCRUMB--><script type="application/ld+json">${JSON.stringify(ld)}</script><!--/BREADCRUMB-->`;
};

// Every guide links to all the others: helps Google discover and rank them.
const relatedGuidesHTML = (file) => `<!--RELATED-GUIDES-->
      <h2>Aur padhein</h2>
      <ul class="related-guides">${GUIDES.filter(([f]) => f !== file).map(([f, label]) => `<li><a href="/${f}">${esc(label)}</a></li>`).join('')}</ul>
      <!--/RELATED-GUIDES-->`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Visible freshness date, always equal to the page's JSON-LD dateModified.
const updatedHTML = (html) => {
  const mod = html.match(/"dateModified":\s*"(\d{4})-(\d{2})-(\d{2})"/);
  if (!mod) return '<!--UPDATED--><!--/UPDATED-->';
  const [, y, m, d] = mod;
  return `<!--UPDATED--><p class="guide-updated">Last updated: <time datetime="${y}-${m}-${d}">${Number(d)} ${MONTHS[Number(m) - 1]} ${y}</time></p><!--/UPDATED-->`;
};

const swap = (html, tag, block) => html.replace(new RegExp(`<!--${tag}-->[\\s\\S]*?<!--/${tag}-->`), () => block);

export function render(file, html) {
  let out = html;
  out = swap(out, 'HEAD-COMMON', headCommon());
  out = swap(out, 'SITE-HEADER', headerHTML(file));
  out = swap(out, 'SITE-FOOTER', footerHTML());
  out = swap(out, 'SCRIPTS', scriptsHTML());
  out = swap(out, 'RELATED-GUIDES', relatedGuidesHTML(file));
  out = swap(out, 'UPDATED', updatedHTML(out));
  out = out.replace(/[ \t]*<!--BREADCRUMB-->[\s\S]*?<!--\/BREADCRUMB-->\n?/, '').replace(/^[ \t]+<\/head>/m, '</head>');
  if (CRUMBS[file] && !/"BreadcrumbList"/.test(out)) {
    out = out.replace('</head>', `  ${breadcrumbLD(file)}\n</head>`);
  }
  // Assets are relative (works from file:// and any host); only 404.html keeps absolute paths because it is served from any URL depth.
  if (file !== '404.html') {
    out = out.replace(/(src|href)="\/(assets|css|js)\//g, '$1="$2/').replace(/href="\/manifest\.webmanifest"/g, 'href="manifest.webmanifest"');
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const f of fs.readdirSync(PUB).filter((x) => x.endsWith('.html') && !x.startsWith('google'))) {
    const p = path.join(PUB, f);
    const before = fs.readFileSync(p, 'utf8');
    const after = render(f, before);
    if (before !== after) {
      stale++;
      if (!check) fs.writeFileSync(p, after);
      console.log((check ? 'stale: ' : 'updated: ') + f);
    }
  }
  if (check && stale) process.exit(1);
  console.log(check ? 'all pages up to date' : `done (${stale} changed)`);
}
