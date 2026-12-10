// Checks the site meets store and Gumroad needs. Run: node tests/site.test.mjs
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
// Only TableSnap Pro (Firefox, sold via Gumroad) is for sale. The Chrome account is non-trader.
check(index.includes('$4/month') && /Gumroad/.test(index), 'index shows TableSnap Pro price and Gumroad');
check(/refund/i.test(index) && /refund/i.test(read('terms.html')), 'refund policy shown');
for (const p of pages) check(!/extensionpay|stripe|\$19|\$15/i.test(read(p)), `${p} has no ExtensionPay/Stripe or PageWatch/FocusLock prices`);
check((index.match(/"price":"(?!0")/g) || []).length === 1, 'structured data has exactly one paid offer');
check(/"name":"TableSnap"[^}]*"operatingSystem":"Firefox"/.test(index), 'TableSnap listed for Firefox');
JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
check(true, 'structured data is valid JSON');
for (const name of ['tablesnap', 'pagewatch', 'focuslock']) check(read('privacy.html').includes(`id="${name}"`), `privacy has ${name} section`);
check(read('sitemap.xml').includes('privacy.html'), 'sitemap lists pages');
if (fails) { console.log(`${fails} failed`); process.exit(1); } else console.log('all passed');
