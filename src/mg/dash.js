// Rooftop Dash: two big buttons, tap the one with the arrow. Same stairs for everyone; a bump into a plant costs 0.65 s.
// Everything a player reads is in floors: you start on your own floor and climb to 20.
import { rng, ROOF, DASH } from '../engine.js';
import { clamp, lerp, COL } from './core.js';
import { ICON } from './icons.js';
import { W, pickOf, fillIn } from './words.js';
const SLIP = 650;

export function stairs(seed, n) { // which side is blocked on each step (1 left, 2 right). One side is always clear, and it stays the same for 2 to 5 steps, so a thumb can find a rhythm
  const r = rng(seed), out = [0]; let side = r() < 0.5 ? 1 : 2; while (out.length < n) { let run = 2 + Math.floor(r() * r() * 4.2); while (run-- > 0 && out.length < n) out.push(side); side = 3 - side; } return out;
}
// The floor somebody is on after `steps` steps. The head start is the first part of the climb: it takes you from your own floor to the leader's floor,
// and from there everyone climbs the same 46 steps, so "2 floors behind" always means behind in the race too.
export function floorAt(steps, need, from, top) { const extra = Math.max(0, need - DASH.base); return steps < extra ? from + ((top - from) * steps) / extra : lerp(top, ROOF, clamp((steps - extra) / (need - extra))); }

export function dash(c) {
  const F = () => c.V.finale, need = F().need[c.me] || DASH.base, pat = stairs(F().seed, need + 12), w = W.dash, others = c.V.players.filter((p) => p.id !== c.me).map((p) => p.id);
  const start = Object.fromEntries(c.V.players.map((p) => [p.id, clamp(+p.floor || 1, 1, ROOF - 1)])), high = Math.max(...Object.values(start)), floorOf = (id, k) => floorAt(k * (F().need[id] || DASH.base), F().need[id] || DASH.base, start[id], high);
  let step = c.t > 1500 ? Math.min(need - 1, Math.floor(c.resume * need)) : 0, side = 0, slipTo = -1, slipN = 0, hitAt = -1, streak = 0, done = false, said = false, autoAt = 0, roofed = {}, prog = {}, endMs = 0, floor = start[c.me], shownN = 0, shownG = null, gapAt = -9e3, lit = {};
  c.keep = () => { const p = c.project('player', c.me); return p ? [{ x: p.x, y: p.y, w: c.w * 0.3 }] : []; };
  const pad = (k) => `<div class="mg-pad ${k}"><i class="aw">${ICON.left}</i><i class="pl">${ICON.plant}</i></div>`, lane = c.add(pad('l') + pad('r'), 'mg-lane', c.lay), pads = [...lane.children];
  const sign = c.add('<div class="n"></div><div class="g"></div>', 'mg-floor', c.hud), nEl = sign.firstChild, gEl = sign.lastChild;
  // the whole stairwell down the left edge: every face at its own height, the roof on top
  const well = c.add('<b class="fl">20</b>' + [...others, c.me].map((id) => `<span class="q ${id === c.me ? 'me' : ''}" data-q="${id}">${c.face(id)}</span>`).join(''), 'mg-climb', c.lay), dots = Object.fromEntries([...well.querySelectorAll('.q')].map((q) => [q.dataset.q, q])), low = Math.min(...Object.values(start)); let wellH = 0, necks = 0;
  const climbers = () => { const y0 = c.zoneTop() + 22, y1 = c.h - 178; if (Math.abs(y1 - y0 - wellH) > 2) { wellH = Math.max(80, y1 - y0); well.style.top = y0 + 'px'; well.style.height = wellH + 'px'; } for (const id in dots) { const y = clamp((lit[id] - low) / (ROOF - low)) * (wellH - 34) + 14; if (Math.abs(y - (dots[id]._y || -9)) > 0.6) { dots[id]._y = y; dots[id].style.transform = `translateY(${(-y).toFixed(1)}px)`; } } };
  const paint = () => { const b = step < need ? pat[step] : 0; pads.forEach((p, k) => p.classList.toggle('x', b === k + 1)); };
  const padMid = (k) => { const a = pads[k].getBoundingClientRect(), b = c.el.getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 }; };

  function tap(k, at, x, y) {
    if (done || c.over || at < slipTo) return; c.good(); pads[k].classList.add('dn'); c.after(90, () => pads[k].classList.remove('dn'));
    if (pat[step] === k + 1) { // bonk
      slipTo = at + SLIP; slipN++; streak = 0; if (hitAt === step) pat[step] = 0; else hitAt = step; // the second bump knocks the plant away
      c.fx('slip', { side: k ? 'right' : 'left' }); c.play('slip'); c.shake(1.1); c.flash(COL.red, 0.35); c.buzz([40, 30, 40]); lane.classList.add('no'); c.after(SLIP, () => { lane.classList.remove('no'); paint(); });
      c.word(pickOf(w.slip, slipN), { size: 48, color: COL.coral, hold: 260 }); if (!c.manual) c.anim(lane, [{ transform: 'none' }, { transform: 'translateX(-12px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-6px)' }, { transform: 'none' }], { duration: 300, fill: 'none' }); return;
    }
    if (step > 1) c.ribbonOff(); side = k; step++; streak++; paint(); c.fx('step', { side: k ? 'right' : 'left' }); c.play('step', { rate: 1 + Math.min(streak, 24) * 0.018, pan: k ? 0.3 : -0.3 }); c.buzz(8);
    if (streak % 20 === 0) c.play('crowdCheer', { v: 0.6 }); if (step === need - 8) c.word(w.last, { size: 40, color: COL.gold, hold: 500 });
    if (step >= need) top(at);
  }
  const off = () => { if (!c.manual) c.anim(lane, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(220px)', opacity: 0 }], { duration: 320 }); };
  function top(at) { done = true; endMs = Math.round(at); c.submit({ ms: endMs, steps: need }); c.sendLive(1, true); roofed[c.me] = 1; c.fx('roof', { pid: c.me }); c.play('roof'); c.play('fireworks'); c.play('crowdCheer'); const before = Object.keys(F().done).filter((id) => id !== c.me && F().done[id].top && F().done[id].ms <= endMs).length;
    c.word(w.places[before] || w.roof, { size: 92, color: COL.gold, hold: 2400, pri: 5, sub: w.roof }); c.shake(1.4); c.buzz([30, 30, 60]); c.burst(c.w / 2, c.h * 0.3, { n: 26, v: 620, kind: 'star', size: 11, big: true }); off(); }
  function out() { if (done || c.sent) return; done = true; c.submit({ ms: Math.round(Math.max(1, c.now())), steps: step }); c.sendLive(step / need, true); c.word(W.time, { size: 84, color: COL.coral, hold: 1500, pri: 9 }); c.play('whistle'); off(); }
  const late = () => { if (!done && c.ctx.client.now() > c.V.deadline - 700) out(); /* the deadline comes closer once somebody is on the roof */ };
  c.every(200, late); paint();
  c.onTap((e, at) => tap(e.gx < c.w / 2 ? 0 : 1, at, e.gx, e.gy), 45);

  function gap() { // one line: who is level with you, who is just ahead of you, or how far ahead you are
    const by = others.map((id) => ({ id, d: Math.abs(lit[id] - floor) })).sort((a, b) => a.d - b.d)[0]; if (by && by.d < 0.5) return [fillIn(w.tail, { n: c.name(by.id) }), true];
    let up = null, dn = null; for (const id of others) { const d = lit[id] - floor; if (d > 0) { if (!up || d < up.d) up = { id, d }; } else if (!dn || -d < dn.d) dn = { id, d: -d }; }
    if (up) { const k = Math.round(up.d); return [k < 1 ? fillIn(w.tail, { n: c.name(up.id) }) : fillIn(k === 1 ? w.behind1 : w.behind, { k, n: c.name(up.id) }), false]; }
    const k = dn ? Math.round(dn.d) : 0; return [w.first + (k ? ', ' + fillIn(k === 1 ? w.ahead1 : w.ahead, { k }) : ''), true];
  }
  return {
    frame(t) {
      if (!said) { said = true; c.go(); c.coach('tap', () => { const p = padMid(pat[step] === 1 ? 1 : 0); return { x: p.x + 8, y: p.y + 12 }; }); }
      const s = c.auto; if (s != null && !done && t > 350 + (1 - s) * 500) { if (!autoAt) autoAt = t; let guard = 0; while (t >= autoAt && !done && guard++ < 4) { const r = Math.abs(Math.sin((step + 1) * 12.9898 + slipN * 78.233 + s * 7) * 43758.5453) % 1, open = pat[step] === 1 ? 1 : pat[step] === 2 ? 0 : side, k = r < 0.13 * (1 - s) && pat[step] ? 1 - open : open, a = autoAt; tap(k, a, c.w * (k ? 0.8 : 0.2), c.h * 0.8); autoAt = a < slipTo ? slipTo + 140 : a + 1000 / lerp(3.1, 6.6, s) * (0.8 + r * 0.4); } }
      late();
      const L = c.ctx.client.live || {}; others.forEach((id) => { const f = F().done[id]; prog[id] = f ? f.steps / F().need[id] : clamp(+L[id] || 0); lit[id] = floorOf(id, prog[id]); }); prog[c.me] = step / need; floor = lit[c.me] = floorOf(c.me, prog[c.me]);
      const n = step >= need ? ROOF : Math.min(ROOF - 1, Math.floor(floor + 1e-6)); if (n !== shownN) { if (shownN) c.squash(nEl, 1.14); shownN = n; nEl.textContent = w.floor + ' ' + n; }
      if (t - gapAt > 220 && !c.ribbon) { gapAt = t; const [g, up] = done ? ['', true] : gap(); if (g !== shownG) { shownG = g; gEl.textContent = g; gEl.classList.toggle('up', up); } }
      if (!c.manual) climbers();
      if (!done && floor > 15.5 && t > necks + 6000) { const near = others.filter((id) => Math.abs(lit[id] - floor) < 0.7).sort((a, b) => Math.abs(lit[a] - floor) - Math.abs(lit[b] - floor))[0]; if (near) { necks = t; c.word(w.neck, { size: 40, color: COL.gold, hold: 900, sub: c.name(near) }); c.play('drumroll', { v: 0.5 }); } }
      c.sendLive(Math.max(0.001, step / need));
      c.update({ me: { step, need, side: side ? 'right' : 'left', slip: t < slipTo, floor }, prog: { ...prog }, start, floors: { ...lit }, pattern: pat });
    },
    state(v) { others.forEach((id) => { const f = v.finale && v.finale.done[id]; if (f && f.top && !roofed[id]) { roofed[id] = 1; c.fx('roof', { pid: id }); c.play('fireworks', { v: 0.6 }); } }); },
    quit() { out(); },
    get step() { return step; }, get done() { return done; }, get ms() { return endMs; }, get slips() { return slipN; },
  };
}
