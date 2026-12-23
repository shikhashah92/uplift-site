// Checks the home page: every local link and file exists, nothing loads from another site, every id the script uses is there.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const root = join(import.meta.dirname, '..'), read = (f) => readFileSync(join(root, f), 'utf8');
const html = read('index.html'), js = read('assets/home.js'), css = read('assets/home.css'), bad = [];
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const exists = (u) => { const p = join(root, u.replace(/[?#].*$/, '')); return existsSync(p) && (!statSync(p).isDirectory() || existsSync(join(p, 'index.html'))); };
for (const [, attr, , url] of html.matchAll(/\s(href|src|srcset|poster)\s*=\s*(["'])(.+?)\2/g)) {
  if (url.startsWith('#')) { if (!ids.has(url.slice(1))) bad.push(`no such section: ${url}`); }
  else if (/^https?:/.test(url)) { if (attr !== 'href') bad.push(`third-party asset: ${url}`); }
  else if (!url.startsWith('mailto:') && !exists(url)) bad.push(`missing: ${url}`);
}
for (const [, url] of html.matchAll(/<link rel=["'](?:stylesheet|preload|icon)[^>]*href=["'](https?:[^"']+)["']/g)) bad.push(`third-party asset: ${url}`);
for (const [, id] of js.matchAll(/\$\('([\w-]+)'\)/g)) if (!ids.has(id)) bad.push(`home.js wants #${id}`);
for (const [, slug] of js.matchAll(/\['[\w-]+', '([\w-]+)', '[^']+'\]/g)) if (!exists(`exercises/${slug}/`)) bad.push(`no guide: ${slug}`);
if (/url\(["']?https?:/.test(css) || /fetch\(['"`]https?:/.test(js)) bad.push('css or js reaches another site');
if (/—/.test(html + js)) bad.push('em dash in the copy');
for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('Home page OK');
