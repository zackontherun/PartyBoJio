// Eraser Flick: pull back, let go. Three flicks, the star moves each time. Slides are simulated in small fixed steps, so every phone agrees.
import { rng } from '../engine.js';
import { clamp, lerp, hash, COL } from './core.js';
import { W } from './words.js';
export const TABLE = { x: 1.5, z0: -2.6, z1: 2.2, start: { x: 0, z: 1.7 }, r: 0.2 };
const FLICKS = 3, DRAG = 3.4, REACH = 5.0, STEP = 1 / 120, FROM = 700, SHOW = 1250;

export function layout(seed) { // star and pencil-case bumps for each flick
  const r = rng(seed), side = r() < 0.5 ? -1 : 1, out = [];
  out.push({ star: { x: -side * lerp(0.5, 0.85, r()), z: lerp(-0.55, 0.05, r()) }, bumps: [] });
  out.push({ star: { x: side * lerp(0.75, 1.1, r()), z: lerp(-1.6, -1.0, r()) }, bumps: [{ x: -side * lerp(0.5, 0.95, r()), z: lerp(-0.6, 0.1, r()), r: 0.34 }] });
  out.push({ star: { x: -side * lerp(0.85, 1.15, r()), z: lerp(-2.15, -1.75, r()) }, bumps: [{ x: side * lerp(0.35, 0.8, r()), z: lerp(-1.3, -0.8, r()), r: 0.34 }, { x: -side * lerp(0.95, 1.2, r()), z: lerp(0.0, 0.4, r()), r: 0.26 }] });
  return out;
}
export const worth = (d) => clamp(1.09 * Math.exp(-((Math.max(0, d - 0.05) / 0.74) ** 1.5))); // share of a flick's points for ending d away
// one slide step. o = {x,z,vx,vz,rot,vr}. returns 'clack' | 'fall' | null
export function slide(o, bumps, dt) {
  const v = Math.hypot(o.vx, o.vz); if (v <= DRAG * dt) { o.vx = o.vz = 0; return null; }
  const k = (v - DRAG * dt) / v; o.vx *= k; o.vz *= k; o.x += o.vx * dt; o.z += o.vz * dt; o.rot += o.vr * dt; o.vr *= 1 - 1.6 * dt; let ev = null;
  for (const b of bumps) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || 1e-4, R = b.r + TABLE.r; if (d < R) { const nx = dx / d, nz = dz / d, vn = o.vx * nx + o.vz * nz; o.x = b.x + nx * R; o.z = b.z + nz * R; if (vn < 0) { o.vx -= 1.75 * vn * nx; o.vz -= 1.75 * vn * nz; o.vr += (nx * o.vz - nz * o.vx) * 2.4; ev = 'clack'; } } }
  if (Math.abs(o.x) > TABLE.x || o.z < TABLE.z0 || o.z > TABLE.z1) ev = 'fall';
  return ev;
}
const launch = (dx, dz, power) => { const v = Math.sqrt(2 * DRAG * REACH * power); return { x: TABLE.start.x, z: TABLE.start.z, vx: dx * v, vz: dz * v, rot: 0, vr: dx * 5 + 2.5 * power }; };
export const powerFor = (d) => clamp(d / REACH);

export function eraser(c) {
  const seed = c.V.game.seed, L = layout(seed), pay = 1000 / FLICKS, others = c.V.players.filter((p) => p.id !== c.me).map((p) => p.id);
  let n = 0, o = null, mode = 'aim', aim = null, from = null, still = 0, fall = 0, acc = 0, showAt = 0, shotAt = 0, ready = FROM, said = false, autoAt = null, ghosts = [], meter = null, lastClack = -9, againAt = 0;
  const idle = () => ({ ...TABLE.start, vx: 0, vz: 0, rot: 0, vr: 0, y: 0 }); o = idle();
  const pips = c.pips(FLICKS); pips(0, 'now');
  const full = () => clamp(c.h * 0.23, 130, 215); // px of pull for full power
  function setup() { // friends' erasers slide in as ghosts, as good as their real score so far
    ghosts = others.map((pid) => { const r = rng((seed ^ hash(pid)) + n * 977); return { pid, r, at: c.t + 1300 + r() * 3600, to: null, k: 0 }; });
  }
  setup();
  function ghostEnd(g) { const el = clamp(c.t / c.dur, 0.12, 1), live = clamp((+((c.ctx.client.live || {})[g.pid]) || el * 0.5) / el), q = clamp(live + (g.r() - 0.5) * 0.4, 0.08, 0.97), d = Math.min(1.5, 0.05 + 0.74 * (-Math.log(q / 1.09)) ** (1 / 1.5)), s = L[n].star; for (let i = 0; i < 12; i++) { const a = g.r() * 6.283, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (Math.abs(x) < 1.36 && z > -2.45 && z < 1.3 && !L[n].bumps.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + 0.2)) return { x, z }; } return { x: clamp(s.x, -1.2, 1.2), z: s.z + d * 0.6 }; }

  const spot = (p) => c.project('eraser', 0) || { x: c.w / 2, y: c.h * 0.7 };
  const starAt = () => c.project('star', 0) || { x: c.w * (0.5 + L[n].star.x * 0.24), y: c.h * (0.5 + L[n].star.z * 0.12) };
  function setAim(px, sy) { const len0 = Math.hypot(px, sy), p = clamp(len0 / full()), py = sy * 1.13, len = Math.hypot(px, py); /* the table is seen at a slant */ aim = len0 < 6 ? null : { dx: -px / len, dz: -py / len, power: p }; if (aim && meter) { meter.style.transform = `scaleX(${p})`; meter.style.background = p > 0.92 ? COL.coral : ''; } }
  function shoot(a) {
    aim = null; from = null; if (!a || a.power < 0.07) { c.word(W.eraser.weak, { size: 40 }); return; }
    o = { ...launch(a.dx, a.dz, a.power), y: 0 }; mode = 'slide'; acc = 0; shotAt = c.t; c.good(); c.fx('hit', { power: a.power }); c.play('flick', { v: 0.6 + a.power * 0.5, rate: 0.85 + a.power * 0.4 }); c.shake(0.4 + a.power * 0.8); c.buzz(20);
    const p = spot(); c.ring(p.x, p.y, '#fff', 0.8 + a.power); c.burst(p.x, p.y, { n: 8, v: 260 * (0.6 + a.power), colors: ['#fff', '#ffd9e4'], size: 7 });
  }
  function settle(off) {
    if (mode === 'show') return; mode = 'show'; showAt = c.t; const s = L[n].star, d = Math.hypot(o.x - s.x, o.z - s.z), q = off ? 0 : worth(d), pts = pay * q, p = off ? { x: c.w / 2, y: c.h * 0.42 } : spot(), sp = starAt();
    o.vx = o.vz = 0; pips(n, off ? 'x' : q > 0.8 ? 'a' : q > 0.45 ? 'b' : 'c');
    if (off) { fall = 0.0001; o.vy = 0; c.fx('fall'); c.play('fall'); c.play('crowdLaugh', { v: 0.7 }); c.word(W.eraser.off, { size: 54, color: COL.coral }); c.shake(1); c.buzz([20, 40, 60]); return; }
    c.fx('near', { dist: d }); c.play('near', { rate: 1 + q * 0.4 }); const w = d < 0.14 ? 'bull' : d < 0.36 ? 'close' : d < 0.75 ? 'nice' : d < 1.3 ? 'ok' : 'far';
    c.word(W.eraser[w], { size: w === 'bull' ? 58 : 48, color: q > 0.8 ? COL.gold : q > 0.45 ? COL.mint : '#fff', hold: 700, sub: Math.max(1, Math.round(d * 10)) + ' ' + W.eraser.cm });
    if (w === 'bull') { c.play('crowdCheer', { v: 0.9 }); c.burst(sp.x, sp.y, { n: 30, kind: 'star', v: 560 }); c.shake(1.4); c.flash(COL.gold, 0.35); } else c.burst(p.x, p.y, { n: Math.round(6 + q * 14) });
    c.points(pts);
  }
  function finished() { // nothing left to flick: hand the score in now and enjoy the others
    mode = 'done'; c.coach.off(); c.submit({ score: c.getScore() }); c.sendLive(1, true); c.word(W.done, { size: 58, color: COL.mint, hold: 1300, sub: W.watch }); c.play('ding'); again();
  }
  const again = () => { const sc = (c.V.game || {}).scores || {}; ghosts = others.filter((id) => sc[id] == null).map((pid, i) => { const r = rng((seed ^ hash(pid)) + Math.round(c.t)); return { pid, r, at: c.t + 500 + i * 420 + r() * 700, to: null, k: 0 }; }); againAt = c.t + 4600; };
  function next() { if (n + 1 >= FLICKS || c.left < 900) { if (n + 1 >= FLICKS) finished(); return; } n++; o = idle(); fall = 0; mode = 'aim'; ready = c.t + 60; autoAt = null; pips(n, 'now'); setup(); c.play('pop'); }

  c.onDrag({
    down(e, at) { if (mode !== 'aim' || at < ready - 250) return; from = { x: e.gx, y: e.gy }; if (!meter && !c.manual) { const m = c.add('<i></i>', 'mg-meter', c.lay); m.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);width:190px;bottom:calc(34px + var(--sab))'; meter = m.firstChild; } if (meter) meter.parentNode.style.opacity = 1; c.hud.style.opacity = 0; /* one meter at a time */ c.ribbonOff(); c.good(); },
    move(e) { if (from && mode === 'aim') setAim(e.gx - from.x, e.gy - from.y); },
    up(e, at, cancelled) { if (meter) meter.parentNode.style.opacity = 0; c.hud.style.opacity = 1; if (from && mode === 'aim') { setAim(e.gx - from.x, e.gy - from.y); if (cancelled) { aim = null; from = null; } else if (from.moved !== 0) { const a = aim; shoot(a); } } from = null; },
  });

  return {
    frame(t, dt) {
      if (!said) { said = true; c.go(); c.coach('pull', () => { const p = spot(); return { x: p.x, y: p.y + 20 }; }); }
      const s = c.auto; if (s != null && mode === 'aim' && t >= ready) { // tester: pulls back for a moment, then lets go with human wobble
        if (autoAt == null) { const r = rng(seed + n * 53 + Math.round(s * 997)), g = () => (r() + r() + r() + r() - 2) / 0.577, S = L[n].star, dx = S.x - o.x, dz = S.z - o.z, a = Math.atan2(dx, -dz) + g() * lerp(0.17, 0.022, s), d = Math.hypot(dx, dz) * (1 + g() * lerp(0.26, 0.035, s)); autoAt = { t: t + 900 + (1 - s) * 900, b: t, a: { dx: Math.sin(a), dz: -Math.cos(a), power: powerFor(d) } }; }
        const k = clamp((t - autoAt.b - 200) / (autoAt.t - autoAt.b - 300)); aim = k > 0 ? { ...autoAt.a, power: Math.max(0.02, autoAt.a.power * k) } : null; if (t >= autoAt.t) shoot(autoAt.a);
      }
      if (mode === 'slide') { acc += dt; while (acc >= STEP && mode === 'slide') { acc -= STEP; const ev = slide(o, L[n].bumps, STEP); if (ev === 'clack' && t - lastClack > 70) { lastClack = t; c.fx('clack'); c.play('clack'); c.shake(0.6); const p = spot(); c.burst(p.x, p.y, { n: 8, v: 300, size: 7 }); } if (ev === 'fall') settle(true); else if (!o.vx && !o.vz) settle(false); } o.y = 0; }
      if (fall) { fall += dt; o.vy -= 14 * dt; o.y += o.vy * dt; const v = 1.6; o.x += Math.sign(o.x) * (Math.abs(o.x) > 1.45 ? v * dt : 0); if (o.z < -2.5) o.z -= v * dt; if (o.z > 2.1) o.z += v * dt; o.rot += 9 * dt; }
      if (mode === 'show' && t - showAt > (n + 1 >= FLICKS ? 700 : SHOW)) next(); if (mode === 'done' && t > againAt && !c.over) again();
      for (const g of ghosts) if (t > g.at) { if (!g.to) { g.to = ghostEnd(g); g.k = 0; } g.k = Math.min(1, g.k + dt / 0.8); }
      const gs = ghosts.filter((g) => g.to).map((g) => { const e = 1 - (1 - g.k) ** 2; return { pid: g.pid, x: lerp(TABLE.start.x, g.to.x, e), z: lerp(TABLE.start.z, g.to.z, e) }; });
      c.data = { me: { x: o.x, z: o.z, rot: o.rot, y: Math.max(-6, o.y), off: !!fall }, aim: mode === 'aim' ? aim : null, star: L[n].star, ghosts: gs, flick: n + 1, flicks: FLICKS, bumps: L[n].bumps };
      c.update(c.data);
    },
    finish() { if (mode === 'aim' && aim && from) shoot(aim); if (mode === 'slide') { for (let i = 0; i < 900 && mode === 'slide'; i++) { const ev = slide(o, L[n].bumps, STEP); if (ev === 'fall') settle(true); else if (!o.vx && !o.vz) settle(false); } } }, // a flick already on its way still counts
  };
}
