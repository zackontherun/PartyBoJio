// Chapteh Champ: keep it up. Tap as it drops into the ring at the foot. The whole screen is the button.
import { rng } from '../engine.js';
import { clamp, lerp, COL } from './core.js';
import { W, pickOf } from './words.js';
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
  let t0 = SERVE, arr = SERVE + TOSS, h = 0.74, kicks = 0, level = 0, combo = 0, downAt = null, u0 = 0.3, spin = 0, spinV = 6, said = false, autoAt = null, lastTap = -9;
  const foot = () => c.project('ring', 0) || c.project('foot', 0) || { x: c.w * 0.5, y: c.h * 0.66 };
  const serve = (t) => { downAt = null; t0 = t; arr = t + TOSS; h = 0.74; u0 = 0.3; autoAt = null; spinV = 6; c.play('tossUp', { v: 0.4 }); };
  function drop(at, why) {
    downAt = at; combo = 0; level = Math.max(0, level - 3); c.fx('drop'); c.play('drop'); c.play('crowdOoh', { v: 0.6 }); c.shake(0.8); c.buzz(40);
    c.word(why || pickOf(W.chapteh.drop, kicks), { size: 50, color: COL.coral });
  }
  function tap(at, x, y) {
    if (downAt != null || at < SERVE) return; const w = win(level), e = at - arr, a = Math.abs(e);
    if (a > w.ok) { if (at - t0 < (arr - t0) * 0.62 || at - lastTap < 140) return; if (e < 0) drop(at, W.chapteh.early); return; }
    lastTap = at; const g = a <= w.perfect ? 'perfect' : a <= w.good ? 'good' : 'ok'; combo++; const pts = PAY[g] * bonus(combo) * unit;
    const T = air(kicks, level + 1); kicks++; level++; c.good();
    c.fx('kick', { grade: g }); c.play(g === 'perfect' ? 'kickPerfect' : 'kick', { rate: 1 + Math.min(combo, 12) * 0.035 }); c.buzz(g === 'perfect' ? 22 : 12);
    const p = foot(); c.word(W.chapteh[g], { sub: combo > 1 ? 'x' + combo : '', size: g === 'perfect' ? 52 : 44, color: g === 'perfect' ? COL.gold : g === 'good' ? COL.mint : '#fff', hold: 90 }); // gone before the chapteh gets up there
    if (g === 'perfect') { c.ring(p.x, p.y, COL.gold, 1.2); c.shake(0.6); } else c.ring(p.x, p.y, '#fff', 1);
    if (combo > 0 && combo % 8 === 0) c.play('crowdCheer', { v: 0.6 });
    c.points(pts);
    t0 = at; arr = at + T; h = clamp(T / 1700, 0.4, 0.9); u0 = 0; spinV = (g === 'perfect' ? 16 : 9) * (kicks % 2 ? 1 : -1); autoAt = null;
  }
  c.onTap((e, at) => tap(at, e.gx, e.gy), 70);

  return {
    frame(t, dt) {
      if (!said) { said = true; c.go(); c.coach('sync', () => { const p = foot(); return { x: p.x + 58, y: p.y - 6 }; }); }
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
      c.handDown(c.data.near > 0.84); c.update(c.data);
    },
    get kicks() { return kicks; },
  };
}
