// Chapteh Champ: keep it up. Tap as it drops into the ring at the foot. The whole screen is the button.
import { rng } from '../engine.js';
import { clamp, lerp, COL } from './core.js';
import { W, pickOf, fillIn } from './words.js';
const FIRST = 1200, DOWN = 1000, TOSS = 1150;
const PAY = { perfect: 1, good: 0.72, ok: 0.42 };
const win = (n) => { const k = Math.min(1, n / 16); return { perfect: lerp(65, 46, k), good: lerp(130, 95, k), ok: lerp(230, 165, k) }; };

export function flights(seed) { // time in the air for each kick: quicker and quicker, with lofty and snappy surprises
  const r = rng(seed), m = [1, 1]; for (let i = 0; i < 90; i++) { const x = r(), same = m[m.length - 1]; m.push(x < 0.2 && same < 1.2 ? 1.32 : x < 0.4 && same >= 1 ? 0.8 : 1); }
  return (kick, level) => lerp(1300, 760, Math.min(1, level / 15)) * (level < 3 ? 1 : m[kick % m.length]);
}
const bonus = (combo) => 1 + Math.min(combo, 10) * 0.03;
function best(seed, dur) { const f = flights(seed); let t = FIRST + TOSS, s = 0; for (let k = 0; t < dur; k++) { s += bonus(k + 1); t += f(k, k + 1); } return s; } // a flawless run

export function chapteh(c) {
  const SERVE = Math.max(FIRST, c.t + 250), seed = c.V.game.seed, air = flights(seed), unit = 1000 / (best(seed, c.dur) * 0.96);
  let t0 = SERVE, arr = SERVE + TOSS, h = 0.74, kicks = 0, level = 0, combo = 0, downAt = null, u0 = 0.3, spin = 0, spinV = 6, said = false, autoAt = null, lastTap = -9, news = null, nextNews = 0, looked = 0; const over = {};
  const rivals = c.V.players.filter((p) => p.id !== c.me).map((p) => p.id), w0 = W.chapteh;
  // the line at the bottom: first how to play, then who I am racing. Kicks are worked out from the live scores.
  const tell = (s, cls, ms, icon, pri = 0) => { if (news && c.t < news.end && news.pri > pri) return; news = { s, cls, end: c.t + ms, icon, pri }; };
  function race(t) {
    if (c.auto == null && level < 3 && kicks < 6) { if (!c.ribbon) c.cue(downAt != null ? w0.cueDrop : c.data && c.data.near > 0.84 ? w0.cueNow : w0.cue, downAt != null ? 'bad' : c.data && c.data.near > 0.84 ? 'go' : ''); return; }
    if (t - looked > 250) { looked = t;
      const L = c.ctx.client.live || {}, my = c.score, list = rivals.map((id) => ({ id, s: (+L[id] || 0) * 1000 })).filter((q) => q.s > 0).sort((a, b) => b.s - a.s); if (!list.length) return;
      for (const q of list) { const d = my - q.s; if (over[q.id] == null) over[q.id] = d > 0; else if (over[q.id] !== d > 0 && Math.abs(d) > 14) { over[q.id] = d > 0; if (t > 3500 && t > nextNews && list.filter((x) => x.s > my).length === (d > 0 ? 0 : 1)) { nextNews = t + 2200; tell(fillIn(d > 0 ? w0.passed : w0.lostTo, { n: c.name(q.id) }), d > 0 ? 'go' : 'bad', 1500, c.face(q.id), 2); c.play(d > 0 ? 'pop' : 'crowdOoh', { v: 0.5 }); } } }
      const a = list.filter((q) => q.s > my).pop(), b = a || list[0], k = Math.max(1, Math.ceil(Math.abs(b.s - my) / (unit * 0.95))); tell(fillIn(a ? (k > 1 ? w0.chase : w0.chase1) : k > 1 ? w0.lead : w0.lead1, { n: c.name(b.id), k }), a ? 'warn' : '', 900, c.face(b.id));
    }
    if (news) c.cue(news.s, news.cls, news.icon);
  }
  const foot = () => c.project('ring', 0) || c.project('foot', 0) || { x: c.w * 0.5, y: c.h * 0.66 };
  const serve = (t) => { downAt = null; t0 = t; arr = t + TOSS; h = 0.74; u0 = 0.3; autoAt = null; spinV = 6; c.play('tossUp', { v: 0.4 }); };
  function drop(at, why) {
    const lost = combo, big = lost >= 5; downAt = at; combo = 0; level = Math.max(0, level - 3); c.fx('drop'); c.play('drop'); c.play('crowdOoh', { v: big ? 1 : 0.6 }); c.shake(big ? 2 : 0.8); c.buzz(big ? [60, 30, 90] : 40); c.flash(COL.red, big ? 0.6 : 0.25, big ? 520 : 260); if (big) { const p = foot(); c.play('crowdLaugh', { v: 0.7 }); c.burst(p.x, p.y, { n: 22, v: 520, colors: ['#ff6b57', '#5cc8ff', '#38d6a8', '#fff'], big: true }); }
    c.word(why || pickOf(W.chapteh.drop, kicks), { size: big ? 70 : 50, color: COL.coral, hold: big ? 900 : 520, sub: big ? fillIn(W.chapteh.gone, { k: lost }) : '', subSize: 26 });
  }
  function tap(at, x, y) {
    if (downAt != null || at < SERVE) return; const w = win(level), e = at - arr, a = Math.abs(e);
    if (a > w.ok) { if (at - t0 < (arr - t0) * 0.62 || at - lastTap < 140) return; if (e < 0) drop(at, W.chapteh.early); return; }
    lastTap = at; const g = a <= w.perfect ? 'perfect' : a <= w.good ? 'good' : 'ok'; combo++; const pts = PAY[g] * bonus(combo) * unit;
    const T = air(kicks, level + 1); kicks++; level++; c.good(); if (level === 5 || level === 10 || level === 15) { tell(w0.faster, 'warn', 1100, '', 1); c.play('fake', { v: 0.5, rate: 1 + level * 0.03 }); } if (combo > 9) c.flash(COL.mango, 0.22, 200);
    c.fx('kick', { grade: g }); c.play(g === 'perfect' ? 'kickPerfect' : 'kick', { rate: 1 + Math.min(combo, 12) * 0.035 }); c.buzz(g === 'perfect' ? 22 : 12);
    const p = foot(); c.word(g === 'perfect' && combo % 3 === 0 ? W.chapteh.perfect : '', { sub: combo > 1 ? 'x' + combo : '', subSize: 20, color: g === 'perfect' ? COL.gold : g === 'good' ? COL.mint : '#fff', hold: 90 }); // gone before the chapteh gets up there
    if (g === 'perfect') { c.ring(p.x, p.y, COL.gold, 1.2); c.shake(0.6); } else c.ring(p.x, p.y, '#fff', 1);
    if (combo > 0 && combo % 8 === 0) c.play('crowdCheer', { v: 0.6 });
    c.points(pts);
    t0 = at; arr = at + T; h = clamp(T / 1700, 0.4, 0.9); u0 = 0; spinV = (g === 'perfect' ? 16 : 9) * (kicks % 2 ? 1 : -1); autoAt = null;
  }
  c.onTap((e, at) => tap(at, e.gx, e.gy), 70);

  return {
    frame(t, dt) {
      if (!said) { said = true; c.go(); c.coach('sync', () => { const p = foot(); return { x: p.x + 54, y: p.y - 46 }; }); }
      if (c.gap) { t0 += c.gap; arr += c.gap; if (downAt != null) downAt += c.gap; autoAt = null; } // the phone was asleep: the chapteh waited
      const s = c.auto; if (s != null && downAt == null && t >= SERVE) {
        if (autoAt == null) { const r = rng(seed + kicks * 131 + Math.round(t) + Math.round(s * 1000)), g = (r() + r() + r() + r() - 2) / 0.577; autoAt = arr + g * lerp(150, 30, s) * (kicks > 8 ? 1.1 : 1); }
        if (t >= autoAt) { const p = foot(); tap(autoAt, p.x, p.y); }
      }
      if (downAt == null && t > arr + win(level).ok) drop(t, W.chapteh.late);
      if (downAt != null && t >= downAt + DOWN) serve(downAt + DOWN);
      const down = downAt != null, u = u0 + (1 - u0) * Math.max(0, (t - t0) / (arr - t0)); spin += spinV * dt * (down ? 0.1 : 1);
      const y = down ? 0 : clamp(4 * h * u * (1 - u)); // tossed in from the hand, then a clean arc
      c.data = { y, near: down || t < SERVE || u < 0.5 ? 0 : clamp(1 - Math.abs(t - arr) / 420), spin, combo, down };
      c.handDown(c.data.near > 0.84); race(t); c.update(c.data);
    },
    get kicks() { return kicks; },
  };
}
