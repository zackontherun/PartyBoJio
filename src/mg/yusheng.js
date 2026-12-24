// Lo Hei! / Snow Shaker: shake or swipe up on TOSS, freeze on WAIT. Shaking is never needed: swiping scores just the same.
import { rng } from '../engine.js';
import { clamp, lerp, COL } from './core.js';
import { ICON } from './icons.js';
import { W, pickOf } from './words.js';
const FROM = 1900, REACT = 380, MESS = 85; // ms to notice WAIT before it is a mess
let allowed = false; // iPhone asks once per visit

const needsAsk = () => typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function' && !allowed;
export async function askMotion() { // call from a tap (the UI may call it earlier, on the game card)
  try { if (typeof DeviceMotionEvent === 'undefined') return false; if (typeof DeviceMotionEvent.requestPermission === 'function' && !allowed) allowed = (await DeviceMotionEvent.requestPermission()) === 'granted'; else allowed = true; } catch (e) { allowed = false; } return allowed;
}
export { needsAsk as motionNeedsAsk };

export function beats(seed, dur) { // toss, wait, toss, wait ... shorter and shorter, always the same for everyone
  const r = rng(seed), out = []; let t = FROM, i = 0; while (dur - t > 900) { const k = t / dur, a = lerp(1750, 1050, k) * lerp(0.82, 1.2, r()), b = lerp(1050, 720, k) * lerp(0.8, 1.3, r()), end = Math.min(dur, t + a); out.push({ k: 'toss', at: t, end, i }); t = end; if (dur - t > 1500) { out.push({ k: 'wait', at: t, end: t + b, i }); t += b; } else break; i++; }
  const last = out[out.length - 1]; if (last.k === 'toss') last.end = dur; return out;
}

export function yusheng(c) {
  const seed = c.V.game.seed, xmas = c.ctx.edition === 'xmas' || c.V.edition === 'xmas', B = beats(seed, c.dur), tossMs = B.filter((b) => b.k === 'toss').reduce((s, b) => s + b.end - b.at, 0), waits = B.filter((b) => b.k === 'wait').length;
  const PAY = 840 / tossMs, FREEZE = 160 / waits, w = W.yusheng;
  let cur = -1, energy = 0, height = 0, earned = 0, moved = 0, messed = false, messAt = -9e3, said = false, stroke = 0, lastY = null, lastX = 0, strokeAt = 0, tosses = 0, combo = 0, sign = null, signFor = '', autoNext = 0, btn = null, grav = null, lastPeak = -9e3, shakeOn = false, pt = { x: c.w / 2, y: c.h * 0.6 };
  const beatAt = (t) => { for (let i = 0; i < B.length; i++) if (t < B[i].end) return t >= B[i].at ? i : -1; return -1; };
  const need = (b) => ((b.end - b.at - 220) / 1000) * 720; // px of upward swipe that fills this beat

  function lift(px, at, x, y) { // upward movement, in px of swipe or the same worth of shaking
    const i = beatAt(at), b = B[i]; if (!b || c.over) return;
    if (b.k === 'toss') { const k = Math.min(px / need(b), 1 - energy); if (k > 0) { energy += k; const p = PAY * (b.end - b.at) * k; c.score += p; earned += p; } stroke += px; height = clamp(height + px / 900); if (at - strokeAt > 130 && stroke > 70) puff(at, clamp(stroke / 260, 0.25, 1), x, y); }
    else mess(px, at, x, y);
  }
  function mess(px, at, x, y) { const b = B[beatAt(at)]; if (!b || b.k !== 'wait' || at < b.at + Math.min(REACT, (b.end - b.at) * 0.5)) return; moved += px; if (moved > 34 && !messed) { messed = true; messAt = at; combo = 0; const pen = Math.round(Math.min(MESS, earned * 0.8)); /* never more than most of the last toss, so nobody is wiped out */ c.score = Math.max(0, c.score - pen); height *= 0.45; c.fx('mess'); c.play('mess'); c.play('crowdLaugh', { v: 0.5 }); c.shake(1.3); c.flash(COL.red, 0.4); c.buzz([40, 30, 40]); scold(pickOf(xmas ? w.xmess : w.mess, b.i)); } }
  function puff(at, power, x, y) { // one good toss
    strokeAt = at; stroke = 0; tosses++; c.good(); c.fx('toss', { power }); c.play('tossUp', { v: 0.5 + power * 0.5, rate: 0.9 + energy * 0.5 }); c.buzz(10);
    c.burst(x, y, { n: Math.round(6 + power * 10), v: 300 + power * 260, up: 420, colors: xmas ? ['#fff', '#dff3ff', '#bfe4ff'] : ['#ff8a5c', '#fff', '#8fe388', COL.gold, '#ffb3c7'], kind: xmas ? 'drop' : 'conf', size: xmas ? 9 : 11 });
    
  }
  c.onDrag({
    down(e, at) { lastY = e.gy; lastX = e.gx; pt = { x: e.gx, y: e.gy }; }, // a finger resting on the screen is fine during WAIT
    move(e, at) { if (lastY == null) return; const dy = lastY - e.gy, dx = Math.abs(e.gx - lastX); lastY = e.gy; lastX = e.gx; pt = { x: e.gx, y: e.gy }; const b = B[beatAt(at)]; if (!b) return; if (b.k === 'wait') mess(Math.abs(dy) + dx * 0.5, at, e.gx, e.gy); else if (dy > 0) lift(dy, at, e.gx, e.gy); },
    up(e, at) { if (stroke > 40) puff(at, clamp(stroke / 260, 0.25, 1), e.gx, e.gy); lastY = null; },
  });
  // ---- shake ----
  function motion(e) {
    const a = e.acceleration, g = e.accelerationIncludingGravity; let m = 0; if (a && a.x != null) m = Math.hypot(a.x, a.y, a.z); else if (g && g.x != null) { if (!grav) grav = [g.x, g.y, g.z]; const v = [g.x, g.y, g.z]; grav = grav.map((q, i) => q * 0.88 + v[i] * 0.12); m = Math.hypot(v[0] - grav[0], v[1] - grav[1], v[2] - grav[2]); } else return;
    if (!shakeOn) { shakeOn = true; } const at = c.now(), b = B[beatAt(at)], dt = clamp((e.interval > 1 ? e.interval / 1000 : e.interval) || 0.016, 0.004, 0.05); if (!b) return;
    if (b.k === 'wait') { if (m > 7) mess(m * dt * 90, at, c.w / 2, c.h * 0.55); return; }
    if (m > 5) lift(Math.min(m, 26) * dt * 56, at, c.w / 2, c.h * 0.6); if (m > 13 && at - lastPeak > 150) { lastPeak = at; stroke = Math.max(stroke, 90 + m * 5); }
  }
  const listen = () => c.on(window, 'devicemotion', motion);
  if (!c.manual && typeof DeviceMotionEvent !== 'undefined') {
    if (needsAsk()) { btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mg-btn mg-small'; btn.innerHTML = `<span style="display:flex;align-items:center;gap:8px"><span style="width:36px;height:32px">${ICON.phone}</span>${w.shakeBtn}</span>`; c.el.appendChild(btn); c.press(btn, () => {}); c.on(btn, 'click', () => { btn.disabled = true; askMotion().then((ok) => { if (c.stopped) return; btnOff(); c.word(ok ? w.shakeOn : w.shakeOff, { size: 34, hold: 900 }); if (ok) listen(); }); }); } else listen();
  }
  const btnOff = () => { if (btn) { btn.remove(); btn = null; } };
  const scold = (word) => { if (c.manual) return; signFor = ''; showSign('wait', word, '#ff9a86', '#e2402a', 1); }; // the sign itself tells you off: one word at a time
  function showSign(kind, word, a, b, d) { if (c.manual || signFor === kind + cur) return; signFor = kind + cur; if (sign) sign.remove(); sign = c.add(`<div style="--b1:${a};--b2:${b}">${c.txt(word, '', `font-size:${Math.min(62, (c.w - 96) / (word.length * 0.66)).toFixed(0)}px`)}<div class="mg-tbar"><i></i></div></div>`, 'mg-sign ' + kind, c.top); c.anim(sign.firstChild, kind === 'wait' ? [{ transform: 'scale(1.28)' }, { transform: 'scale(.94)', offset: 0.5 }, { transform: 'scale(1)' }] : [{ transform: 'translateY(40px) scale(.5) rotate(-9deg)' }, { transform: 'translateY(-14px) scale(1.2) rotate(5deg)', offset: 0.5 }, { transform: 'none' }], { duration: 230 }); c.anim(sign.querySelector('i'), [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: Math.max(1, d) }); }

  return {
    frame(t, dt) {
      if (!said) { said = true; c.go(); /* TOSS! follows on the sign */ c.coach('swipe', () => ({ x: c.w / 2, y: c.h * 0.66 }), needsAsk() || typeof DeviceMotionEvent === 'undefined' ? ICON.up : ICON.phone); }
      const i = beatAt(t), b = B[i]; if (btn && !btn.disabled && !needsAsk()) { btnOff(); listen(); } // allowed on the game card a moment ago
      if (b && i !== cur) {
        const prev = B[cur]; if (prev && prev.k === 'wait' && !messed && combo > 0) { c.points(FREEZE); c.play('safe', { v: 0.5 }); }
        if (prev && prev.k === 'toss') { if (energy > 0.55) { combo++; c.play('loHei', { v: 0.6 + energy * 0.4, rate: 1 + Math.min(combo, 6) * 0.04 }); c.burst(c.w / 2, c.h * 0.42, { n: 20, kind: 'star', v: 480 }); if (energy > 0.9) { c.shake(1.2); c.play('crowdCheer', { v: 0.7 }); } } else combo = energy > 0.25 ? 1 : 0; }
        cur = i; moved = 0; messed = false; stroke = 0; if (b.k === 'toss') { energy = 0; earned = 0; showSign('toss', xmas ? w.shake : w.toss, '#5ff0bd', '#17a97c', b.end - t); c.play('count', { rate: 1.3 }); } else { showSign('wait', w.wait, '#ff9a86', '#e2402a', b.end - t); c.play('reveal', { v: 0.7 }); }
      }
      const s = c.auto; if (s != null && b) { // tester: strokes at human pace, sometimes slow to stop
        const react = lerp(430, 180, s); if (b.k === 'toss' && t > b.at + react && t > autoNext) { autoNext = t + lerp(330, 205, s); lift(lerp(120, 175, s), t, c.w / 2, c.h * 0.62); if (stroke > 40) puff(t, 0.3 + s * 0.7, c.w / 2, c.h * 0.62); }
        if (b.k === 'wait' && !messed && t > b.at + REACT + 60 && rng(seed + i * 31 + Math.round(s * 100))() < 0.42 * (1 - s) ** 1.3) mess(60, t, c.w / 2, c.h * 0.6);
      }
      if (!b || b.k === 'wait') height = Math.max(0, height - dt * 0.35); else height = Math.max(0, height - dt * 0.12);
      c.data = { beat: b ? b.k : 'ready', t: b ? clamp((t - b.at) / (b.end - b.at)) : clamp(t / FROM), energy: b && b.k === 'wait' ? 0 : clamp(energy), height: clamp(height), team: c.teams() };
      c.update(c.data);
    },
    finish() { if (sign) sign.remove(); btnOff(); if (energy > 0.4) { c.play('loHei', { v: 1 }); c.play('crowdCheer', { v: 0.8 }); } },
  };
}
