// Teh Tarik: keep the cup under the swinging stream. It swings wider, quicker and from higher up as time goes on.
import { rng } from '../engine.js';
import { clamp, lerp, COL } from './core.js';
import { W, pickOf, fillIn } from './words.js';
const FROM = 1500, CUP = 2500; // ms of good pouring to fill one cup

export function jugPath(seed) { // x(t) and y(t) of the jug, t in seconds of play
  const r = rng(seed), a = r() * 6.28, b = r() * 6.28, d = r() < 0.5 ? -1 : 1, f = lerp(0.42, 0.58, r()), darts = []; let t = 5; while (t < 18) { darts.push({ t, w: (r() < 0.5 ? -1 : 1) * lerp(0.35, 0.6, r()) }); t += lerp(1.9, 3.2, r()); }
  const ph = (T) => 1.15 * T + 0.052 * T * T; // the swing speeds up
  return (T) => { const k = clamp(T / 14), amp = lerp(0.6, 0.92, k), p = ph(Math.max(0, T)); let x = Math.sin(p * d) * 0.72 + Math.sin(p * f * 2.3 + a) * 0.34 - Math.sin(a) * 0.34 * Math.max(0, 1 - T); for (const q of darts) { const u = (T - q.t) / 0.9; if (u > 0 && u < 1) x += q.w * Math.sin(u * Math.PI) ** 2; } x = Math.sign(x) * Math.abs(x) ** 0.8; /* do not linger in the middle */ return { x: clamp(x * amp, -1, 1), y: clamp(0.12 + 0.88 * (T / 15) + 0.05 * Math.sin(p + b)) }; };
}
const hold = (T) => lerp(0.27, 0.19, clamp(T / 14)); // how far off the cup may be

export function teh(c) {
  const seed = c.V.game.seed, path = jugPath(seed), total = (c.dur - FROM) / 1000;
  let cup = 0, want = 0, held = false, lastHeld = -1e9, inn = false, outFor = 9, inFor = 0, fill = 0, streak = 0, said = false, spillAt = -9e3, fullAt = -9e3, half = null, hist = [], stillX = 9, still = 0, nag = 0, know = 0, lostFor = 0, cupsDone = 0, leftAt = -9e3, leftFill = 0, gauge = null, hot = false; // know: seconds under the stream, until the hint may go. still: seconds the thumb has not moved at all
  // mid, half: where the middle of the bench is on this screen and how far one unit of cup travels, in px. A guess from the 3D framing first, then measured from the real cup.
  let mid = c.w / 2, shownCup = null, calm = 0; const guess = () => (c.w > c.h ? Math.min(c.w * 0.13, c.h * 0.172) : Math.min(c.w * 0.324, c.h * 0.217)), span = () => half || guess();
  const toX = (px) => clamp((px - mid) / span(), -1, 1);
  const cupAt = () => c.project('cup', 0) || { x: mid + cup * span(), y: c.h * 0.7 };
  c.on(window, 'resize', () => { half = null; mid = c.w / 2; shownCup = null; });
  c.onDrag({ down(e) { held = true; want = toX(e.gx); c.good(); }, move(e) { want = toX(e.gx); }, up() { held = false; lastHeld = c.t; } });
  c.el.classList.add('mg-up3');
  if (!c.manual) { const d = c.add(`<div class="cp">${c.txt('', '#fff', 'font-size:22px')}</div><div class="tr"><i></i><u></u></div>`, 'mg-cup', c.lay); gauge = { d, i: d.querySelector('i'), n: d.querySelector('.mg-t'), tr: d.querySelector('.tr'), v: -1, c: -1 }; }
  const pourOn = (on) => c.loop('pour', on);

  return {
    frame(t, dt) {
      if (!said) { said = true; c.go(); c.coach('drag', () => { const p = cupAt(); return { x: p.x, y: p.y - 14 }; }); c.play('pourStart'); }
      const T = (t - FROM) / 1000, jug = path(Math.max(0, T)), s = c.auto;
      if (s != null) { held = true; c.good(); hist.push([t, jug.x]); const lag = lerp(330, 45, s), n = Math.sin(t / 310 + s * 9) * 0.6 + Math.sin(t / 173) * 0.4; while (hist.length > 2 && hist[1][0] <= t - lag) hist.shift(); want = clamp(hist[0][1] + n * lerp(0.2, 0.05, s), -1, 1); }
      if (c.gap) held = held && s != null;
      cup += (want - cup) * (1 - Math.exp(-dt * 26));
      const live = held || t - lastHeld < 500, off = Math.abs(cup - jug.x), tol = hold(T), was = inn; inn = T > 0 && live && off <= tol; // the cup only counts while someone holds it
      if (T > 0 && t < c.dur) {
        if (Math.abs(want - stillX) > 0.03) { stillX = want; still = 0; } else still += dt; const awake = clamp(1 - (still - 0.55) / 0.4, 0.15); if (still > 1.6 && t - nag > 4000 && held && s == null) { nag = t; c.coach.show(); }
        if (inn) { const q = (off < tol * 0.5 ? 1 : lerp(1, 0.6, (off / tol - 0.5) * 2)) * awake; /* a parked cup only catches drips */ inFor += dt; outFor = 0; const add = (1000 / total) * 1.06 * q * dt; c.score = Math.min(1000, c.score + add); fill += (dt * 1000 * q) / CUP; } else { outFor += dt; if (outFor > 0.12) inFor = 0; }
        if (inn) { know += dt; lostFor = 0; if (!was && t - leftAt > 130 && t - leftAt < 700 && leftFill > 0.7) { c.word(W.teh.save, { size: 50, color: COL.mint, hold: 300 }); c.play('safe', { v: 0.6 }); if (gauge) c.squash(gauge.tr, 1.15); } } else lostFor += dt;
        if (was && !inn) { leftAt = t; leftFill = fill; }
        if (fill >= 1) { fill = 0; cupsDone++; if (gauge) c.squash(gauge.d, 1.2); streak++; fullAt = t; c.fx('full'); c.play('full', { rate: 1 + Math.min(6, streak) * 0.05 }); const p = cupAt(); c.word(pickOf(W.teh.full, streak), { size: 54, color: COL.gold }); c.burst(p.x, p.y - 30, { n: 20, colors: ['#fff4dc', '#ffb066', COL.gold, '#fff'], kind: 'drop', size: 13 }); c.shake(0.9); c.buzz(25); }
        if (was && !inn && t - spillAt > 900) { spillAt = t; c.fx('spill'); c.play('spill', { v: 0.8 }); if (t - fullAt > 900) c.word(fill > 0.8 ? W.teh.near : pickOf(W.teh.spill, Math.round(t / 900)), { size: fill > 0.8 ? 54 : 40, color: COL.coral, hold: fill > 0.8 ? 420 : 260 }); if (fill > 0.8) { c.play('crowdOoh', { v: 0.5 }); c.shake(0.7); } c.buzz(15); }
        if (c.score > 0) { pourOn(true); }
      }
      if (s == null && T > 0.5 && !c.ribbon) { const need = know < 2.6 || lostFor > 1.6, d = jug.x - cup; c.cue(!need ? null : inn ? W.teh.cueIn : !held ? W.teh.cueHold : d < 0 ? W.teh.cueL : W.teh.cueR, inn ? 'go' : held ? 'warn' : ''); } // the line stays until they have clearly got it, and comes back if they lose it
      if (gauge) { const f = Math.round(clamp(fill) * 100); if (f !== gauge.v) { gauge.v = f; gauge.i.style.transform = `scaleX(${f / 100})`; } if (gauge.c !== cupsDone) { gauge.c = cupsDone; const x = fillIn(W.teh.cup, { k: cupsDone + 1 }); gauge.n.textContent = x; gauge.n.dataset.t = x; } const h = fill > 0.8; if (h !== hot) { hot = h; gauge.d.classList.toggle('hot', h); if (h) c.play('fake', { v: 0.4 }); } gauge.d.classList.toggle('out', T > 0 && !inn); }
      if (!c.manual) calibrate(); shownCup = cup;
      c.data = { jug, cup: { x: cup }, in: inn, fill: clamp(fill), streak, team: c.teams() };
      c.update(c.data);
    },
    finish() { pourOn(false); },
  };
  function calibrate() { // once the cup has stood still for a few frames, the 3D cup is exactly where we put it: one look tells how many px a unit is
    calm = shownCup != null && Math.abs(cup - shownCup) < 0.004 ? calm + 1 : 0; if (calm < 4) return; const p = c.project('cup', 0), g = guess(); if (!p) return;
    if (Math.abs(cup) < 0.01) { if (Math.abs(p.x - c.w / 2) < c.w * 0.06) mid = p.x; return; }
    if (Math.abs(cup) < 0.18) return; const h = (p.x - mid) / cup; if (h > g * 0.55 && h < g * 1.8) half = half ? half + (h - half) * 0.25 : h; // the average forgives camera shakes
  }
}
