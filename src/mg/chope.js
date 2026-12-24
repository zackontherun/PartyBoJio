// Chope It: tap the table the moment it really frees up. Six turns on a fixed timetable, the same on every phone.
import { rng } from '../engine.js';
import { clamp, COL } from './core.js';
import { W, pickOf, fillIn } from './words.js';
const TURNS = 6, FROM = 1900, WINDOW = 1500, REST = 240, UP = 620;

export function plan(seed, dur) { // when each table fidgets and leaves
  const r = rng(seed), spare = dur - 120 - FROM - TURNS * (WINDOW + REST), w = Array.from({ length: TURNS }, () => 0.62 + r() * 0.8), sum = w.reduce((a, b) => a + b, 0), out = [];
  let t = FROM, last = -1;
  for (let i = 0; i < TURNS; i++) {
    const delay = Math.max(620, (spare * w[i]) / sum); let table = Math.floor(r() * 3); if (table === last && r() < 0.6) table = (table + 1 + Math.floor(r() * 2)) % 3; last = table;
    const leaveAt = t + delay, n = [0, 1, 1, 2, 3, 3][i], fakes = [];
    for (let k = 0, tries = 0; k < n && tries < 30; tries++) { // half stand up, then sit again
      const d = 480 + r() * 240 - i * 14, same = r() < 0.28, id = same ? table : (table + 1 + Math.floor(r() * 2)) % 3, hi = same ? leaveAt - d - 130 : leaveAt + (i >= 3 ? 260 : -60) - (i >= 3 ? 0 : d * 0.5), at = t + 130 + r() * Math.max(0, hi - t - 130);
      if (hi < t + 130 || fakes.some((f) => f.id === id && at < f.at + f.d + 90 && at + d + 90 > f.at)) continue; fakes.push({ id, at, d }); k++;
    }
    out.push({ start: t, table, leaveAt, end: leaveAt + WINDOW, fakes, say: Math.floor(r() * 99) }); t = leaveAt + WINDOW + REST;
  }
  return out;
}

export function chope(c) {
  const P = plan(c.V.game.seed, c.dur), res = P.map(() => null), pay = 1000 / TURNS;
  let seen = -1, said = {}, bubs = [], autoAt = null, combo = 0, won = false, was = {}, free = null;
  const pips = c.pips(TURNS);
  const spots = [[0.25, 0.42], [0.75, 0.42], [0.5, 0.62]]; // only used until the 3D set answers
  const where = (id) => c.project('table', id) || { x: spots[id][0] * c.w, y: spots[id][1] * c.h };
  const turnAt = (t) => { for (let i = 0; i < TURNS; i++) if (t < P[i].end + REST) return t >= P[i].start ? i : -1; return -1; };

  // Which table is under the finger, judged by what you see: each table owns its diner and its top. The 3D boxes are no use here, because the front
  // diner's box hides the lower half of the back tables. The green ring always counts for the table it is drawn on.
  const ringAt = (p) => ({ x: p.x, y: p.y + Math.min(76, c.h * 0.115) });
  function tableAt(e, at) {
    const i = turnAt(at), T = i < 0 ? null : P[i];
    if (T && !res[i] && at >= T.leaveAt) { const q = ringAt(where(T.table)); if (Math.hypot(q.x - e.gx, q.y - e.gy) < 76) return T.table; }
    const long = Math.min(92, c.h * 0.14); let best = -1, bd = Math.min(150, c.w * 0.36);
    for (let k = 0; k < 3; k++) { const p = where(k), d = Math.hypot(p.x - e.gx, clamp(e.gy, p.y + 4, p.y + long) - e.gy); if (d < bd) { bd = d; best = k; } } return best;
  }
  function slam(id, at, x, y) {
    const i = turnAt(at); if (i < 0 || res[i] || at < P[i].start + 480) return; // between turns, or just too late for the last table: no harm done
    c.good(); bubs.forEach((b) => { if (b.id === id) b.d.remove(); }); const T = P[i];
    if (id !== T.table || at < T.leaveAt) {
      res[i] = { r: 'glare', id, at }; combo = 0; pips(i, 'x'); c.fx('glare', { id }); c.play('glare'); c.shake(1.1); c.flash(COL.red, 0.35); c.buzz([30, 40, 30]);
      const late = at >= T.leaveAt; c.word(late ? W.chope.wrong : pickOf(W.chope.glare, T.say), { size: 50, color: COL.coral, hold: 800, sub: late ? '' : W.chope.early, subSize: 26 }); return;
    }
    const ms = Math.round(at - T.leaveAt), q = clamp((WINDOW - ms) / 1250), n = Math.round(pay * q), g = ms <= 400 ? 'perfect' : ms <= 700 ? 'good' : ms <= 1100 ? 'ok' : 'slow';
    res[i] = { r: 'mine', id, at, ms }; combo = q > 0.5 ? combo + 1 : 0; pips(i, q > 0.8 ? 'a' : q > 0.4 ? 'b' : 'c');
    won = true; c.cue(null); c.fx('slam', { id, ms }); c.play('slam', { rate: 1 + combo * 0.05 }); if (g === 'perfect') c.play('crowdCheer', { v: 0.5 }); c.shake(g === 'perfect' ? 1.5 : 0.9); c.buzz(25);
    c.word((ms / 1000).toFixed(2) + W.chope.sec, { size: g === 'perfect' ? 60 : 50, color: g === 'perfect' ? COL.gold : g === 'good' ? COL.mint : '#fff' });
    c.burst(x, y, { n: g === 'perfect' ? 24 : 12, kind: g === 'perfect' ? 'star' : 'conf', colors: ['#fff', COL.gold, '#8fe0ff', COL.mint] }); c.ring(x, y, g === 'perfect' ? COL.gold : '#fff', 1.4); c.points(n);
  }
  function stolen(T) { // somebody else is sitting there now. Named only if a rival really did score while this table was free
    const L = c.ctx.client.live || {}, [pid, up] = c.V.players.filter((p) => p.id !== c.me).map((p) => [p.id, (+L[p.id] || 0) - (was[p.id] || 0)]).sort((a, b) => b[1] - a[1])[0] || [], n = up > 0.02 ? c.name(pid) : '';
    c.word(n ? fillIn(W.chope.stole, { n }) : pickOf(W.chope.lost, T.say), { size: 42, color: COL.coral, hold: 620, sub: W.chope.slowSub, subSize: 26 }); c.play('crowdOoh', { v: 0.7 }); c.flash(COL.red, 0.3); if (!n || c.manual) return;
    const p = where(T.table), d = c.add(`<div class="in">${c.face(pid)}</div>`, 'mg-thief', c.lay); d.style.transform = `translate(${p.x}px,${p.y + 40}px)`; c.anim(d.firstChild, [{ transform: 'translateY(-120px) scale(.4)', opacity: 0 }, { transform: 'scale(1.25,.85)', opacity: 1, offset: 0.12 }, { transform: 'none', offset: 0.2 }, { transform: 'none', opacity: 1, offset: 0.88 }, { transform: 'scale(.4)', opacity: 0 }], { duration: 1150 }, () => d.remove());
  }
  function ring(T, on) { // a table that is really free: a green ring that closes as the chance goes. A fake never gets one
    if (c.manual) return; if (!on) { if (free) { free.d.remove(); free = null; } return; } if (free) return;
    const d = c.add(`<div class="in"><svg viewBox="-70 -70 140 140"><circle r="56" class="k"/><circle r="56" class="g" pathLength="100"/></svg>${c.txt(W.chope.tap, '#fff', 'font-size:30px')}</div>`, 'mg-free', c.lay); c.anim(d.firstChild, [{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 160 }); free = { d, g: d.querySelector('.g') };
  }
  function bubble(id, text, ms, go) { // what the diner says; the body always tells the truth first
    if (c.manual || c.ribbon) return; bubs = bubs.filter((b) => b.d.isConnected); if (go) bubs.forEach((b) => b.d.remove()); else if (bubs.length) return; // one voice at a time, and the honest one wins
    const p = where(id), d = c.add(`<div><span>${text}</span></div>`, 'mg-bub' + (go ? ' go' : '')); const place = () => { const q = where(id), hw = d.firstChild.offsetWidth / 2 + 8; d.style.transform = `translate(${clamp(q.x, hw, c.w - hw)}px,${Math.max(q.y - Math.min(56, c.h * 0.062), c.zoneTop() + 40)}px)`; }; place(); // above the head: the body tells the truth, so it stays in view
    c.anim(d.querySelector('span'), [{ transform: 'scale(.2) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.12) rotate(3deg)', opacity: 1, offset: 0.16 }, { transform: 'scale(1)', offset: 0.26 }, { transform: 'scale(1)', opacity: 1, offset: 0.88 }, { transform: 'scale(.6)', opacity: 0 }], { duration: ms }, () => d.remove()); bubs.push({ d, id, place }); return p;
  }
  c.onTap((e, at) => { const i = turnAt(at); if (free && i >= 0 && !res[i]) at = Math.max(at, P[i].leaveAt + 1); /* the ring is on the screen, so it cannot be too early */ const id = tableAt(e, at); if (id >= 0) slam(id, at, e.gx, e.gy); });

  return {
    frame(t) {
      if (!said.go) { said.go = 1; c.go(); c.coach('tap', () => { const n = turnAt(c.t), T = P[n]; if (n < 0 || res[n] || c.t < T.leaveAt + 120) return null; const p = where(T.table); return { x: p.x + 30, y: p.y + 104 }; }); /* the hand only ever points at a table that is really free */ }
      const i = turnAt(t), tables = [0, 1, 2].map(() => ({ st: 'busy', t: 0 }));
      if (i >= 0) {
        const T = P[i], R = res[i];
        if (seen !== i) { seen = i; if (!R) pips(i, 'now'); autoAt = null; was = { ...(c.ctx.client.live || {}) }; }
        if (!won && c.auto == null && !c.ribbon) { const g = t >= T.leaveAt + 170 && t < T.end && !R, f = !g && T.fakes.some((q) => t > q.at + 170 && t < q.at + q.d); c.cue(R && R.r === 'glare' ? W.chope.cueEarly : g ? W.chope.cueGo : f ? W.chope.cueFake : W.chope.cueWait, R && R.r === 'glare' ? 'bad' : g ? 'go' : f ? 'warn' : ''); }
        for (const f of T.fakes) if (t >= f.at && t < f.at + f.d) { if (f.id !== T.table || t < T.leaveAt) tables[f.id] = { st: 'fake', t: (t - f.at) / f.d }; const k = 'f' + i + f.at; if (!said[k]) { said[k] = 1; c.play('fake', { v: 0.7, pan: (f.id === 0 ? -0.5 : f.id === 1 ? 0.5 : 0) }); if (i > 0) bubble(f.id, pickOf(i % 2 ? W.chope.tease : W.chope.chat, T.say + Math.round(f.at)), f.d + 420); } }
        if (t < T.leaveAt) ring(null, false); else {
          const el = t - T.leaveAt; tables[T.table] = el < UP ? { st: 'leaving', t: el / UP } : { st: 'free', t: clamp((el - UP) / (WINDOW - UP)) };
          if (!said['l' + i] && el > 170 && !(R && R.r === 'mine')) { said['l' + i] = 1; if (c.auto == null && !res.some((q) => q && q.r === 'mine')) c.coach.show(); if (el < 900) { bubble(T.table, pickOf(W.chope.bye, T.say), 900, true); c.play('pop', { v: 0.6 }); } }
          if (R && R.r === 'mine') tables[T.table] = { st: 'mine', t: clamp((t - R.at) / 300) };
          else if (t >= T.end) { tables[T.table] = { st: 'lost', t: clamp((t - T.end) / REST) }; if (!R) { res[i] = { r: 'lost' }; combo = 0; c.good(); pips(i, 'x'); stolen(T); } }
          const show = !R && el > 170 && t < T.end; ring(T, show); if (show) { const q = ringAt(where(T.table)); free.d.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; free.g.style.strokeDashoffset = (100 * clamp((el - 170) / (WINDOW - 170))).toFixed(1); }
        }
        c.data = { tables, turn: i + 1, turns: TURNS };
        const s = c.auto; if (s != null && !R) { // the tester plays with human-like delay and mistakes
          if (autoAt == null) { const r = rng(c.V.game.seed + i * 77 + Math.round(s * 1000)); const slip = r() < 0.26 * (1 - s) && T.fakes.length; const f = T.fakes[0]; autoAt = slip ? [f.at + 260, f.id] : [T.leaveAt + 300 + (1 - s) * 700 + (r() - 0.5) * 260 * (1.25 - s), T.table]; }
          if (t >= autoAt[0]) { const p = where(autoAt[1]); slam(autoAt[1], autoAt[0], p.x, p.y + 30); }
        }
      } else ring(null, false);
      if (i < 0) c.data = { tables, turn: 1, turns: TURNS };
      bubs = bubs.filter((b) => b.d.isConnected && (b.place(), true));
      c.update(c.data);
    },
    results: res,
  };
}
