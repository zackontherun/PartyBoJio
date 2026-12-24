// Peak Hour: let people out first, then tap like mad to squeeze in before the doors shut. Three trains, each fuller and quicker.
import { rng } from '../engine.js';
import { clamp, lerp, hash, smooth, COL } from './core.js';
import { W, pickOf } from './words.js';
const TRAINS = 3, FIRST = 1600, ARRIVE = 520, LEAVE = 760, DOOR = 0.6; // DOOR: how far along the doorway is
const GAP = [3350, 2850, 2450], CLOSE = [1150, 1000, 900], HEAVY = [0.03, 0.1, 0.13], WAVE = [0.2, 0.38, 0.48]; // gap ms, beeping ms, steady push back, wave push back (per second)
const CAP = 9, SPEED = 0.2, TOL = 110; // taps a second that still help; how hard a tap shoves; ms of "too early" that is forgiven
const GRUMPY = [1, 0.84, 0.62, 0.4, 0.26]; // how well you can shove after bumping into that many people who were getting off
const PAY = 1000 / TRAINS, HALF = 0.4, EARLY = 0.45, DEEP = 0.15; // a train is worth: getting through the door, being early, moving right in

export function plan(seed, dur) { // when each train opens, frees up, beeps and leaves
  const r = rng(seed), g = GAP.map((x) => x + (r() - 0.5) * 560), k = CLOSE.map((x) => x + (r() - 0.5) * 260), w = [0, 1, 2].map(() => 0.55 + r() * 0.9), sum = w.reduce((a, b) => a + b), spare = dur - FIRST - ARRIVE * 2 - LEAVE * 3 - g.reduce((a, b) => a + b) - k.reduce((a, b) => a + b) - 2700, out = []; let t = 0;
  for (let i = 0; i < TRAINS; i++) {
    const at = t, open = at + (i ? ARRIVE : FIRST), free = open + 900 + (Math.max(0, spare) * w[i]) / sum, beep = free + g[i], shut = beep + k[i], waves = []; t = i === TRAINS - 1 ? dur : shut + LEAVE;
    for (let q = 850 + r() * 450; q < g[i] + k[i] - 350; q += 1050 + r() * 560) waves.push(free + q);
    out.push({ at, open, free, beep, shut, end: t, waves, say: Math.floor(r() * 99) });
  }
  return out;
}
export const paid = (p) => (p < DOOR ? 0.16 * clamp(p / DOOR) : lerp(0.2, HALF, (clamp(p) - DOOR) / (1 - DOOR))) + DEEP * clamp((p - 1) / 0.55); // share of a train's points for reaching p

export function mrt(c) {
  const seed = c.V.game.seed, T = plan(seed, c.dur), w = W.mrt, others = c.V.players.filter((p) => p.id !== c.me).map((p) => p.id);
  let cur = -1, p = 0, see = 0, best = 0, inAt = 0, done = null, bumps = 0, staggerTo = -1, uses = [], fuel = 1, fuelAt = 0, taps = 0, combo = 0, phase = '', said = {}, beeps = 0, tick = 0, lastTap = -9e3, pt = null, pals = {}, auto = null, sign = null, doors = false, everGood = false;
  c.el.classList.add('mg-up');
  // bottom track: my face runs from the yellow line to the train door, everyone else is a dot
  const trk = c.manual ? null : c.add(`<div class="bar"><i class="dr"></i><b class="fill"></b></div>${others.map((id) => `<u data-o="${id}" style="--pc:${c.accent(id)}"></u>`).join('')}<div class="fc">${c.face(c.me)}</div>`, 'mg-trk', c.lay), fill = trk && trk.querySelector('.fill'), fc = trk && trk.querySelector('.fc'), dots = trk ? [...trk.querySelectorAll('u')] : [];
  const me = () => c.project('player', c.me) || c.project('player', 0) || { x: c.w / 2, y: c.h * 0.56 };
  const at = (t) => { for (let i = 0; i < TRAINS; i++) if (t < T[i].end || i === TRAINS - 1) return i; return 0; };
  const wave = (i, t) => { let m = 0; for (const q of T[i].waves) { const u = (t - q) / 680; if (u > 0 && u < 1) m = Math.sin(u * Math.PI) ** 2; } return m; };

  // The sign over the platform is the only word in this game. WAIT is red, TAP is green, HURRY flashes. shout() borrows it for a moment.
  let base = null, back = 0;
  function draw(kind, word, a, b) {
    if (sign) sign.remove(); const fs = Math.min(62, (c.w - 88) / (word.length * 0.66)); sign = c.add(`<div style="--b1:${a};--b2:${b}">${c.txt(word, '', `font-size:${fs.toFixed(0)}px`)}</div>`, 'mg-sign ' + kind, c.top);
    c.anim(sign.firstChild, [{ transform: `scale(${word.length > 5 ? 1.1 : 1.25}) rotate(-3deg)` }, { transform: 'scale(.94) rotate(1deg)', offset: 0.5 }, { transform: 'none' }], { duration: 220 });
  }
  function show(...a) { if (c.manual) return; base = a; back = 0; if (!c.ribbon) draw(...a); }
  function shout(word, a, b, ms = 750) { if (c.manual) return; c.ribbonOff(); draw('in', word, a, b); back = c.t + ms; }
  function board(i) { // a new train: everybody is back behind the yellow line
    cur = i; p = see = best = inAt = 0; done = null; bumps = 0; combo = taps = beeps = 0; uses = []; auto = null; doors = false; staggerTo = -1; phase = '';
    const el = clamp(c.t / c.dur, 0.12, 1); pals = {}; for (const id of others) { const r = rng((seed ^ hash(id)) + i * 977), live = +((c.ctx.client.live || {})[id]) || el * 0.5, q = clamp(live / el + (r() - 0.5) * 0.3 - (i - 1) * 0.08, 0.1, 1); pals[id] = { lag: 180 + r() * 420, q, r: r() * 6 }; }
  }
  function pal(id, i, t) { const o = pals[id], tr = T[i], x = t - tr.free - o.lag, W0 = tr.shut - tr.free - o.lag; if (!o || x <= 0) return 0; const end = o.q > 0.42 ? 1 : o.q * 2.1, need = o.q > 0.42 ? lerp(W0 * 0.97, 1500, (o.q - 0.42) / 0.58) : W0, k = clamp(x / need); return clamp(end * (k ** 0.8) - (k < 1 ? wave(i, t) * 0.07 : 0) + (k < 1 ? Math.sin(t / 130 + o.r) * 0.012 : 0)); } // friends move about as well as they are really scoring

  const room = () => Math.max(0, (cur + 1) * PAY + 0.5 - c.score); // nobody can hold more than the trains so far are worth, even after coming back from a dropped connection
  function earn() { // points tick up with every step deeper; being pushed back never takes any away
    if (p <= best) return; const add = (paid(p) - paid(best)) * PAY; best = p; c.score += Math.min(add, room());
  }
  function bounce(t) {
    bumps++; staggerTo = t + 430; combo = 0; p = Math.max(-0.36, Math.min(p, 0) - 0.12); c.fx('bounce'); c.play('bounceBack'); c.play('glare'); if (bumps > 1) c.play('crowdOoh', { v: 0.6 }); c.shake(1.25); c.flash(COL.red, 0.4); c.buzz([30, 40, 30]); shout(pickOf(w.bounce, bumps - 1 + T[cur].say), '#ff9a86', '#e2402a');
  }
  function enter(t) { // through the door
    const x = t - T[cur].free, f = clamp((x - 1650) / (T[cur].shut - T[cur].free - 1650)), n = Math.round(Math.min(room(), PAY * EARLY * lerp(1, 0.14, f))), grade = f < 0.34 ? 'first' : 'ok', q = me(); inAt = t; done = grade; everGood = true;
    c.fx('in', { grade }); c.play(grade === 'first' ? 'kickPerfect' : 'safe'); c.play('crowdCheer', { v: grade === 'first' ? 0.9 : 0.5 }); c.shake(1.5); c.buzz(30); c.flash(grade === 'first' ? COL.gold : COL.mint, 0.35);
    c.burst(q.x, q.y, { n: grade === 'first' ? 28 : 16, kind: grade === 'first' ? 'star' : 'conf' }); c.ring(q.x, q.y, COL.gold, 1.5); c.points(n);
    show('mash', w.movein, '#5ff0bd', '#17a97c'); shout(pickOf(w[grade], T[cur].say), '#ffe48a', '#ffb52e', 650);
  }
  function shove(t, x, y) {
    const i = at(t), tr = T[i]; if (i !== cur || t >= tr.shut) return;
    if (t < tr.open + 200) { c.play('step', { v: 0.4 }); return; } // the doors are still shut: no harm done
    if (t < tr.free - TOL) { if (t >= staggerTo) bounce(t); return; }
    if (t < staggerTo) return;
    // only about 9 taps a second help, one thumb or two; slower tapping gets a bit more out of each tap
    fuel = Math.min(1.8, fuel + ((t - fuelAt) / 1000) * CAP); fuelAt = t; const use = Math.min(1, fuel); fuel -= use; uses = uses.filter((u) => t - u[0] < 600); uses.push([t, use]);
    const rate = clamp(uses.reduce((s, u) => s + u[1], 0) / 0.6, 2.2, CAP), power = SPEED * use * rate ** -0.42 * GRUMPY[Math.min(bumps, 4)]; taps++; combo++; lastTap = t; if (!pt) pt = {}; pt.x = x; pt.y = y; c.good();
    const was = p; p = Math.min(1.55, p + power); earn(); c.fx('shove', { power: clamp(use * GRUMPY[Math.min(bumps, 4)]) }); c.play('shove', { v: 0.45 + use * 0.4, rate: 0.85 + clamp(p) * 0.55 }); c.shake(0.22 + 0.1 * use); c.buzz(8);
    if (use > 0.4) c.burst(x, y, { n: 3, v: 260, up: 160, size: 8, colors: ['#fff', c.accent(c.me)] });
    if (was < DOOR && p >= DOOR && !said['d' + cur]) { said['d' + cur] = 1; c.play('pop'); }
    if (was < 1 && p >= 1) enter(t); else if (was < 1.55 && p >= 1.55) show('in', w.in, '#5ff0bd', '#17a97c');
  }
  function shut(quiet) { // the doors have closed
    const q = me(); doors = true; combo = 0; c.good(); if (done) { if (!quiet) c.play('doorsClose'); return; } if (quiet) { done = 'miss'; return; }
    c.play('doorsClose');
    if (p >= DOOR) { done = 'half'; everGood = true; c.fx('in', { grade: 'half' }); c.play('bagStuck'); c.play('crowdLaugh', { v: 0.8 }); c.shake(1.3); c.burst(q.x, q.y, { n: 12 }); show('in', pickOf(w.half, T[cur].say), '#ffd98a', '#ff9a2e'); }
    else { done = 'miss'; c.fx('miss'); c.play('crowdOoh', { v: 0.8 }); show('in', pickOf(w.miss, T[cur].say), '#a99bd8', '#6a57ab'); }
  }
  c.onTap((e, t) => shove(t, e.gx, e.gy), 0);

  return {
    frame(t, dt) {
      if (!said.go) { said.go = 1; c.go(); c.loop('crowd', true, { v: 0.35 }); c.coach('mash', () => (phase === 'push' || phase === 'closing') && !done && p < 1 ? { x: c.w / 2, y: c.h * 0.7 } : null); if (t < 2500) board(0); else board(at(t)); /* joined halfway */ }
      const i = at(t), tr = T[i]; if (i !== cur) { if (!doors) shut(true); board(i); }
      const ph = t < tr.open ? 'arrive' : t < tr.free ? 'out' : t < tr.beep ? 'push' : t < tr.shut ? 'closing' : 'leave';
      if (ph !== phase) { phase = ph;
        if (ph === 'arrive') { show('ready', i === 2 ? w.last : i ? w.nextTrain : w.arrive, '#8f7bff', '#5b3fd6'); c.play('trainArrive'); }
        if (ph === 'out') { show('wait', w.wait, '#ff9a86', '#e2402a'); c.play('doorsOpen'); c.play('crowdOut', { v: 0.8 }); }
        if (ph === 'push') { show('mash', w.push, '#5ff0bd', '#17a97c'); c.play('go'); c.flash(COL.mint, 0.45); c.shake(0.8); if (c.auto == null && (i === 0 || !everGood)) c.coach.show(); }
        if (ph === 'closing' && !inAt) show('hot', w.closing, '#ffd23f', '#ff6b2e');
      }
      if (ph === 'closing') { const n = Math.floor((t - tr.beep) / 230) + 1; if (n > beeps) { beeps = n; if (n === 1) c.play('doorBeep'); if (!inAt) c.flash(COL.red, 0.16, 180); } }
      if (ph === 'leave' && !doors) { shut(); c.play('trainLeave'); }
      if (base && !c.manual && (back ? t > back : !sign && !c.ribbon)) { back = 0; draw(...base); }
      const s = c.auto; if (s != null) { // tester: human reaction, human thumbs, sometimes too keen
        if (!auto) { const r = rng(seed + i * 71 + Math.round(s * 1000)); auto = { r, go: tr.free + lerp(620, 190, s) * (0.8 + r() * 0.4), every: 1000 / (lerp(2.7, 8.9, s) * (0.93 + r() * 0.14)), early: r() < 0.5 * (1 - s) ? tr.open + 260 + r() * 300 : 0, next: 0 }; }
        if (auto.early && t >= auto.early && t < tr.free) { auto.early = 0; shove(t, c.w * 0.5, c.h * 0.7); }
        if (t >= auto.go && t >= auto.next && t < tr.shut) { auto.next = t + auto.every * (0.8 + auto.r() * 0.4); shove(t, c.w * (tick % 2 ? 0.42 : 0.58), c.h * 0.7); }
      }
      const wv = ph === 'push' || ph === 'closing' ? wave(i, t) : 0;
      if ((ph === 'push' || ph === 'closing') && p < 1 && p > -0.3 && !c.gap) { // squashed passengers push back, hardest in the doorway
        const k = smooth((p - 0.12) / 0.55), back = (HEAVY[i] + WAVE[i] * wv) * k; p = Math.max(Math.min(p, 0), p - back * dt);
        if (wv > 0.6 && p > 0.3) { const id = 'w' + i + tr.waves.findIndex((q) => t < q + 680); if (!said[id]) { said[id] = 1; c.play('squash', { v: 0.7 }); c.shake(0.7); } }
      }
      see += (p - see) * (1 - Math.exp(-dt * 20)); if (combo > 1 && t - lastTap > 900) { combo = 0; }
      const ot = {}; for (const id of others) ot[id] = pal(id, i, Math.min(t, tr.shut));
      const m = clamp(done === 'first' || done === 'ok' ? Math.max(see, 0.985) : see); c.data = { phase: ph, t: clamp(ph === 'arrive' ? (t - tr.at) / (tr.open - tr.at) : ph === 'out' ? (t - tr.open) / (tr.free - tr.open) : ph === 'push' ? (t - tr.free) / (tr.beep - tr.free) : ph === 'closing' ? (t - tr.beep) / (tr.shut - tr.beep) : (t - tr.shut) / (tr.end - tr.shut)), me: m > 0.984 ? 1 : m, others: ot, train: i, trains: TRAINS, crowd: clamp([0.45, 0.65, 0.82][i] + wv * 0.18), stuck: done === 'half', in: !!inAt, wave: wv, deep: clamp((see - 1) / 0.55), back: clamp(-see / 0.36) };
      c.update(c.data);
      if (trk) { const W0 = trk.clientWidth || c.w - 48, pos = (v) => 23 + clamp(v) * (W0 - 46); fc.style.transform = `translate(${pos(see).toFixed(1)}px,0) scale(${1 + (t - lastTap < 80 ? 0.12 : 0)})`; fill.style.transform = `scaleX(${clamp((pos(see)) / W0).toFixed(3)})`; dots.forEach((d) => { d.style.transform = `translate(${pos(ot[d.dataset.o] || 0).toFixed(1)}px,0)`; }); trk.classList.toggle('hot', ph === 'closing' && !inAt); }
    },
    finish() { if (!doors && c.t >= T[cur < 0 ? 0 : cur].shut) shut(); c.loop('crowd', false); if (sign) sign.remove(); },
  };
}
