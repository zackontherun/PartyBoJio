// Shared parts of every mini-game: one clock, one loop, one submit, touch, juice, clean-up.
import { CHARS } from '../content.js';
import { useCSS } from './css.js';
import { ICON } from './icons.js';
import { W, fillIn, pickOf } from './words.js';

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const esc = (s) => String(s == null ? '' : s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const COL = { ink: '#1a1038', cream: '#fff6e0', coral: '#ff6b57', mint: '#38d6a8', mango: '#ffb52e', sky: '#5cc8ff', gold: '#ffd23f', red: '#ff4a3d', white: '#ffffff' };
const TIMEUP = 270; // ms that TIME! stands alone; by then the last live scores have come in
const GRACE = 1100; // ms kept free before V.deadline so the score reaches the host in time

/* ctx.test (lab only): { manual:true } = no frames, no DOM effects; the lab moves the clock with core.run(t). */
export function createCore(ctx, dur, startAt) {
  const test = ctx.test || null, manual = !!(test && test.manual);
  const { root, scene, audio, client } = ctx;
  let V = ctx.V; const me = V.me;
  const key = V.phase + ':' + V.round + ':' + ((V.game || V.finale || {}).seed);
  let raf = 0, stopped = false, over = false, sent = false, frozen = false;
  const offs = [], anims = new Set(), timers = new Set(), warned = {};
  const guard = (tag, f) => { try { return f(); } catch (e) { if (!warned[tag]) { warned[tag] = 1; console.warn('mini-game ' + tag + ': ' + (e && e.message)); } } };

  // ---------- clock: ms since the game began, the same moment on every phone ----------
  const endHost = dur ? Math.min(ctx.endsAt || Infinity, (V.deadline || Infinity) - GRACE) : (ctx.endsAt || V.deadline);
  const startHost = dur ? endHost - dur : startAt || client.now();
  let points = 0, base = 0, simT = 0; // base: performance.now() at game time 0
  const sync = () => { base = performance.now() - (client.now() - startHost); };
  sync();
  const now = () => (manual ? simT : performance.now() - base);

  const c = {
    ctx, me, dur, manual, W, ICON, get score() { return points; }, set score(v) { points = v > 1000 && !c.noScore ? 1000 : v; }, /* a skill score never passes 1000 */ get V() { return V; }, set V(v) { V = v; }, get over() { return over; }, get stopped() { return stopped; }, get sent() { return sent; },
    t: now(), dt: 0, gap: 0, now,
    get left() { return dur - c.t; },
    get w() { return size.w; }, get h() { return size.h; },
    // game time of a touch: uses the event's own time stamp, so a slow frame never costs anyone points
    at(e) { const n = now(); if (manual || !e || !e.timeStamp) return n; const a = e.timeStamp - base; return a > n || a < n - 250 ? n : a; },
    // skill of the self-playing tester, or null for a real person
    get auto() { const a = test && test.auto != null ? test.auto : (typeof window !== 'undefined' && window.__htl && window.__htl.auto); return a == null || a === false ? null : a === true ? 0.7 : clamp(+a); },
  };

  const fresh = c.t < 1500; // here from the start, not joined halfway
  // back after a dropped connection: carry on from the last score the host heard
  c.resume = clamp(+(client.live || {})[me] || 0); if (dur && c.t > 2500 && c.resume > 0) c.score = c.resume * 1000;

  // ---------- DOM ----------
  const freeCSS = useCSS();
  const el = document.createElement('div'); el.className = 'mg' + (dur ? ' mg-sk' : ''); el.setAttribute('role', 'application');
  const mine = V.players.find((p) => p.id === me) || V.players[0];
  el.style.setProperty('--me', (CHARS[mine.char] || {}).accent || COL.gold);
  el.innerHTML = '<div class="mg-shk"><div class="mg-flash"></div><div class="mg-lay a"></div><canvas class="mg-cv"></canvas><div class="mg-lay b"></div></div>';
  root.appendChild(el);
  const shk = el.firstChild, flashEl = shk.children[0], cv = shk.querySelector('canvas'); c.el = el; c.lay = shk.querySelector('.a'); c.top = shk.querySelector('.b');
  const size = { w: 390, h: 844, x: 0, y: 0 };
  const measure = () => { const r = el.getBoundingClientRect(); size.w = r.width || innerWidth || 390; size.h = r.height || innerHeight || 844; size.x = r.left; size.y = r.top; const d = Math.min(1.5, window.devicePixelRatio || 1); if (!manual) { cv.width = Math.round(size.w * d); cv.height = Math.round(size.h * d); cv._d = d; } };
  measure();
  c.add = (html, cls, to = c.lay) => { const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; to.appendChild(d); return d; };
  c.txt = (s, color, extra = '') => `<span class="mg-t" data-t="${esc(s)}" style="${color ? '--c:' + color + ';' : ''}${extra}">${esc(s)}</span>`;

  // ---------- listeners and timers that always get cleaned up ----------
  c.on = (target, ev, fn, opt) => { target.addEventListener(ev, fn, opt); offs.push(() => target.removeEventListener(ev, fn, opt)); };
  c.after = (ms, fn) => { if (manual) return 0; const id = setTimeout(() => { timers.delete(id); if (!stopped) fn(); }, ms); timers.add(id); return id; };
  c.every = (ms, fn) => { if (manual) return; const id = setInterval(fn, ms); offs.push(() => clearInterval(id)); };
  c.clear = (id) => { clearTimeout(id); timers.delete(id); };
  c.on(el, 'contextmenu', (e) => e.preventDefault()); c.on(el, 'selectstart', (e) => e.preventDefault()); c.on(el, 'dragstart', (e) => e.preventDefault());
  c.on(window, 'resize', measure); c.on(window, 'orientationchange', () => c.after(350, measure));
  const wake = () => { if (document.hidden) { if (dur && over && !c.noScore) c.submit({ score: c.getScore() }); else if (dur && !over && dur - now() < 2600) end(true); return; } sync(); check(); };
  c.on(document, 'visibilitychange', wake); c.on(window, 'pageshow', wake); c.on(window, 'pagehide', (e) => { if (dur && !over) end(true); else if (dur && !c.noScore) c.submit({ score: c.getScore() }); if (!e.persisted && c.ctx.client.closing) c.ctx.client.closing(); });

  let quiet = 0;
  // ---------- touch: pointer events only ----------
  const pos = (e) => { e.gx = e.clientX - size.x; e.gy = e.clientY - size.y; quiet = Math.max(quiet, c.t); return e; };
  // tap(e): every finger that lands, minus the double contact a thumb makes
  c.onTap = (fn, gapMs = 40) => { let last = -1e9; c.on(el, 'pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); if (over || stopped) return; const a = c.at(e); if (a - last < gapMs) return; last = a; ripple(pos(e).gx, e.gy); fn(e, a); }); };
  // drag: one finger owns it until it lifts; other fingers are ignored
  c.onDrag = ({ down, move, up }) => {
    let id = null;
    c.on(el, 'pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); if (id != null || over || stopped) return; id = e.pointerId; guard('capture', () => el.setPointerCapture(id)); pos(e); ripple(e.gx, e.gy); down(e, c.at(e)); });
    c.on(el, 'pointermove', (e) => { if (e.pointerId !== id || stopped) return; e.preventDefault(); move(pos(e), c.at(e)); });
    const fin = (e) => { if (e.pointerId !== id) return; id = null; if (!stopped) up(pos(e), c.at(e), e.type === 'pointercancel'); };
    c.on(el, 'pointerup', fin); c.on(el, 'pointercancel', fin); c.on(el, 'lostpointercapture', fin);
    return () => { id = null; };
  };
  // buttons: act on finger down, look pressed until it lifts
  c.press = (b, fn) => { c.on(b, 'pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); if (stopped || b.disabled) return; b.classList.add('dn'); pos(e); ripple(e.gx, e.gy); fn(e); }); const u = () => b.classList.remove('dn'); c.on(b, 'pointerup', u); c.on(b, 'pointercancel', u); c.on(b, 'pointerleave', u); };

  // ---------- scene and sound, never allowed to break the game ----------
  let mute = false; c.update = (d) => { if (mute) return; if (!manual) guard('scene.update', () => scene.update({ live: client.live, teams: (V.game || {}).teams, ...d })); else if (test.update) test.update(d); };
  c.fx = (n, d) => { if (test && test.fx) test.fx(n, d); if (manual) return; guard('scene.fx ' + n, () => { const r = scene.fx(n, d); if (r && r.catch) r.catch(() => {}); }); };
  c.project = (kind, id) => { if (manual) return null; const p = guard('scene.project', () => scene.project(kind, id)); return p && p.visible !== false && p.x === p.x && p.y === p.y ? { x: p.x - size.x, y: p.y - size.y } : null; };
  c.hit = (e) => (manual ? null : guard('scene.pick', () => scene.pick(e.clientX, e.clientY)) || null);
  c.play = (n, o) => { if (test && test.sound) test.sound(n); if (!manual) guard('audio', () => audio.play(n, o)); };
  const loops = {}; c.loop = (n, on, o) => { if (manual) return; if (!!loops[n] === !!on && !o) return; loops[n] = on; if (test && test.sound && on) test.sound('loop:' + n); guard('audio.loop', () => audio.loop(n, on, o)); };
  c.buzz = (ms) => { if (!manual && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) guard('vibrate', () => navigator.vibrate(ms)); };

  // ---------- juice ----------
  const anim = c.anim = (node, frames, opt, done) => { if (manual) return null; const a = node.animate(frames, { fill: 'both', ...opt }); anims.add(a); let once = done; const fin = () => { anims.delete(a); if (once) { const f = once; once = null; f(); } }; a.onfinish = fin; a.oncancel = () => anims.delete(a); if (done) c.after((opt.duration || 0) + (opt.delay || 0) + 500, fin); /* some phones skip onfinish after a sleep */ return a; };
  // One word at a time, always in the same calm place: under the HUD, in the upper third, never on top of the things in c.keep().
  // o: {size, color, hold, rise, sub (a small second line), pri (a word with a lower pri cannot replace it), big (up to 52px), win (up to 72px)}
  let word = null;
  c.keep = () => { const p = c.project('player', me); return p ? [{ x: p.x, y: p.y, w: size.w * 0.3 }] : []; }; // heads that words stay above; a game may replace it. y = the top of the thing
  const hudEnd = () => { const r = top.getBoundingClientRect(); return Math.max(r.bottom - size.y, 0) + 6; };
  c.zoneTop = hudEnd;
  c.zone = (fw, fh) => { // where a box of that size may go: { x, y (its middle), k (how much to shrink it) }
    const from = hudEnd(), list = guard('keep', () => c.keep()) || [], land = size.w > size.h * 1.15, cap = size.h * (land ? 0.6 : 0.37); let best = null;
    for (const x of land ? [size.w / 2, size.w * 0.2, size.w * 0.8] : [size.w / 2]) { let to = cap; for (const r of list) if (Math.abs(r.x - x) < (r.w || 90) / 2 + fw / 2 - 10) to = Math.min(to, r.y - 6); const room = to - from, k = clamp(room / fh, 0.5, 1); if (!best || k > best.k + 0.01) best = { x, y: from + Math.max(fh * k, Math.min(room, fh * k * 1.35)) / 2, k }; if (k >= 1) break; }
    return best;
  };
  const wordOff = () => { if (word) { word.d.remove(); word = null; } };
  c.word = (text, o = {}) => {
    if (manual || !(text || o.sub)) return; const { color = '#fff', hold = 520, rise = 30, sub = '', pri = 0, win = false, big = win || pri > 2 } = o, fs = Math.min(o.size || 52, win ? 72 : big ? 52 : 34), rot = win ? -4 : 0, subSize = Math.min(o.subSize || 99, big ? 24 : 20); // calm by default: small and straight. Only a win may be large and tilted
    if (word && !word.d.isConnected) word = null; if (word && word.pri > pri) return; wordOff(); ribbonOff();
    const d = c.add(`<div class="in">${text ? c.txt(text, color, `font-size:${fs}px`) : ''}${sub ? c.txt(sub, '#fff', `font-size:${(subSize || Math.max(20, fs * 0.44)).toFixed(0)}px`) : ''}</div>`, 'mg-w', c.top), box = d.firstChild;
    const bw = (box.offsetWidth || String(text).length * fs * 0.7) + fs * 0.3, bh = (box.offsetHeight || fs) + fs * 0.24, fit = Math.min(1, (size.w - 16) / bw), z = c.zone(bw * fit, bh * fit), k = fit * z.k, x = clamp(z.x, Math.min((bw * k) / 2 + 6, size.w / 2), Math.max(size.w - (bw * k) / 2 - 6, size.w / 2)), y = z.y;
    word = { d, box, pri, at: c.t, fs }; const T = 230 + hold + 200, at = (dy, s, r) => `translate(${x}px,${y + dy}px) scale(${(s * k).toFixed(3)}) rotate(${r}deg)`, over = win ? clamp((size.w - 6) / (bw * k), 1, 1.18) : 1;
    anim(d, [{ transform: at(10, win ? 0.3 : 0.8, rot * 2), opacity: 0.2, easing: 'cubic-bezier(.2,.9,.3,1)' }, { transform: at(0, over, rot - (win ? 2 : 0)), opacity: 1, offset: 95 / T, easing: 'ease-in-out' }, { transform: at(0, win ? 0.95 : 1, rot + (win ? 1 : 0)), offset: 165 / T, easing: 'ease-in-out' }, { transform: at(0, 1, rot), offset: 230 / T }, { transform: at(0, 1, rot), opacity: 1, offset: (230 + hold) / T, easing: 'ease-in' }, { transform: at(-rise, 0.85, rot), opacity: 0 }], { duration: T }, () => { d.remove(); if (word && word.d === d) word = null; });
  };
  c.wordOff = wordOff;
  // points join the word that is already on screen, as its small second line: nothing else flies about
  c.points = (n) => {
    if (n) c.score = c.noScore ? c.score + n : Math.min(1000, c.score + n); if (manual || !n || Math.abs(n) < 1 || !word || c.t - word.at > 60 || word.box.children.length > 1) return;
    word.box.insertAdjacentHTML('beforeend', c.txt((n > 0 ? '+' : '') + Math.round(n), n > 0 ? '#fff' : COL.red, `font-size:${Math.max(20, word.fs * 0.46).toFixed(0)}px`));
  };
  // shake and flash are kept for three moments: the firecracker, the lift breaking (ui.js) and your own win. Other calls do nothing unless big is set
  c.shake = (m = 1, big = false) => { if (manual || !big) return; const a = 9 * m, k = []; for (let i = 0; i < 7; i++) { const f = 1 - i / 7, s = i % 2 ? 1 : -1; k.push({ transform: `translate(${s * a * f}px,${(i % 3 - 1) * a * 0.8 * f}px) rotate(${s * 0.7 * m * f}deg)` }); } k.push({ transform: 'none' }); anim(shk, k, { duration: 300 + 110 * m, fill: 'none' }); };
  c.flash = (color = '#fff', o = 0.5, ms = 260, big = false) => { if (manual || !big) return; flashEl.style.boxShadow = `inset 0 0 0 5px ${color},inset 0 0 34px ${color}`; anim(flashEl, [{ opacity: Math.min(1, o * 1.8) }, { opacity: 0 }], { duration: ms, fill: 'none' }); }; // only the rim of the screen lights up: colour never covers the game
  c.squash = (node, k = 1.25) => { if (!manual) anim(node, [{ transform: 'scale(1)' }, { transform: `scale(${k},${2 - k})`, offset: 0.25 }, { transform: `scale(${2 - k},${k})`, offset: 0.55 }, { transform: 'scale(1)' }], { duration: 300, fill: 'none' }); };

  // particles on one small canvas: confetti, stars, rings, drops
  let parts = [], drawn = false; const seed = { a: 7 };
  const fxr = () => { seed.a = (seed.a * 16807) % 2147483647; return seed.a / 2147483647; }; // looks only, never rules
  const ripple = (x, y) => { if (!manual) parts.push({ k: 'ring', x, y, r: 12, vr: 420, life: 0.24, t: 0, c: '#ffffff', w: 5 }); };
  c.ring = (x, y, color = '#fff', big = 1) => { if (!manual) parts.push({ k: 'ring', x, y, r: 16 * big, vr: 330 * big, life: 0.3, t: 0, c: color, w: 7 * big }); };
  c.burst = (x, y, { n = 14, colors = [COL.gold, COL.coral, COL.mint, COL.sky, '#fff'], v = 420, kind = 'conf', g = 900, up = 120, size: ps = 9, big = false } = {}) => { if (manual) return; if (!big) { n = Math.min(8, Math.ceil(n * 0.4)); ps *= 0.7; v *= 0.8; } /* small in play; big is for the finish */ if (parts.length > 120) parts.splice(0, 50); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + fxr() * 0.6, s = v * (0.45 + fxr() * 0.75); parts.push({ k: kind, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g, rot: fxr() * 6, vr: (fxr() - 0.5) * 16, life: 0.45 + fxr() * 0.4, t: 0, c: colors[i % colors.length], s: ps * (0.6 + fxr() * 0.8) }); } };
  function drawParts(dt) {
    if (!parts.length && !drawn) return; const g = cv.getContext('2d'), d = cv._d || 1; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, size.w, size.h); drawn = parts.length > 0;
    parts = parts.filter((p) => { p.t += dt; const k = p.t / p.life; if (k >= 1) return false; g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
      if (p.k === 'ring') { p.r += p.vr * dt * (1 - k); g.lineWidth = p.w * (1 - k); g.strokeStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.stroke(); return true; }
      p.vy += p.g * dt; p.vx *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c;
      if (p.k === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.s * 0.45 : p.s, a = i * 0.6283 - 1.57; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineWidth = 3; g.strokeStyle = COL.ink; g.stroke(); g.fill(); } else if (p.k === 'drop') { g.beginPath(); g.arc(0, 0, p.s * 0.6, 0, 7); g.fill(); } else g.fillRect(-p.s / 2, -p.s * 0.32, p.s, p.s * 0.64 * Math.max(0.2, Math.abs(Math.cos(p.rot * 1.7))));
      g.restore(); return true; });
    g.globalAlpha = 1;
  }

  // ---------- top row: turns played ----------
  const top = c.hud = c.add('', 'mg-top', c.top);
  c.pips = (n) => { const b = c.add(Array.from({ length: n }, () => '<i class="mg-pip"></i>').join(''), 'mg-pips', top); return (i, cls) => { [...b.children].forEach((x, j) => { if (j === i) { x.className = 'mg-pip ' + cls; if (cls !== 'now') c.squash(x, 1.5); } }); }; };
  // what to do with your finger; leaves after the first good touch, comes back if you go quiet
  let hintEl = null; c.hint = (s, icon = ICON.finger) => { if (hintEl) { hintEl.remove(); hintEl = null; } if (s && !manual) { hintEl = c.add(`<span class="mg-pill"><span style="width:30px;height:32px;display:inline-flex">${icon}</span>${esc(s)}</span>`, 'mg-hint', c.top); anim(hintEl.firstChild, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)' }], { duration: 320 }); } };
  // cue: one line at the bottom that always says what to do right now. It stays until the game takes it away: a beginner never has to remember anything.
  let cueEl = null, cueKey = ''; c.cue = (s, cls = '', icon = '') => { if (manual || (over && s)) return; const k = s ? s + cls : ''; if (k === cueKey) return; const pop = !cueKey || cls !== cueEl.dataset.k; cueKey = k; if (!s) { cueEl.remove(); cueEl = null; return; } if (hintEl) c.hint(null); if (!cueEl) cueEl = c.add('<span class="mg-pill"></span>', 'mg-cue', c.top); cueEl.dataset.k = cls; cueEl.className = 'mg-cue ' + cls; const p = cueEl.firstChild; p.innerHTML = icon + esc(s); if (pop) c.squash(p, 1.12); };
  // coach: the one-line hint plus a big hand that shows the move, right where the finger should go
  let hand = null, guide = null; const MOVES = { tap: [[0, 0, 1.12], [0, 0, 0.86], [0, 0, 1.12]], mash: [[0, 0, 1.14], [0, 6, 0.82], [0, 0, 1.14]], pull: [[0, -10, 1.1], [0, 92, 0.92], [0, 92, 1.2]], drag: [[-74, 0, 0.95], [74, 0, 0.95], [-74, 0, 0.95]], swipe: [[0, 80, 0.95], [0, -80, 0.95], [0, -80, 1.2]] };
  const coachOff = () => { quiet = c.t; if (hand) { hand.remove(); hand = null; } c.hint(null); };
  const coachOn = () => { if (manual || !guide || hand) return; const p = guide.at(); if (!hintEl && !cueEl && guide.text && c.t > RIB + 900) c.hint(guide.text, guide.icon); if (!p) return; hand = c.add(`<div class="in">${ICON.finger}</div>`, 'mg-hand', c.top); hand.style.transform = `translate(${p.x}px,${p.y}px)`; if (guide.move === 'sync') { hand.firstChild.style.transition = 'transform .07s'; return; } if (guide.move === 'hold') { anim(hand.firstChild, [[0, 0, 1.2, 0], [0, 8, 0.8, 0.14], [-26, 14, 0.8, 0.72], [0, -34, 1.24, 0.84], [0, 0, 1.2, 1]].map(([x, y, s, o]) => ({ transform: `translate(${x}px,${y}px) scale(${s})`, offset: o, easing: 'ease-in-out' })), { duration: 1500, iterations: Infinity }); return; }
    const m = MOVES[guide.move], fade = guide.move === 'pull' || guide.move === 'swipe'; anim(hand.firstChild, m.map(([x, y, s], i) => ({ transform: `translate(${x}px,${y}px) scale(${s})`, opacity: fade && i === 2 ? 0 : 1, offset: [0, fade ? 0.72 : 0.5, 1][i], easing: 'ease-in-out' })), { duration: guide.move === 'mash' ? 250 : guide.move === 'tap' ? 620 : guide.move === 'swipe' ? 760 : 1300, iterations: Infinity }); };
  c.coach = (move, at, icon, text = c.text.how) => { guide = { text, move, at, icon }; coachOn(); };
  c.coach.show = () => coachOn(); c.coach.off = () => { coachOff(); guide = null; }; // nothing left to do with your finger
  c.good = coachOff; // the player got it
  c.handDown = (on) => { if (hand) hand.firstChild.style.transform = on ? 'scale(.8)' : 'translate(10px,14px) scale(1.12)'; }; // 'sync': the hand taps exactly when you should
  // The first two seconds: what to do, as big as it goes, up where it covers nobody. Then it is gone.
  let rib = null; const RIB = 2700; const ribbonOff = () => { if (!rib) return; const d = rib; rib = null; el.classList.remove('ribon'); anim(d.firstChild, [{ transform: 'none' }, { transform: 'translateX(110vw)' }], { duration: 170, easing: 'ease-in' }, () => d.remove()); };
  Object.defineProperty(c, 'ribbon', { get: () => !!rib }); c.ribbonOff = ribbonOff;
  c.go = ({ goal, ms = RIB } = {}) => {
    if (!fresh) return; ms = Math.max(1200, ms - c.t * 0.5); const type = ctx.type || 'dash', g = goal || W.goal[ctx.edition === 'xmas' && W.goal[type + '_xmas'] ? type + '_xmas' : type] || c.text.how; c.play('go'); if (manual) return;
    const land = size.w > size.h * 1.15, lines = land ? [g.replace('|', ' ')] : g.split('|'), d = c.add(`<div class="gx" style="--hue:${ctx.hue || '#ffb52e'}">${ctx.emblem && size.h > 520 ? `<i class="em">${ctx.emblem(type)}</i>` : ''}<div class="rib">${lines.map((l) => `<b>${esc(l)}</b>`).join('')}</div></div>`, 'mg-go', c.top), bs = [...d.querySelectorAll('b')];
    const wide = Math.max(...bs.map((b) => b.offsetWidth || g.length * 14)) / 24, fs = Math.min(land ? 44 : 58, size.h * 0.1, (size.w - 30) / wide); bs.forEach((b) => { b.style.fontSize = fs.toFixed(1) + 'px'; }); /* measured at 24px */
    rib = d; el.classList.add('ribon'); const hh = d.firstChild.offsetHeight || fs * 2.6; d.style.top = Math.round(Math.max(hudEnd() + hh / 2 + 2, Math.min(size.h * 0.27, hudEnd() + hh))) + 'px';
    anim(d.firstChild, [{ transform: 'scale(.3) rotate(-8deg)', opacity: 0, easing: 'cubic-bezier(.2,.9,.3,1)' }, { transform: 'scale(1.06) rotate(-1deg)', opacity: 1, offset: 0.07 }, { transform: 'scale(.98) rotate(-2.4deg)', offset: 0.12 }, { transform: 'scale(1) rotate(-2deg)', offset: 0.16 }, { transform: 'scale(1) rotate(-2deg)', opacity: 1, offset: 0.93, easing: 'ease-in' }, { transform: 'translateX(110vw) rotate(-2deg)', opacity: 1 }], { duration: ms }, () => { d.remove(); if (rib === d) { rib = null; el.classList.remove('ribon'); } });
  };

  // ---------- faces ----------
  const pics = {}; c.face = (pid, cls = '', extra = '') => { const p = V.players.find((x) => x.id === pid) || mine, ch = CHARS[p.char] || {}; const art = ctx.face ? ctx.face(p.char) : ''; let src = art ? '' : pics[p.char]; if (src === undefined) src = pics[p.char] = guard('portrait', () => scene.portrait(p.char, 160)) || ''; return `<div class="mg-face ${cls}${pid === me ? ' me' : ''}" data-p="${esc(pid)}" style="--pc:${ch.accent || '#aaa'}">${art || (src ? `<img alt="" draggable="false" src="${src}">` : esc((p.name || '?')[0]))}<span class="tk">${ICON.tick}</span>${extra}</div>`; };
  c.name = (pid) => { const p = V.players.find((x) => x.id === pid); return p ? p.name : ''; };
  c.accent = (pid) => { const p = V.players.find((x) => x.id === pid); return (p && (CHARS[p.char] || {}).accent) || '#fff'; };

  // ---------- both teams' average so far, 0..1 each (ui.js draws the rails, the 3D set may too) ----------
  c.teams = () => { const t = V.game.teams, L = client.live || {}; return t ? t.map((ids) => clamp(ids.reduce((s, id) => s + (id === me ? c.score / 1000 : +L[id] || 0), 0) / ids.length)) : [0, 0]; };

  // ---------- finish and submit: exactly once ----------
  const open = () => { const v = client.V || V; return v.phase + ':' + v.round + ':' + ((v.game || v.finale || {}).seed) === key; };
  c.submit = (a) => { if (sent) return false; sent = true; if (open()) client.send({ t: 'submit', ...a }); return true; };
  c.getScore = () => clamp(Math.round(c.score), 0, 1000);
  let game = null, lastLive = 0;
  // Who did I beat? Live scores of other people can be half a second old, so a close call is only ever called when their real score is in; bots' bars and submitted scores are exact enough.
  const LOOSE = 60, FIRM = 4;
  c.verdict = () => {
    const v = (client.V && open() && client.V) || V, F = W.fin, G = v.game, sc = (G && G.scores) || {}, L = client.live || {}, my = c.getScore(), rows = v.players.filter((p) => p.id !== me).map((p) => ({ id: p.id, n: p.name, s: sc[p.id] != null ? +sc[p.id] : Math.round((+L[p.id] || 0) * 1000), e: sc[p.id] != null ? 0 : p.bot ? FIRM : LOOSE })), pts = (k) => fillIn(k === 1 ? F.by1 : F.by, { k });
    if (!G || !rows.length) return null;
    if (G.teams) {
      const mine = G.teams[0].includes(me) ? 0 : 1, of = (id) => rows.find((r) => r.id === id), avg = G.teams.map((t) => t.reduce((s, id) => s + (id === me ? my : (of(id) || { s: 0 }).s), 0) / t.length), err = G.teams.reduce((s, t) => s + t.reduce((q, id) => q + (id === me ? 0 : (of(id) || { e: LOOSE }).e), 0) / t.length, 0), d = avg[mine] - avg[1 - mine], k = Math.round(Math.abs(d));
      if (Math.abs(d) <= err || k < 1) return { k: 'even', big: F.close, sub: F.teamEven };
      return d > 0 ? { k: 'win', big: F.teamWin, sub: fillIn(F.teamBy, { k: pts(k) }) } : { k: k < 70 ? 'near' : 'lose', big: k < 70 ? F.close : F.teamLose, sub: k < 70 ? fillIn(F.lostBy, { k: pts(k) }) : F.teamNext };
    }
    rows.sort((a, b) => b.s - a.s); const up = rows.filter((r) => r.s > my), down = rows.filter((r) => r.s <= my), near = rows.find((r) => r.e && Math.abs(r.s - my) <= r.e);
    if (near) return { k: 'even', big: F.close, sub: fillIn(F.even, { n: near.n }) };
    const place = up.length + 1, big = W.dash.places[place - 1], a = up[up.length - 1], b = down[0];
    if (place === 1) { const k = my - b.s; return { k: 'win', big, sub: k < 1 ? fillIn(F.tie, { n: b.n }) : b.e > FIRM ? fillIn(F.beat, { n: b.n }) : fillIn(k < 25 ? F.just : F.beatBy, { n: b.n, k: pts(k) }) }; }
    const k = a.s - my; return { k: place === rows.length + 1 ? 'last' : 'mid', big, sub: a.e <= FIRM && k < 60 ? fillIn(F.behind, { n: a.n, k: pts(k) }) : fillIn(place === rows.length + 1 ? pickOf(F.last, hash(key)) : pickOf(F.away, hash(key) + place), { n: a.n }) };
  };
  function finale() { // TIME! for a heartbeat, then the name of the person you beat, or did not
    const q = guard('verdict', c.verdict); if (!q || stopped) return; const win = q.k === 'win', col = win ? COL.gold : q.k === 'mid' || q.k === 'even' ? COL.mint : COL.coral;
    c.word(q.big, { size: size.h < 521 ? 62 : 82, color: col, hold: 1700, win, pri: 9, sub: q.sub, subSize: 30 }); if (win) c.shake(1.2, true); c.play(win ? 'ding' : q.k === 'mid' ? 'reveal' : 'crowdOoh', { v: 0.8 }); if (win) { c.flash(COL.gold, 0.5, 420, true); c.buzz([30, 40, 60]); c.burst(size.w / 2, size.h * 0.42, { n: 40, v: 720, size: 12, big: true }); }
  }
  function end(still) { // time is up (or the page is going away)
    if (over) return; over = true;
    if (game && game.finish) guard('finish', () => game.finish());
    if (!dur || c.noScore) return; c.sendLive(1, true); const give = () => c.submit({ score: c.getScore() });
    if (still === true || manual || document.hidden) { give(); return; } if (sent) { c.play('whistle', { v: 0.5 }); finale(); return; } // sent: finished early and only watching
    // The end beat: TIME!, the score lands, everybody breathes. The score leaves half a second later, well inside the host's grace, because the last score ends the round at once.
    coachOff(); guide = null; c.play('whistle'); c.word(W.time, { size: size.h < 521 ? 66 : 84, color: COL.coral, hold: 400, pri: 9 }); c.cue(null); c.after(TIMEUP, finale);
    setTimeout(give, Math.max(0, Math.min(620, (V.deadline - client.now()) * 0.34)));
  }
  c.end = end;
  c.sendLive = (f, force) => { if (stopped || c.noLive) return; if (force || c.t - lastLive > 340) { lastLive = c.t; client.sendLive(f && c.noScore ? f : c.getScore() / 1000); } };
  const check = () => { if (dur && !over && !stopped && now() >= dur) { c.t = dur; end(); } };

  // ---------- loop ----------
  let lastP = 0;
  function frame() {
    if (stopped) return; raf = requestAnimationFrame(frame);
    const p = performance.now(), real = lastP ? p - lastP : 16; lastP = p;
    // the host clock can move a little when a phone joins; follow it only if it is clearly off
    if (Math.abs(client.now() - startHost - (p - base)) > 400) sync();
    step(now(), real);
  }
  function step(t, real) {
    // A slow phone never loses points: long frames are played in small slices. Only a real pause (3 s or more) is skipped.
    const to = Math.max(dur ? Math.min(t, dur) : t, t > c.t - 3000 ? c.t : 0), paused = real > 3000, span = paused ? 16 : Math.max(0, Math.min(real, to - c.t)), n = Math.max(1, Math.ceil(span / 34)); c.gap = paused ? real : 0; c.dt = span / n / 1000; mute = true;
    for (let i = 1; i <= n; i++) { if (i === n) mute = false; c.t = to - (span * (n - i)) / n; if (game && game.frame) game.frame(c.t, c.dt); c.gap = 0; } c.dt = Math.min(50, real) / 1000;
    drawParts(c.dt); if (guide && !hand && !over && c.auto == null && t - quiet > 3600 && (!dur || dur - t > 1500)) coachOn();
    if (dur && !over) { if (!c.noScore) c.sendLive(); if (t >= dur) end(); }
  }
  c.run = (t) => { const real = t - simT; simT = t; step(t, real); }; // lab only
  c.start = (g) => { game = g; c.game = g; if (!manual) { c.every(250, check); raf = requestAnimationFrame(frame); } return c; };

  c.api = {
    state(v, ev) { if (stopped) return; V = v; if (v.phase + ':' + v.round + ':' + ((v.game || v.finale || {}).seed) !== key) { over = true; sent = true; return; } if (game.state) game.state(v, ev || []); },
    live(m) { if (!stopped && game.live) game.live(m); },
    stop() {
      if (stopped) return; if (!over && dur && !c.noScore) end(true); if (!sent && game.quit) guard('quit', () => game.quit());
      Object.keys(loops).forEach((n) => { if (loops[n]) guard('audio.loop', () => audio.loop(n, false)); });
      stopped = true; over = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers.clear(); offs.splice(0).forEach((f) => f()); [...anims].forEach((a) => { a.onfinish = null; a.cancel(); }); anims.clear(); parts = []; el.remove(); freeCSS();
    },
  };
  return c;
}
