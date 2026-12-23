// Checks the home page: every local link and file exists, nothing loads from another site, every id the script uses is there.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const root = join(import.meta.dirname, '..'), read = (f) => readFileSync(join(root, f), 'utf8');
const html = read('index.html'), js = read('assets/home.js'), css = read('assets/home.css'), bad = [];
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const exists = (u) => { const p = join(root, u.replace(/[?#].*$/, '')); return existsSync(p) && (!statSync(p).isDirectory() || existsSync(join(p, 'index.html'))); };
// Tag by tag, so quote style, attribute order and line breaks don't matter. A browser drops line breaks inside a URL, so this does too.
for (const [, tag, attrs] of html.matchAll(/<([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi)) {
  const at = Object.fromEntries([...attrs.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1].toLowerCase(), (m[2] ?? m[3]).replace(/[\r\n\t]/g, '').trim()]));
  const loads = tag.toLowerCase() === 'link' && /stylesheet|preload|icon|manifest/i.test(at.rel);
  for (const attr of ['href', 'src', 'srcset', 'poster']) {
    const url = at[attr]; if (!url) continue;
    if (url.startsWith('#')) { if (!ids.has(url.slice(1))) bad.push(`no such section: ${url}`); }
    else if (/^(https?:)?\/\//i.test(url)) { if (attr !== 'href' || loads) bad.push(`third-party asset: ${url}`); }
    else if (!/^(mailto|data):/i.test(url) && !exists(url)) bad.push(`missing: ${url}`);
  }
}
for (const [, id] of js.matchAll(/\$\('([\w-]+)'\)/g)) if (!ids.has(id)) bad.push(`home.js wants #${id}`);
for (const [, slug] of js.matchAll(/\['[\w-]+', '([\w-]+)', '[^']+'\]/g)) if (!exists(`exercises/${slug}/`)) bad.push(`no guide: ${slug}`);
if (/url\(["']?https?:/.test(css) || /fetch\(['"`]https?:/.test(js)) bad.push('css or js reaches another site');
if (/—/.test(html + js)) bad.push('em dash in the copy');
for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('Home page OK');
