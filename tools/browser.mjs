// Headless phone with WebGL. Usage in a script: const { open } = await import('../tools/browser.mjs'); const p = await open('?solo=1');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import puppeteer from 'puppeteer-core';
export async function serve(dir = 'dist') { const T = { html: 'text/html', js: 'text/javascript' }; const s = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }); }); await new Promise((ok) => s.listen(0, ok)); return s; }
export async function phone({ w = 390, h = 844, dpr = 1.5, dir = 'dist' } = {}) {
  const s = await serve(dir), url = 'http://127.0.0.1:' + s.address().port + '/';
  const args = chromium.args.filter((a) => !/use-gl|angle|disable-gpu|single-process|zygote/.test(a)).concat(['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--proxy-server=direct://', '--autoplay-policy=no-user-gesture-required']);
  const b = await puppeteer.launch({ args, executablePath: await chromium.executablePath(), headless: true, protocolTimeout: 240000 });
  const errors = [];
  const open = async (query = '', vp = {}) => { const p = await b.newPage(); await p.setViewport({ width: vp.w || w, height: vp.h || h, deviceScaleFactor: vp.dpr || dpr, isMobile: true, hasTouch: true }); p.on('pageerror', (e) => errors.push('pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); }); await p.goto(url + query, { waitUntil: 'load' }); return p; };
  return { b, open, errors, url, close: async () => { await b.close(); s.close(); } };
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
