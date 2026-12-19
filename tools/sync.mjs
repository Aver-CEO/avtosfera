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
// Проверяем до первой записи. Только явный false допускает сборку без noindex.
if (typeof d.preview !== 'boolean') throw new Error('В data.js укажите preview: true или false.');
if (!d.preview) {
  const empty = R.missingFields(d);
  if (empty.length) throw new Error('Сборка остановлена. Заполните в data.js: ' + empty.join(', '));
}

const site = (d.site || '').replace(/\/$/, '');
if (site && (!/^https:\/\/[^\s"'<>?#]+$/i.test(site) || new URL(site).username || new URL(site).password)) {
  throw new Error('В site укажите адрес HTTPS без параметров и данных авторизации.');
}
if (!/^\+\d{7,15}$/.test(d.phone.tel)) throw new Error('Неверный формат phone.tel в data.js.');

const setMeta = (h, attr, text) => {
  const re = new RegExp(`(<meta ${attr} content=")[^"]*"`);
  if (!re.test(h)) throw new Error(`index.html: нет <meta ${attr}>`);
  return h.replace(re, (_, a) => a + R.esc(R.fill(d, text)) + '"');
};

for (const page of ['index.html', 'privacy.html', 'consent.html', '404.html']) {
  let h = fs.readFileSync(at(page), 'utf8');
  h = h.replace(/<!--b:([\w-]+)-->[\s\S]*?<!--\/b-->/g, (_, key) => {
    if (!R.parts[key]) throw new Error(`${page}: нет куска ${key}`);
    return `<!--b:${key}-->${R.parts[key](d)}<!--/b-->`;
  });
  h = h.replace(/href="tel:[^"]*"/g, `href="tel:${d.phone.tel}"`)
       .replace(/href="sms:[^"]*"/g, `href="sms:${d.phone.tel}"`)
       .replace(/(data-route href=")[^"]*"/g, (_, a) => a + R.esc(R.routeUrl(d)) + '"');
  if (page === '404.html') {
    const base = site ? new URL(site + '/').pathname : '/';
    h = h.replace(/<noscript><base href="[^"]*"/, () => '<noscript><base href="' + R.esc(base) + '"');
  }
  if (page === 'index.html') {
    h = setMeta(h, 'name="description"', d.description);
    h = setMeta(h, 'property="og:description"', d.ogDescription);
  }
  h = h.replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => {
    const url = site && `${site}/${page === 'index.html' ? '' : page}`;
    const out = [];
    if (d.preview) out.push('<meta name="robots" content="noindex">');
    if (page === 'index.html') {
      if (url) out.push(`<link rel="canonical" href="${R.esc(url)}">`, `<meta property="og:url" content="${R.esc(url)}">`);
      out.push(`<meta property="og:image" content="${site ? R.esc(site) + '/' : ''}img/og.jpg">`,
        `<script type="application/ld+json" id="ld">${R.jsonLd(d)}</script>`);
    }
    return ['<!--head-->', ...out, '<!--/head-->'].join('\n');
  });
  fs.writeFileSync(at(page), h);
}

// Пока включён preview, страницы закрыты через noindex. Запрет в robots.txt помешал бы его увидеть.
fs.writeFileSync(at('robots.txt'), 'User-agent: *\nAllow: /\n' + (site && !d.preview ? `\nSitemap: ${site}/sitemap.xml\n` : ''));
if (site && !d.preview) {
  fs.writeFileSync(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${R.esc(site)}/</loc></url>\n<url><loc>${R.esc(site)}/privacy.html</loc></url>\n<url><loc>${R.esc(site)}/consent.html</loc></url>\n</urlset>\n`);
} else fs.rmSync(at('sitemap.xml'), { force: true });

console.log('Готово.', d.preview ? 'Сайт закрыт от поиска (preview: true).' : 'Сайт открыт для поиска.', site ? '' : 'Адрес сайта не указан (site).');
