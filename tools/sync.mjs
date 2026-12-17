// Переносит data.js в сам HTML: node tools/sync.mjs
// Запускать после каждой правки data.js и перед публикацией. Зависимостей нет.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = f => path.join(dir, f);
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['data.js', 'js/render.js']) vm.runInContext(fs.readFileSync(at(f), 'utf8'), ctx);
const { SITE: d, RENDER: R } = ctx.window;
const site = d.site.replace(/\/$/, '');

for (const page of ['index.html', 'privacy.html', '404.html']) {
  let h = fs.readFileSync(at(page), 'utf8');
  h = h.replace(/<!--b:([\w-]+)-->[\s\S]*?<!--\/b-->/g, (_, key) => {
    if (!R.parts[key]) throw new Error(`${page}: нет куска ${key}`);
    return `<!--b:${key}-->${R.parts[key](d)}<!--/b-->`;
  });
  h = h.replace(/href="tel:[^"]*"/g, `href="tel:${d.phone.tel}"`)
       .replace(/href="sms:[^"]*"/g, `href="sms:${d.phone.tel}"`)
       .replace(/(data-route href=")[^"]*"/g, (_, a) => a + R.esc(R.routeUrl(d)) + '"');
  h = h.replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => {
    const url = site && `${site}/${page === 'index.html' ? '' : page}`;
    const out = [];
    if (d.preview) out.push('<meta name="robots" content="noindex">');
    if (page === 'index.html') {
      if (url) out.push(`<link rel="canonical" href="${url}">`, `<meta property="og:url" content="${url}">`);
      out.push(`<meta property="og:image" content="${site ? site + '/' : ''}img/og.jpg">`,
        `<script type="application/ld+json" id="ld">${R.jsonLd(d)}</script>`);
    }
    return ['<!--head-->', ...out, '<!--/head-->'].join('\n');
  });
  fs.writeFileSync(at(page), h);
}

// Пока включён preview, страницы закрыты через noindex. Запрет в robots.txt помешал бы его увидеть.
fs.writeFileSync(at('robots.txt'), 'User-agent: *\nAllow: /\n' + (site && !d.preview ? `\nSitemap: ${site}/sitemap.xml\n` : ''));
if (site && !d.preview) {
  fs.writeFileSync(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${site}/</loc></url>\n<url><loc>${site}/privacy.html</loc></url>\n</urlset>\n`);
} else fs.rmSync(at('sitemap.xml'), { force: true });

console.log('Готово.', d.preview ? 'Сайт закрыт от поиска (preview: true).' : 'Сайт открыт для поиска.', site ? '' : 'Адрес сайта не указан (site).');
