// Site quality checks. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const ORIGIN = 'https://www.paisasaathi.co.in';
const PLAY = 'https://play.google.com/store/apps/details?id=com.paisesaathi.ai';

const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const pages = fs.readdirSync(PUB).filter((f) => f.endsWith('.html') && !f.startsWith('google'));
const indexable = pages.filter((f) => !/<meta name="robots" content="noindex/.test(read(f)));

test('Play Store link is on the homepage, header and JSON-LD', () => {
  const home = read('index.html');
  assert.ok(home.includes(`href="${PLAY}"`), 'homepage CTA');
  assert.match(home, /"installUrl":\s*"https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.paisesaathi\.ai"/);
  for (const f of pages) assert.ok(read(f).includes(PLAY), `${f} has Play link (header/footer)`);
});

test('no stale "in testing / coming soon" copy', () => {
  for (const f of pages) {
    assert.doesNotMatch(read(f), /in testing|coming soon|not yet on Google Play|abhi testing/i, f);
  }
});

test('header, nav and footer are static HTML (crawlable without JS)', () => {
  for (const f of pages) {
    const h = read(f);
    assert.match(h, /<nav class="navbar[^"]*"[\s\S]*href="\/guides\.html"/, `${f} nav`);
    assert.match(h, /<footer class="site-footer"[\s\S]*href="\/privacy\.html"/, `${f} footer`);
    assert.doesNotMatch(h, /id="site-header"/, `${f} placeholder`);
  }
});

test('every page: unique title, description, canonical, one h1, valid JSON-LD', () => {
  const titles = new Set();
  for (const f of indexable) {
    const h = read(f);
    const title = h.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && title.length >= 15 && title.length <= 70, `${f} title length (${title?.length})`);
    assert.ok(!titles.has(title), `${f} duplicate title`);
    titles.add(title);
    const desc = h.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(desc && desc.length >= 70 && desc.length <= 170, `${f} description length (${desc?.length})`);
    const canon = h.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(canon, f === 'index.html' ? `${ORIGIN}/` : `${ORIGIN}/${f}`, `${f} canonical`);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, `${f} h1 count`);
    assert.match(h, /<meta name="robots" content="index, follow/, `${f} robots`);
    for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => JSON.parse(m[1]), `${f} JSON-LD parses`);
    }
    if (f !== 'index.html') assert.match(h, /BreadcrumbList/, `${f} breadcrumb`);
  }
});

test('internal links and assets resolve', () => {
  for (const f of pages) {
    const h = read(f);
    for (const m of h.matchAll(/(?:href|src)="([^"#?]+)(?:[#?][^"]*)?"/g)) {
      const u = m[1];
      if (/^(https?:|mailto:|tel:|data:|android-app:)/.test(u)) continue;
      const rel = u === '/' ? 'index.html' : u.replace(/^\//, '');
      assert.ok(fs.existsSync(path.join(PUB, rel)), `${f} -> ${u} missing`);
    }
    for (const m of h.matchAll(/href="([^"]*)#([^"]+)"/g)) {
      const target = m[1] === '' || m[1] === f ? f : m[1] === '/' ? 'index.html' : m[1].replace(/^\//, '');
      if (/^https?:|^mailto:/.test(m[1]) || !fs.existsSync(path.join(PUB, target))) continue;
      assert.ok(read(target).includes(`id="${m[2]}"`), `${f} -> ${m[1]}#${m[2]} anchor missing`);
    }
  }
});

test('sitemap covers every indexable page, nothing else', () => {
  const xml = read('sitemap.xml');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const expected = indexable.map((f) => (f === 'index.html' ? `${ORIGIN}/` : `${ORIGIN}/${f}`)).sort();
  assert.deepEqual([...locs].sort(), expected);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/www\.paisasaathi\.co\.in\/sitemap\.xml/);
});

test('privacy policy covers DPDP Act 2023 requirements', () => {
  const p = read('privacy.html');
  for (const needle of [
    'Digital Personal Data Protection Act, 2023',
    'Data Fiduciary',
    'Data Principal',
    'Grievance Officer',
    'Data Protection Board of India',
    'withdraw',
    'verifiable consent of a parent',
    'nominate',
    'cross-border',
    'personal data breach',
    'id="dpdp"',
    'id="grievance"',
    'lang="hi"',
  ]) assert.ok(p.includes(needle), `privacy missing: ${needle}`);
  assert.doesNotMatch(p, /under 13/, 'children age must be 18 under DPDP');
  assert.match(read('account-deletion.html'), /Grievance|grievance/);
});

test('performance: no Bootstrap JS bundle, deferred scripts, sized & light images', () => {
  for (const f of pages) {
    const h = read(f);
    assert.doesNotMatch(h, /bootstrap\.bundle/, `${f} loads bootstrap JS`);
    for (const m of h.matchAll(/<script\s+src="[^"]+"[^>]*>/g)) assert.match(m[0], /defer/, `${f} blocking script`);
    for (const m of h.matchAll(/<img\b[^>]*>/g)) {
      assert.match(m[0], /width=/, `${f} img width`);
      assert.match(m[0], /height=/, `${f} img height`);
      assert.match(m[0], /alt=/, `${f} img alt`);
    }
  }
  for (const f of fs.readdirSync(path.join(PUB, 'assets/img'))) {
    const kb = fs.statSync(path.join(PUB, 'assets/img', f)).size / 1024;
    const limit = /^(logo-512|og-image)/.test(f) ? 130 : 40;
    assert.ok(kb <= limit, `${f} is ${kb.toFixed(0)}KB (limit ${limit})`);
  }
});

test('hosting config: valid JSON, outputDirectory, security + cache headers, manifest', () => {
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.equal(v.outputDirectory, 'public');
  const keys = JSON.stringify(v.headers);
  for (const h of ['X-Content-Type-Options', 'Strict-Transport-Security', 'Referrer-Policy', 'Cache-Control']) {
    assert.ok(keys.includes(h), `header ${h}`);
  }
  assert.ok(fs.existsSync(path.join(PUB, 'manifest.webmanifest')));
  assert.ok(fs.existsSync(path.join(PUB, '.well-known/security.txt')));
  assert.doesNotThrow(() => JSON.parse(read('manifest.webmanifest')));
});

test('new SEO guides exist and are linked from guides.html', () => {
  const g = read('guides.html');
  for (const f of ['paise-kaise-bachaye.html', 'sip-kya-hai.html', 'expense-tracker-app-hindi.html']) {
    assert.ok(pages.includes(f), `${f} exists`);
    assert.ok(g.includes(`href="/${f}"`), `${f} linked`);
    assert.ok(read(f).includes(PLAY), `${f} has Play CTA`);
  }
});

const GUIDES = [
  'budget-kaise-banaye.html', '50-30-20-rule-hindi.html', 'emergency-fund-kya-hota-hai.html',
  'paise-kaise-bachaye.html', 'sip-kya-hai.html', 'expense-tracker-app-hindi.html',
];
const mainOf = (h) => h.split('<main')[1]?.split('</main>')[0] ?? '';

test('SEO: every guide links to every other guide in its main content (internal linking)', () => {
  for (const f of GUIDES) {
    const main = mainOf(read(f));
    for (const other of GUIDES.filter((g) => g !== f)) {
      assert.ok(main.includes(`href="/${other}"`), `${f} should link to ${other}`);
    }
  }
});

test('SEO: every guide shows a visible "last updated" date matching JSON-LD dateModified', () => {
  for (const f of GUIDES) {
    const h = read(f);
    const mod = h.match(/"dateModified":\s*"([^"]+)"/)?.[1];
    assert.ok(mod, `${f} has dateModified`);
    // The date sits under the h1 in the page hero (before <main>), so check the visible body.
    const body = h.split('<body')[1] ?? '';
    assert.match(body, new RegExp(`<time datetime="${mod}">`), `${f} visible <time> = ${mod}`);
  }
});

test('SEO: footer links all guides on every page', () => {
  for (const f of pages) {
    const footer = read(f).split('<footer')[1] ?? '';
    for (const g of GUIDES) assert.ok(footer.includes(`href="/${g}"`), `${f} footer -> ${g}`);
  }
});
