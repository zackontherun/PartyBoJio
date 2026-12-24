// node tools/full.mjs "<query>" outPrefix pace   plays one whole match by itself, one picture per new phase
import { phone, sleep } from './browser.mjs';
const [q = '', out = 'shots/f', limit = '110'] = process.argv.slice(2);
const ph = await phone({ dir: process.env.DIR || 'dist', dpr: 1 }); const p = await ph.open(q);
await p.evaluate(() => { window.__htl.auto = 0.6; });
const seen = new Set(), log = []; const t0 = Date.now(); let last = '';
while (Date.now() - t0 < +limit * 1000) {
  const s = await p.evaluate(() => { const V = window.__htl.client.V; return V ? { ph: V.phase, r: V.round, g: V.game && V.game.type, f: V.players.map((x) => x.floor).join(',') } : null; });
  const k = s ? s.ph + (['intro', 'play'].includes(s.ph) ? '-' + s.g : '') : 'none';
  if (k !== last) { log.push(((Date.now() - t0) / 1000).toFixed(1) + ' ' + k + (s ? ' [' + s.f + ']' : '')); last = k; }
  if (!seen.has(k)) { seen.add(k); await sleep(500); await p.screenshot({ path: `${out}-${k}.png` }); }
  if (s && s.ph === 'podium') break; await sleep(120);
}
console.log(log.join('\n')); console.log('errors', JSON.stringify(ph.errors.slice(0, 8))); await ph.close();
