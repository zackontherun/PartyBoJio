// Bump for a Seat: hold to lean away, let go at the top of the swing. Each wind-up has its own speed and they get faster.
import { rng } from '../engine.js';
import { clamp, lerp, COL } from './core.js';
import { W, pickOf } from './words.js';
const FROM = 500, PAY = 81, REST = 600, STOP = 950, TOPPLE = 640; // STOP: bumps stop this long before the end, TOPPLE: then one side falls off the bench. PAY: a perfect bump; REST: ms the bump itself takes (press early and the next wind-up starts by itself)
const PERFECT = [-62, 82], EARLY = -175, LATE = 0.72, SOFT = 0.42; // ms around the top that are perfect; earliest good; LATE: share of the hang time that is still good; SOFT: share of the wind-up that counts as a bump at all
const late01 = (t) => clamp((t - FROM) / 14500), hangAt = (t) => lerp(600, 400, late01(t)); // ms you can wobble at the top before you slip

export function swings(seed) { const r = rng(seed), k = Array.from({ length: 60 }, () => lerp(0.86, 1.14, r())); return (i, t) => Math.round(lerp(1080, 640, clamp((t - FROM) / 14500) ** 0.85) * k[i % 60]); } // ms from sitting to the top, for swing i begun at t
export function grade(h, T, H) { // how good is letting go after h ms, when the top is at T and you slip H ms later
  const e = h - T, end = H * LATE; if (h < T * SOFT) return { g: 'tap', q: 0 };
  if (e >= PERFECT[0] && e <= PERFECT[1]) return { g: 'perfect', q: 1 }; if (e >= EARLY && e <= end) return { g: 'good', q: e < 0 ? lerp(0.3, 0.66, (e - EARLY) / (PERFECT[0] - EARLY)) : lerp(0.68, 0.54, (e - PERFECT[1]) / (end - PERFECT[1])), late: e > 170 };
  return { g: 'weak', q: e > 0 ? 0.34 : lerp(0.02, 0.14, (h / T - SOFT) / (1 - SOFT)), late: e > 0 };
}
export const windOf = (h, T, H) => (h <= T ? Math.max(0, h / T) : 1 + 0.2 * clamp((h - T) / H)); // 0 sitting, 1 the top, 1.2 slipping
const ang = (v) => (v <= 1 ? 180 - 90 * v : 90 - ((v - 1) / 0.2) * 62); // dial angle in degrees, straight up = the top

export function seat(c) {
  const seed = c.V.game.seed, speed = swings(seed), w = W.seat, my = Math.max(0, (c.V.game.teams || [[], []]).findIndex((ids) => ids.includes(c.me)));
  let n = 0, st = 'idle', from = 0, T = speed(0, FROM), H = hangAt(FROM), ready = FROM, back = null, combo = 0, border = 0, said = false, auto = null, topped = false, hits = 0, pt = { x: c.w / 2, y: c.h * 0.6 }, shown = '', slipFrom = 0, ended = false, slips = 0, early = false; // early: a finger that came down while still on the floor
  c.el.classList.add('mg-up2');
  const dial = c.manual ? null : c.add(`<svg viewBox="0 0 260 142"><path class="bg" d="${arc(180, 28)}"/><path class="lo"/><path class="ok"/><path class="hi"/><path class="no"/></svg><div class="nd"><i></i></div><div class="lb"></div><div class="tg"><span></span></div>`, 'mg-dial', c.lay), nd = dial && dial.querySelector('.nd'), lb = dial && dial.querySelector('.lb'), tg = dial && dial.querySelector('.tg'); let told = '', sorry = null;
  // the tag points at the yellow zone and says what to do about it, in time with the needle
  const tag = (s, cls) => { if (!dial || told === s + cls) return; told = s + cls; tg.className = 'tg ' + cls; tg.firstChild.textContent = s; if (cls === 'go') c.squash(tg.firstChild, 1.25); };
  function arc(a, b) { const P = (d) => { const r = (d * Math.PI) / 180; return (130 + Math.cos(r) * 100).toFixed(1) + ' ' + (126 - Math.sin(r) * 100).toFixed(1); }; return `M${P(a)}A100 100 0 0 1 ${P(b)}`; }
  function paint() { if (!dial) return; const a = (e) => ang(windOf(T + e, T, H)), set = (k, x, y) => dial.querySelector(k).setAttribute('d', arc(x, y)); set('.lo', ang(SOFT), a(EARLY)); set('.ok', a(EARLY), a(H * LATE)); set('.hi', a(PERFECT[0]), a(PERFECT[1])); set('.no', a(H * LATE), 28); } // the zones on the dial are the real ones for this swing
  const label = (s, cls) => { if (!dial || shown === s + cls) return; shown = s + cls; lb.className = 'lb ' + cls; lb.innerHTML = c.txt(s); if (cls === 'go') { c.anim(lb.firstChild, [{ transform: 'scale(.7)' }, { transform: 'scale(1.25)', offset: 0.5 }, { transform: 'scale(1.1)' }], { duration: 150 }); } };
  const me = () => c.project('player', c.me) || c.project('player', 0) || { x: c.w / 2, y: c.h * 0.5 };
  const next = (wait, at) => { n++; st = 'idle'; ready = at + wait; T = speed(n, ready); H = hangAt(ready); auto = null; topped = false; paint(); };
  paint(); label(w.hold, '');

  function press(at) { if (st === 'slip') early = true; if (st !== 'idle' || at > c.dur - STOP) return; from = Math.max(at, ready); T = speed(n, from); H = hangAt(from); paint(); st = 'hold'; topped = false; c.play('windUp', { rate: clamp(900 / T, 0.7, 1.6) }); }
  function release(at, x, y) {
    early = false; if (st !== 'hold') return; const h = at - from; if (h <= 0) { st = 'idle'; return; } const r = grade(h, T, H), q = me(); back = { v: windOf(h, T, H), at }; pt = { x, y };
    if (r.g === 'tap') { back.v = clamp(back.v); next(90, at); combo = 0; sorry = { s: w.tagLonger, at }; { c.word(w.tap, { size: 38, hold: 300 }); c.play('error', { v: 0.4 }); } if (c.auto == null && !ended) c.coach.show(); return; }
    hits++; c.good(); combo = r.g === 'perfect' ? combo + 1 : r.g === 'good' ? combo : 0; const n1 = Math.round(PAY * r.q + (r.g === 'perfect' ? Math.min(4, combo - 1) * 3 : 0)); next(REST, at);
    c.fx('bump', { grade: r.g }); c.play(r.g === 'perfect' ? 'bumpPerfect' : 'bump', { v: 0.5 + r.q * 0.5, rate: r.g === 'perfect' ? 1 + Math.min(combo, 6) * 0.05 : r.g === 'good' ? 0.92 : 0.75 }); c.shake(r.g === 'perfect' ? 1.9 : r.g === 'good' ? 1.1 : 0.4); c.buzz(r.g === 'perfect' ? 40 : 18);
    c.word(r.late ? w.late : r.g === 'good' ? '' : pickOf(w[r.g], n), { sub: combo > 1 && r.g === 'perfect' ? 'x' + combo : '', size: r.g === 'perfect' ? 62 : r.g === 'good' ? 50 : 38, color: r.g === 'perfect' ? COL.gold : r.g === 'good' ? COL.mint : '#fff', hold: r.g === 'perfect' ? 420 : 320 });
    if (r.g === 'perfect') { c.play('crowdOoh', { v: 0.5 }); c.flash(COL.gold, 0.3); c.burst(q.x, q.y + 30, { n: 24, kind: 'star', v: 540 }); c.ring(q.x, q.y + 40, COL.gold, 1.6); if (combo > 2) c.play('crowdCheer', { v: 0.6 }); } else c.burst(q.x, q.y + 40, { n: r.g === 'good' ? 12 : 5 });
    c.points(n1); if (r.g === 'weak' || r.late) sorry = { s: r.late ? w.tagSooner : w.tagLonger, at };
  }
  function slip(at) { const q = me(); st = 'slip'; sorry = { s: w.tagSooner, at: at + 500 }; slipFrom = at; back = null; combo = 0; c.fx('slip'); c.play('slipFloor'); c.shake(1.4); c.flash(COL.red, 0.35); c.buzz([20, 40, 70]); c.word(pickOf(w.slip, 2 + slips++), { size: 46, color: COL.coral, hold: 560 }); if (c.auto == null && slips > 1) c.coach.show(); }
  function topple() { // whoever is behind slides off the end in a heap
    ended = true; const L = c.ctx.client.live || {}, tm = (c.V.game.teams || [[c.me], []]).map((ids) => ids.reduce((q, id) => q + (id === c.me ? c.score / 1000 : (+L[id] || 0) * ((c.V.players.find((p) => p.id === id) || {}).bot ? c.dur / Math.max(1, Math.min(c.t, c.dur)) : 1)), 0) / Math.max(1, ids.length)), win = tm[my] >= tm[1 - my]; /* a bot's bar still has a moment to grow, a person's bumps are over */ if (dial) dial.style.opacity = 0; c.good(); c.fx('end', { win }); c.play(win ? 'crowdCheer' : 'crowdLaugh'); c.shake(1.6); if (win && !c.manual) c.burst(c.w / 2, c.h * 0.5, { n: 26, kind: 'star', v: 560 });
    c.word(win ? w.win : w.lose, { size: 50, win, big: true, color: win ? COL.gold : COL.mint, hold: 1300 });
  }
  c.onDrag({ down(e, at) { pt = { x: e.gx, y: e.gy }; press(at); }, move(e) { pt = { x: e.gx, y: e.gy }; }, up(e, at, cancelled) { if (cancelled) { early = false; if (st === 'hold') { st = 'idle'; back = null; } return; } release(at, e.gx, e.gy); } });

  return {
    frame(t, dt) {
      if (!said) { said = true; c.go(); c.play('snore', { v: 0.7 }); c.coach('hold', () => ({ x: c.w / 2, y: c.h * 0.59 })); }
      if (c.gap && st === 'hold') st = 'idle';
      const s = c.auto; if (s != null) { // tester: human timing, now and then holds on for too long
        if (!auto && st === 'idle') { const r = rng(seed + n * 37 + Math.round(s * 1000)), g = (r() + r() + r() + r() - 2) / 0.577; auto = { at: Math.max(t, ready) + lerp(420, 40, s) * (0.7 + r() * 0.6), off: r() < 0.16 * (1 - s) ? 900 : g * lerp(190, 40, s) + lerp(70, 8, s) }; }
        if (auto && st === 'idle' && t >= auto.at) { auto.from = t; press(t); c.good(); } if (auto && st === 'hold' && t >= from + T + auto.off) release(t, c.w * 0.5, c.h * 0.66);
      }
      if (t >= c.dur - STOP && st === 'hold') release(c.dur - STOP, pt.x, pt.y); // the last wind-up counts as it stands
      if (t >= c.dur - TOPPLE && !ended) topple();
      let wind = 0;
      if (st === 'hold') { const h = t - from; if (h >= T + H) slip(t); else { wind = windOf(h, T, H); if (!topped && h >= T - 40) { topped = true; c.play('tap', { rate: 1.5 }); c.buzz(6); if (s == null && (hits < 2 || slips > hits)) c.word(w.letgo, { size: 60, color: COL.gold, hold: 200 }); /* beginners look at the bench, not at the dial */ } } }
      if (st === 'slip') { wind = 0; if (t - slipFrom > 950) { next(0, t); if (early) { early = false; press(t); } } }
      if (st === 'idle' && back) { const k = (t - back.at) / 90; wind = k < 1 ? back.v * (1 - k) : 0; if (k >= 1) back = null; }
      const tm = c.teams(), diff = tm[my] - tm[1 - my]; border += (clamp(diff / 0.2, -1, 1) - border) * (1 - Math.exp(-dt * 7));
      c.data = { teams: c.V.game.teams, wind, held: st === 'hold', border, team: tm, myTeam: my, slip: st === 'slip', t: clamp(t / c.dur) }; c.update(c.data);
      if (dial) { const x = t - from - T, held = st === 'hold', y = held && x >= PERFECT[0] - 25; tag(y ? w.letgo : held ? (hits < 3 ? w.tagWait : w.tagGo) : sorry && t - sorry.at < 1500 ? sorry.s : hits < 2 ? w.tagHold : w.tagGo, y ? 'go' : held ? 'wait' : sorry && t - sorry.at < 1500 ? 'bad' : hits < 2 ? '' : 'low'); dial.classList.toggle('yel', y); }
      if (dial) { const e = t - from - T, v = st === 'hold' ? wind : wind; nd.style.transform = `rotate(${(90 - ang(v)).toFixed(1)}deg)`; dial.classList.toggle('on', st === 'hold'); if (st === 'hold') label(e >= H * LATE ? w.tooLate : e >= PERFECT[0] ? w.now : w.hold, e >= H * LATE ? 'hot' : e >= PERFECT[0] ? 'go' : 'up'); else label(w.hold, st === 'slip' ? 'dim' : ''); if (st === 'hold' && e > 0) dial.style.setProperty('--wob', Math.sin(t / 26) * clamp(e / H) * 5 + 'px'); else dial.style.setProperty('--wob', '0px'); }
    },
    finish() { if (!ended) topple(); },
  };
}
