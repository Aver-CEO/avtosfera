// Из корня проекта запустите node tools/serve.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pages } from './pages.mjs';

const root = new URL('../', import.meta.url);
const publicFiles = new Set([...pages, 'data.js', 'robots.txt', 'sitemap.xml']);
const asset = /^(?:css\/[\w-]+\.css|js\/[\w-]+\.js|fonts\/[\w-]+\.woff2|img\/(?:icons\/|brand\/)?[\w-]+\.(?:svg|png|jpg|webp))$/;
const types = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', txt: 'text/plain; charset=utf-8',
  xml: 'application/xml', woff2: 'font/woff2', svg: 'image/svg+xml',
  webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png'
};

createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const file = req.url.split('?')[0].replace(/^\/(?:avtosfera\/)?/, '') || 'index.html';
  try {
    if (publicFiles.has(file) || asset.test(file)) {
      const body = await readFile(new URL(file, root));
      res.writeHead(200, { 'Content-Type': types[file.split('.').pop()], 'Content-Length': body.length });
      res.end(body);
      return;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') {
      res.writeHead(500).end();
      return;
    }
  }
  const fallback = await readFile(new URL('404.html', root)).catch(() => '404');
  res.writeHead(404, { 'Content-Type': types.html }).end(fallback);
}).listen(8462, '127.0.0.1', () => console.log('http://127.0.0.1:8462/'));
