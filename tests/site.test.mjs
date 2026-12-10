// Checks the site meets Chrome Web Store needs (free-only, non-trader). Run: node tests/site.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(root, f), 'utf8');
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

const pages = ['index.html', 'privacy.html', 'terms.html'];
for (const p of pages) {
  const html = read(p);
  check(/<title>[^<]{10,}<\/title>/.test(html), `${p} has a title`);
  check(/<meta name="description" content="[^"]{50,}"/.test(html), `${p} has a meta description`);
  check(html.includes('mailto:'), `${p} has contact email`);
  for (const [, href] of html.matchAll(/href="([^"#:]+\.(?:html|css))(?:#[^"]*)?"/g))
    check(existsSync(join(root, href)), `${p} link ${href} exists`);
  check(!/lorem|under construction|coming soon|TODO/i.test(html), `${p} has no placeholder text`);
}
const index = read('index.html');
for (const name of ['TableSnap', 'PageWatch', 'FocusLock']) check(index.includes(name), `index lists ${name}`);
// Non-trader Chrome Web Store account: the site must not offer anything for sale.
for (const p of pages) check(!/\$\d+\s*(\/\s*mo|per month|one-time)|\bPro\b|extensionpay|stripe|refund/i.test(read(p)), `${p} offers nothing for sale`);
check(!/"price":"(?!0")/.test(index), 'structured data lists only free offers');
check(/free/i.test(index), 'index says the extensions are free');
JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
check(true, 'structured data is valid JSON');
for (const name of ['tablesnap', 'pagewatch', 'focuslock']) check(read('privacy.html').includes(`id="${name}"`), `privacy has ${name} section`);
check(read('sitemap.xml').includes('privacy.html'), 'sitemap lists pages');
if (fails) { console.log(`${fails} failed`); process.exit(1); } else console.log('all passed');
