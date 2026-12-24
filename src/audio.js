// Every sound and every tune, synthesised. No files, no libraries.
// 1. small DSP kit in plain JS (renders to Float32Array, cached once)  2. sound effects  3. instruments
// 4. scores  5. createAudio(): Web Audio graph, voices, ducking, scheduler, iPhone unlock.
const SR = 44100, TAU = Math.PI * 2, { sin, cos, exp, pow, tan, tanh, max, min, abs, round, floor, ceil, sqrt } = Math;
const seeded = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; };
const hz = (m) => 440 * pow(2, (m - 69) / 12);
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => PC[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + 12 * (+n.slice(-1) + 1);
const nf = (n) => hz(midi(n));

// ---------------------------------------------------------------- 1. DSP kit
let R = seeded(1), NOISE = null;
const noise = () => { if (!NOISE) { const r = seeded(99); NOISE = new Float32Array(65536); for (let i = 0; i < 65536; i++) NOISE[i] = r() * 2 - 1; } return NOISE; };
const buf = (sec) => new Float32Array(ceil(sec * SR));
const fn = (x) => typeof x === 'function' ? x : () => x;
const mix = (a, b, x) => a + (b - a) * x, sat = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
// envelopes: t in seconds
const pe = (a, d) => (t) => t < a ? t / a : exp(-(t - a) / d);
const hold = (a, h, r) => (t) => t < a ? t / a : t < h ? 1 : exp(-(t - h) / r);
const bell = (T, p = 0.5) => (t) => { const x = sat(t / T), y = x < p ? x / p * 0.5 : 0.5 + (x - p) / (1 - p) * 0.5; return sin(Math.PI * y) ** 2; };
const slide = (f0, f1, T, c = 1) => (t) => f0 * pow(f1 / f0, pow(sat(t / T), c));
const drop = (f0, f1, d) => (t) => f1 + (f0 - f1) * exp(-t / d);
const B = 24; // control block
const soft = (a, T) => { const A = fn(a); return (t) => A(t) * min(1, max(0, T - t) / 0.007); }; // no segment ever ends with a click
const tail = (d, s = 0.07) => { const n = min(d.length, round(s * SR)), o = d.length - n; for (let i = 0; i < n; i++) d[o + i] *= 0.5 + 0.5 * cos(Math.PI * i / n); return d; };
function tone(d, at, dur, f, a, h = [1], o = {}) { // additive harmonics with gliding pitch
  const F = fn(f), n0 = round(at * SR), n = min(round(dur * SR), d.length - n0), A = soft(a, n / SR); let p = 0, a0 = A(0);
  for (let i = 0; i < n; i += B) {
    const t = i / SR, m = min(B, n - i), fr = F(t) * (o.vib ? 1 + o.vib[1] * sat((t - (o.vib[2] || 0)) / 0.15) * sin(TAU * o.vib[0] * t) : 1), w = TAU * fr / SR, a1 = A((i + m) / SR), da = (a1 - a0) / m;
    for (let k = 0; k < h.length; k++) { const q = h[k]; if (!q || fr * (k + 1) > 15000) continue; const wk = w * (k + 1); const c = 2 * cos(wk), ph = p * (k + 1); let g = a0 * q, y1 = sin(ph - wk), y0 = sin(ph), y; const dg = da * q; for (let x = n0 + i, e = x + m; x < e; x++) { d[x] += g * y0; g += dg; y = c * y0 - y1; y1 = y0; y0 = y; } }
    p = (p + w * m) % TAU; a0 = a1;
  } return d;
}
function svf(d, src, n0, n, type, fc, q) { // state-variable filter with moving cutoff, adds into d
  const F = fn(fc); let s1 = 0, s2 = 0; const k = 1 / q;
  for (let i = 0; i < n; i += B) {
    const g = tan(Math.PI * min(0.45, F(i / SR) / SR)), a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, e = min(n, i + B);
    for (let j = i; j < e; j++) { const v3 = src[j] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; d[n0 + j] += type === 'b' ? v1 * k : type === 'l' ? v2 : src[j] - k * v1 - v2; }
  } return d;
}
function nz(d, at, dur, type, fc, q, a) { // filtered noise
  const N = noise(), n0 = round(at * SR), n = min(round(dur * SR), d.length - n0), A = soft(a, n / SR); if (n < 1) return d; const s = new Float32Array(n); let r = floor(R() * 65536), a0 = A(0);
  for (let i = 0; i < n; i += B) { const m = min(B, n - i), a1 = A((i + m) / SR), da = (a1 - a0) / m; for (let j = 0; j < m; j++) { s[i + j] = N[r++ & 65535] * a0; a0 += da; } a0 = a1; }
  return svf(d, s, n0, n, type, fc, q);
}
function modes(d, at, list, v = 1) { // struck things: [freq, amp, decay seconds]
  const n0 = round(at * SR);
  for (const [f, a, dc] of list) { if (f > 15000) continue; const w = TAU * f / SR, r = exp(-1 / (dc * SR)), c = 2 * r * cos(w), rr = r * r, n = min(d.length, n0 + round(dc * 7 * SR)); let y1 = 0, y2 = -a * v * sin(w) / r; for (let i = n0; i < n; i++) { d[i] += y1; const y = c * y1 - rr * y2; y2 = y1; y1 = y; } }
  return d;
}
function pluck(d, at, f, dur, { dec = 0.8, damp = 0.4, bright = 0.5, v = 1, bend = 0, pos = 0.2 } = {}) { // plucked string
  const N = noise(), n0 = round(at * SR), n = min(round(dur * SR), d.length - n0), p = SR / f, M = 8191, line = new Float32Array(8192), g = pow(0.001, 1 / (dec * 2.2 * f)); let r = floor(R() * 65536), lp = 0, prev = 0, w = 0;
  const e = ceil(p), ex = new Float32Array(e); let mean = 0; for (let i = 0; i < e; i++) { lp += bright * (N[r++ & 65535] - lp); ex[i] = lp; mean += lp / e; }
  const c = round(p * pos); let pk = 1e-6; for (let i = 0; i < e; i++) { const x = ex[i] - ex[(i + c) % e]; line[i] = x; pk = max(pk, abs(x)); } w = e;
  for (let i = 0; i < n; i++) {
    const per = (bend ? p / (1 + bend * exp(-i / SR / 0.035)) : p) - damp, x = w - per, i0 = floor(x), fr = x - i0, s = line[i0 & M] * (1 - fr) + line[(i0 + 1) & M] * fr, y = g * ((1 - damp) * s + damp * prev); prev = s; line[w++ & M] = y; d[n0 + i] += y / pk * v * min(1, i / 30);
  } return d;
}
const VOW = { a: [820, 1240, 2500], e: [560, 1750, 2350], i: [330, 2050, 2700], o: [480, 860, 2300], u: [340, 720, 2200], m: [260, 900, 2000], w: [300, 640, 2200], h: [700, 1300, 2400] };
function saw(d, dur, f, a, v = 1) { const F = fn(f), n = min(round(dur * SR), d.length), A = soft(a, n / SR); let p = R(), a0 = A(0); for (let i = 0; i < n; i += B) { const m = min(B, n - i), w = F(i / SR) / SR, iw = 1 / w, a1 = A((i + m) / SR), da = (a1 - a0) / m; for (let j = i; j < i + m; j++) { p += w; if (p >= 1) p -= 1; let y = 1 - 2 * p; if (p < w) { const q = p * iw; y += q + q - q * q - 1; } else if (p > 1 - w) { const q = (p - 1) * iw; y += q * q + q + q + 1; } d[j] += y * a0 * v; a0 += da; } a0 = a1; } return d; }
function vox(d, at, dur, f, vow, a, { sh = 1, br = 0.12, v = 1, rough = 0, vib = 0.012 } = {}) { // toy voice: glottal pulse through moving formants. vow 'oei' spreads over dur
  const F = fn(f), N = noise(), n0 = round(at * SR), n = min(round(dur * SR), d.length - n0), A = soft(a, n / SR), s = new Float32Array(max(0, n)); let p = R(), r = floor(R() * 65536), l1 = 0, l2 = 0; const vr = 5 + R() * 1.5, vp = R() * TAU;
  for (let i = 0; i < n; i++) {
    if (i % B === 0) { const t = i / SR; s.a = A(t); s.w = F(t) * (1 + vib * sin(TAU * vr * t + vp) + rough * N[(r + (i >> 6)) & 65535]) / SR; }
    p += s.w; if (p >= 1) p -= 1; const w = s.w; let y = 2 * p - 1; if (p < w) { const q = p / w; y -= q + q - q * q - 1; } else if (p > 1 - w) { const q = (p - 1) / w; y -= q * q + q + q + 1; }
    l1 += 0.4 * (-y - l1); l2 += 0.75 * (l1 - l2); s[i] = (l2 + N[r++ & 65535] * br) * s.a;
  }
  const L = vow.length - 1, G = [1, 1, 0.42], Q = [4.5, 6, 7];
  for (let k = 0; k < 3; k++) { const t = new Float32Array(max(0, n)); svf(t, s, 0, n, 'b', (x) => { const u = sat(x / dur) * L, j = min(L, floor(u)), y = VOW[vow[j]][k], z = VOW[vow[min(L, j + 1)]][k]; return mix(y, z, sat((u - j) * 1.8 - 0.4)) * sh; }, Q[k]); for (let i = 0; i < n; i++) d[n0 + i] += t[i] * G[k] * v; }
  return d;
}
function lay(d, src, at, g = 1, rate = 1) { const n0 = max(0, round(at * SR)), n = min(d.length - n0, floor((src.length - 2) / rate)); if (rate === 1) for (let i = 0; i < n; i++) d[n0 + i] += src[i] * g; else for (let i = 0; i < n; i++) { const x = i * rate, j = x | 0, f = x - j; d[n0 + i] += (src[j] * (1 - f) + src[j + 1] * f) * g; } return d; }
const thump = (d, at, f0, f1, dec, v = 1) => tone(d, at, dec * 6, drop(f0, f1, 0.022), (t) => v * pe(0.002, dec)(t), [1, 0.28, 0.1]);
const whoosh = (d, at, T, f0, f1, v = 1, p = 0.5) => nz(d, at, T, 'b', slide(f0, f1, T), 1.4, (t) => v * bell(T, p)(t));
const slap = (d, at, v = 1, f = 900) => { nz(d, at, 0.12, 'b', drop(f * 2.6, f * 1.35, 0.012), 0.7, (t) => 1.9 * v * pe(0.0008, 0.015)(t)); return d; };
const boing = (d, at, f, T, v = 1, rate = 11) => tone(d, at, T, (t) => f * (1 + 0.32 * exp(-t / (T * 0.4)) * sin(TAU * rate * t * (1 + t))) * (1 + 0.5 * t / T), (t) => v * pe(0.004, T * 0.3)(t), [1, 0.4, 0.18, 0.06]);
const lowpass = (d, f) => { const k = 1 - exp(-TAU * f / SR); let y = 0; for (let i = 0; i < d.length; i++) { y += k * (d[i] - y); d[i] = y; } return d; };
const drive = (d, k) => { for (let i = 0; i < d.length; i++) d[i] = tanh(d[i] * k); return d; };
// ear-weighted loudness: highest 50 ms RMS after the bass a phone speaker cannot play is taken out
function loud(chs, win = 0.05) { const W = floor(win * SR), H = W >> 2, n = chs[0].length, q = new Float64Array(ceil(n / H) + 4), k = 1 - exp(-TAU * 260 / SR); for (const d of chs) { let y = 0; for (let i = 0; i < n; i++) { y += k * (d[i] - y); const x = d[i] - y; q[(i / H) | 0] += x * x; } } let best = 0; for (let i = 0; i < q.length - 3; i++) best = max(best, q[i] + q[i + 1] + q[i + 2] + q[i + 3]); return 10 * Math.log10(best / W / chs.length + 1e-12); }
function finish(out, lv, { win, fade = 0.012, loopFade = 0 } = {}) { // dc out, level to target, soft peaks, clean ends
  let chs = Array.isArray(out) ? out : [out];
  for (const d of chs) { let y = 0; const k = 1 - exp(-TAU * 28 / SR); for (let i = 0; i < d.length; i++) { y += k * (d[i] - y); d[i] -= y; } }
  if (loopFade) { const n = round(loopFade * SR); chs = chs.map((d) => { const L = d.length - n, o = d.slice(0, L); for (let i = 0; i < n; i++) { const x = i / n; o[i] = d[i] * sqrt(x) + d[L + i] * sqrt(1 - x); } return o; }); }
  const g = pow(10, (lv - loud(chs, win)) / 20), F = round(fade * SR);
  if (!loopFade) { let e = 1; for (const d of chs) { let i = d.length - 1; while (i > e && abs(d[i] * g) < 0.0007) i--; e = max(e, i); } if (e + F + 64 < chs[0].length) chs = chs.map((d) => d.slice(0, e + F + 64)); } // no silent tails in memory
  for (const d of chs) { for (let i = 0; i < d.length; i++) { const x = d[i] * g, a = abs(x); d[i] = a > 0.6 ? (x > 0 ? 1 : -1) * (0.6 + 0.3 * tanh((a - 0.6) / 0.3)) : x; } if (!loopFade) for (let i = 0; i < F && i < d.length; i++) d[d.length - 1 - i] *= i / F; }
  return chs;
}

// ---------------------------------------------------------------- 3. instruments (used by the effects too)
let NOTES = {}, makers = 0; // notes shared inside one render, emptied after it
const memo = (mk) => { const id = makers++; return (f, dur, o) => { const k = id + ':' + f.toFixed(2) + ':' + dur + ':' + (o ? o.open + ',' + o.a : ''); return NOTES[k] || (NOTES[k] = mk(f, dur, o)); }; };
const zither = memo((f, dur = 1.5) => { const d = buf(dur); pluck(d, 0, f, dur, { dec: 1.7, damp: 0.22, bright: 0.42, bend: 0.014, pos: 0.13 }); modes(d, 0, [[f * 2, 0.12, 0.3], [f, 0.18, 0.5]]); nz(d, 0, 0.02, 'b', 1900, 1, (t) => 0.25 * pe(0.0005, 0.004)(t)); return tail(d); });
const uke = memo((f, dur = 0.75) => { const d = buf(dur); pluck(d, 0, f, dur, { dec: 0.8, damp: 0.36, bright: 0.62, pos: 0.24 }); modes(d, 0, [[210, 0.12, 0.05], [430, 0.1, 0.035]]); return tail(d); });
const glock = memo((f, dur = 1.3) => { const d = buf(dur); modes(d, 0, [[f, 1, 0.34], [f * 2.0, 0.2, 0.2], [f * 2.756, 0.24, 0.1], [f * 5.4, 0.06, 0.03]]); nz(d, 0, 0.01, 'b', 2200, 1, pe(0.0005, 0.002)); return tail(d); });
const marimba = memo((f, dur = 0.7) => { const d = buf(dur); modes(d, 0, [[f, 1, 0.17], [f * 3.93, 0.36, 0.05], [f * 9.2, 0.07, 0.014]]); nz(d, 0, 0.03, 'l', 900, 0.7, (t) => 0.5 * pe(0.001, 0.007)(t)); return tail(d); });
const vibes = memo((f, dur = 1.6) => { const d = buf(dur); modes(d, 0, [[f, 1, 0.55], [f * 4, 0.2, 0.14], [f * 2, 0.16, 0.3]]); for (let i = 0; i < d.length; i++) d[i] *= 1 + 0.16 * sin(TAU * 5.2 * i / SR); return tail(d); });
const flute = memo((f, dur = 1.7) => { const d = buf(dur), a = hold(0.035, dur - 0.1, 0.03); tone(d, 0, dur, (t) => f * (1 - 0.035 * exp(-t / 0.022)), a, [1, 0.42, 0.2, 0.07, 0.03], { vib: [5.3, 0.0065, 0.2] }); nz(d, 0, dur, 'b', f * 1.5, 1.2, (t) => a(t) * (0.05 + 0.25 * exp(-t / 0.03))); return tail(d); });
const whistle = memo((f, dur = 1.7) => { const d = buf(dur), a = hold(0.045, dur - 0.1, 0.03); tone(d, 0, dur, (t) => f * (1 - 0.06 * exp(-t / 0.028)), a, [1, 0.26, 0.13, 0.06, 0.02], { vib: [5.7, 0.008, 0.16] }); tone(d, 0, dur, f / 2, (t) => 0.16 * a(t), [1, 0.5, 0.3]); nz(d, 0, dur, 'b', f, 5, (t) => a(t) * (0.12 + 0.3 * exp(-t / 0.03))); return tail(d); });
const horn = memo((f, dur = 1.5, { open = 2300, det = 0.0035, a = 0.022 } = {}) => { const s = buf(dur), d = buf(dur), e = hold(a, max(a, dur - 0.12), 0.04); for (const x of [-det, det]) saw(s, dur, (t) => f * (1 + x) * (1 - 0.02 * exp(-t / 0.02)) * (1 + 0.004 * sat((t - 0.3) / 0.15) * sin(TAU * 5 * t)), e, 0.55); svf(d, s, 0, s.length, 'l', (t) => 500 + open * (0.45 + 0.55 * exp(-t / 0.13)) * min(1, t / 0.03 + 0.15), 0.8); return tail(d, 0.03); });
const bass = memo((f, dur = 0.7) => { const d = buf(dur); modes(d, 0, [[f, 1, 0.24], [f * 2, 0.62, 0.17], [f * 3, 0.34, 0.11], [f * 4, 0.18, 0.08], [f * 5, 0.09, 0.05], [f * 6, 0.05, 0.04]]); nz(d, 0, 0.03, 'b', 700, 1, (t) => 0.35 * pe(0.001, 0.006)(t)); for (let i = 0; i < 60; i++) d[i] *= i / 60; return tail(d); });
const pizz = memo((f, dur = 0.5) => { const d = buf(dur); pluck(d, 0, f, dur, { dec: 0.32, damp: 0.5, bright: 0.35, pos: 0.3 }); modes(d, 0, [[f, 0.5, 0.09], [280, 0.12, 0.04]]); return tail(d); });
// drums
const cym = (d, at, dec, v = 1, base = 1, lo = 5200) => { const f = [523, 787, 1187, 1610, 2093, 5410, 6170, 7230, 8420]; modes(d, at, f.map((x, i) => [x * base * (1 + (R() - 0.5) * 0.02), (i < 5 ? 0.05 : 0.09), dec * (i < 5 ? 0.6 : 0.9)]), v); nz(d, at, dec * 5, 'h', lo, 0.7, (t) => v * 0.55 * pe(0.0015, dec)(t)); nz(d, at, dec * 3, 'b', 1500, 0.9, (t) => v * 0.32 * pe(0.001, dec * 0.4)(t)); return d; };
const skin = (d, at, f, dec, v = 1) => { modes(d, at, [[f * 1.59, 0.42, dec * 0.6], [f * 2.14, 0.3, dec * 0.4], [f * 2.65, 0.2, dec * 0.3], [f * 3.5, 0.12, dec * 0.2]], v); tone(d, at, dec * 6, drop(f * 1.7, f, 0.03), (t) => v * pe(0.002, dec)(t), [1, 0.2]); nz(d, at, 0.06, 'b', 1100, 0.8, (t) => v * 0.55 * pe(0.0008, 0.009)(t)); return d; };
const gongy = (d, at, f, dec, v = 1, bend = 0.05) => { const p = [1, 1.52, 1.98, 2.46, 3.01, 3.62, 4.4]; p.forEach((x, i) => tone(d, at, dec * 4.5, (t) => f * x * (1 + bend * (1 - exp(-t / 0.16))) * (1 + i * 0.002), (t) => v * [1, 0.6, 0.5, 0.36, 0.25, 0.16, 0.08][i] * pe(0.004 + i * 0.006, dec * (1 - i * 0.09))(t))); nz(d, at, 0.12, 'b', 900, 0.8, (t) => v * 0.5 * pe(0.001, 0.02)(t)); return d; };
const jingle = (d, at, dec, v = 1, n = 14) => { for (let i = 0; i < n; i++) { const o = at + R() * 0.022, f = 4900 + R() * 4200; modes(d, o, [[f, 0.12, dec * (0.5 + R() * 0.7)], [f * 1.41, 0.07, dec * 0.4], [f * 0.43, 0.035, dec * 0.4]], v); } nz(d, at, 0.05, 'h', 6000, 0.7, (t) => v * 0.14 * pe(0.002, 0.014)(t)); return d; };
const PENTA = [2, 4, 6, 9, 11], penta = (k) => 74 + 12 * floor(k / 5) + PENTA[((k % 5) + 5) % 5] - 2; // step 0 = D5
const run = (make, a, b, step, dur, tail = 1.2) => { const n = abs(b - a) + 1, d = buf(n * step + tail), s = b > a ? 1 : -1; for (let i = 0; i < n; i++) lay(d, make(hz(penta(a + s * i)), dur), i * step, 0.55 + 0.45 * i / n); return d; };

// ---------------------------------------------------------------- crowd: a few toy voices, copied many times
const BANK = {};
const say = (k) => { if (BANK[k]) return BANK[k]; const [w, who] = k.split('.'), f0 = { m: 150, f: 255, k: 340 }[who], sh = { m: 1, f: 1.14, k: 1.28 }[who], keep = R; R = seeded(hash(k)); let d; const o = { sh };
  if (w === 'ha') vox(d = buf(0.17), 0, 0.17, slide(f0 * 1.22, f0 * 0.92, 0.17), 'haa', (t) => bell(0.17, 0.3)(t), { ...o, br: 0.32 });
  if (w === 'ooh') vox(d = buf(1.15), 0, 1.15, (t) => f0 * (1 + 0.42 * bell(1.15, 0.38)(t)), 'wouu', hold(0.12, 0.6, 0.18), { ...o, br: 0.1 });
  if (w === 'yay') vox(d = buf(1.3), 0, 1.3, (t) => f0 * (1.25 + 0.45 * bell(1.3, 0.35)(t)), 'ieaee', hold(0.05, 0.75, 0.2), { ...o, br: 0.16, rough: 0.03 });
  if (w === 'woo') vox(d = buf(1.2), 0, 1.2, (t) => f0 * (1.3 + 0.9 * bell(1.2, 0.45)(t)), 'wuuu', hold(0.07, 0.7, 0.16), { ...o, br: 0.1 });
  if (w === 'hey') vox(d = buf(0.42), 0, 0.42, slide(f0 * 1.55, f0 * 1.2, 0.4), 'heei', hold(0.018, 0.16, 0.07), { ...o, br: 0.2, rough: 0.03 });
  if (w === 'lo') vox(d = buf(0.34), 0, 0.34, slide(f0 * 1.1, f0 * 1.3, 0.3), 'uoo', hold(0.02, 0.2, 0.05), { ...o, br: 0.12 });
  if (w === 'hei') vox(d = buf(1.05), 0, 1.05, slide(f0 * 1.5, f0 * 1.95, 0.9, 0.6), 'heeii', hold(0.03, 0.72, 0.1), { ...o, br: 0.18, rough: 0.025 });
  if (w === 'bla') { d = buf(1.1); 'ae oa ie ao'.split(' ').forEach((v, i) => vox(d, i * 0.25 + R() * 0.05, 0.22, slide(f0 * (0.95 + R() * 0.35), f0 * (0.85 + R() * 0.2), 0.2), v, (t) => bell(0.22, 0.35)(t), { ...o, br: 0.1 })); }
  finish(d, -20); R = keep; return BANK[k] = d; };
const WHO = ['m', 'f', 'k', 'f', 'm'];
const crowd = (chs, words, n, at, spread, v = 1, wob = 0.14) => { for (let i = 0; i < n; i++) { const s = say(words[i % words.length] + '.' + WHO[i % 5]), t = at + R() * spread, r = 1 + (R() - 0.5) * 2 * wob, g = v * (0.55 + R() * 0.45), p = chs.length > 1 ? 0.15 + 0.7 * R() : 1; lay(chs[0], s, t, g * p, r); if (chs[1]) lay(chs[1], s, t + 0.004, g * (1 - p) * 1.0, r); } return chs; };
const laughs = (chs, n, T, v = 1) => { for (let i = 0; i < n; i++) { const w = WHO[i % 5], s = say('ha.' + w), base = 0.85 + R() * 0.4, sp = 0.135 + R() * 0.05, p = chs.length > 1 ? 0.15 + 0.7 * R() : 1; let t = R() * 0.3; const reps = 4 + floor(R() * 4); for (let k = 0; k < reps && t < T - 0.2; k++) { const r = base * (1.16 - 0.055 * k), g = v * (1 - k * 0.09) * (k === 0 ? 1 : 0.88); lay(chs[0], s, t, g * p, r); if (chs[1]) lay(chs[1], s, t, g * (1 - p), r); t += sp * (1 + k * 0.03); } } return chs; };
const claps = (chs, n, T, v = 1) => { for (let i = 0; i < n; i++) { const c = i % chs.length, t = R() * T; nz(chs[c], t, 0.05, 'b', 1000 + R() * 900, 1.6, (x) => v * (0.4 + R() * 0.6) * pe(0.001, 0.009)(x)); } return chs; };
const two = (s) => [buf(s), buf(s)];
const both = (chs, f) => { f(chs[0], 0); f(chs[1], 1); return chs; };
const chord = (make, notes, dur, o) => { const d = buf(dur); notes.forEach((n, i) => lay(d, make(nf(n), dur, o), i * 0.004, 1)); return d; };
const footstep = (d, at, v = 1, f = 1) => { thump(d, at, 230 * f, 120 * f, 0.02, v * 0.55); nz(d, at, 0.05, 'b', 850 * f, 0.9, (t) => v * 1.3 * pe(0.001, 0.012)(t)); nz(d, at + 0.04, 0.05, 'b', 1500 * f, 1.1, (t) => v * 1.4 * pe(0.0008, 0.009)(t)); return d; };
const chimney = (d, at, f0, f1, T, v = 1) => tone(d, at, T, slide(f0, f1, T, 0.8), (t) => v * hold(0.012, T - 0.05, 0.02)(t), [1, 0.16, 0.05], { vib: [7, 0.012] }); // slide whistle
const ceramic = (d, at, f, v = 1) => modes(d, at, [[f, 1, 0.16], [f * 1.51, 0.5, 0.09], [f * 2.17, 0.28, 0.05], [f * 3.1, 0.1, 0.025]], v);
const drip = (d, at, f, v = 1) => tone(d, at, 0.07, (t) => f * (1 + 7 * t), (t) => v * pe(0.003, 0.014)(t), [1, 0.12]);
const motor = (d, at, T, f, a, v = 1) => { tone(d, at, T, f, (t) => v * a(t), [1, 0.5, 0.36, 0.2, 0.14, 0.08]); return d; };

// ---------------------------------------------------------------- 2. sound effects
// The Asian koel, male song: Zachary's own call from Huat Ah! (src/art.js there), rebuilt from sound charts of wild birds in Singapore.
// Level at about 1.09 kHz, a swell up to 1.35 kHz, then it falls away. Call 1 to 7 of a series: each a little higher and louder.
const KoelCall = (() => {
  const PITCH = [[0, 1.012], [.02, 1.0], [.06, .993], [.12, 1.003], [.17, 1.014], [.209, 1.034], [.246, 1.066], [.283, 1.115], [.32, 1.175], [.347, 1.212], [.375, 1.238], [.398, 1.24], [.421, 1.226], [.439, 1.188], [.458, 1.13], [.476, 1.072], [.504, 1.03], [.527, .975], [.55, .925], [.577, .882], [.614, .845], [.66, .815]];
  const LOUD = [[0,0], [.012, .24], [.05, .3], [.12, .31], [.165, .26], [.19, .1], [.211, .3], [.246, .42], [.292, .62], [.329, .92], [.356, .86], [.384, 1], [.412, .97], [.435, .8], [.467, .56], [.504, .36], [.55, .22], [.596, .1], [.642, .03], [.678,0]];
  const OVER = [[1, 1, 1], [2, .045, .07], [3, .022, .035], [4, .012, .055], [5, .1, .17], [6, .012, .03], [7, .055, .06], [8, .012, .02], [9, .025, .02], [10, .01, .016], [11, .016, .012]]; // overtone, strength at the start, strength at the top
  const at = (a, t) => { let i = 1; while (i < a.length - 1 && a[i][0] < t) i++; const p = a[i - 1], q = a[i], u = Math.max(0, Math.min(1, (t - p[0]) / (q[0] - p[0]))); return p[1] + (q[1] - p[1]) * u; };
  const BASE = 1085, LEN = .72;
  // one call as plain samples: n = 1 to 7, its place in the series
  function data(rate, n = 1) {
    const N = Math.ceil(LEN * rate), w = new Float32Array(N), f0 = BASE * Math.pow(1.029, n - 1), keen = .75 + n * .07; let ph = 0, r = 7 + n, j1 = 0, j2 = 0, b1 = 0, b2 = 0, top = 1e-6;
    const rnd = () => { r = (r * 16807) % 2147483647; return r / 1073741823.5 - 1; };
    for (let i = 0; i < N; i++) {
      const t = i / rate; j1 += (rnd() - j1) * (90 / rate); j2 += (rnd() - j2) * (260 / rate); // the small unsteadiness of a living throat
      const f = f0 * at(PITCH, t) * (1 + j1 * .11), loud = at(LOUD, t) * (1 + j2 * .9), up = Math.max(0, Math.min(1, (t - .18) / .18)); ph += f / rate; if (ph > 1e6) ph -= 1e6;
      let s = 0; for (let k = 0; k < OVER.length; k++) { const o = OVER[k]; if (f * o[0] > rate * .46) break; s += Math.sin(6.283185307 * ph * o[0] + o[0] * o[0] * .7) * (o[1] + (o[2] - o[1]) * up) * (k ? keen : 1); }
      const x = rnd(), g = 2 * Math.sin(3.14159265 * Math.min(.24, f / rate)); b2 += g * b1; b1 += g * (x - b2 - b1 * .22); // breath, tuned to the note
      w[i] = (s + b1 * .035) * loud; top = Math.max(top, Math.abs(w[i]));
    }
    // it calls between blocks of flats: a soft early answer from the walls
    const wet = new Float32Array(w); [[.031, .16], [.057, .11], [.093, .075], [.141, .045]].forEach(([d, v]) => { const o = Math.round(d * rate); for (let i = o; i < N; i++) wet[i] += w[i - o] * v; });
    const fade = Math.round(.03 * rate); for (let i = 0; i < N; i++) wet[i] = wet[i] / top * .8 * Math.min(1, (N - i) / fade);
    return wet;
  }
  return { data };
})();
// name: [loudness target dB, render(variant), options]. opt mus: rate snaps to the pentatonic scale of the music.
// room: 0 dry, 1 a little, 2 big. duck: [music level, seconds]. n: variants. pr: priority. jit: pitch variation.
const SFX = {
  koel: [-19, (v) => KoelCall.data(SR, v + 1), { n: 7, room: 1, pr: 3, duck: [0.7, 0.6] }], // o.k picks the call, 0 to 6
  tap: [-22, () => { const d = buf(0.12); tone(d, 0, 0.1, slide(390, 640, 0.03), pe(0.003, 0.022), [1, 0.3, 0.08]); nz(d, 0, 0.02, 'l', 1800, 0.7, (t) => 0.5 * pe(0.0006, 0.003)(t)); return d; }, { jit: 0.03 }],
  tick: [-25, () => { const d = buf(0.14); modes(d, 0, [[nf('D6'), 1, 0.022], [nf('D6') * 2.6, 0.2, 0.008], [590, 0.4, 0.016]]); return d; }, { jit: 0 }],
  type: [-24, () => { const d = buf(0.1); modes(d, 0, [[880, 1, 0.014], [1390, 0.35, 0.008]]); nz(d, 0, 0.02, 'b', 1400, 0.8, (t) => 0.7 * pe(0.0006, 0.004)(t)); nz(d, 0.045, 0.02, 'b', 900, 0.8, (t) => 0.25 * pe(0.0006, 0.004)(t)); return d; }, { jit: 0.07, n: 2 }],
  pop: [-21, () => { const d = buf(0.16); tone(d, 0, 0.12, slide(260, 980, 0.05, 0.7), pe(0.004, 0.026), [1, 0.22, 0.05]); nz(d, 0, 0.015, 'b', 1300, 0.9, (t) => 0.6 * pe(0.0005, 0.003)(t)); return d; }, { jit: 0.06 }],
  ready: [-18, () => { const d = buf(0.8); ['A5', 'D6'].forEach((n, i) => { lay(d, marimba(nf(n), 0.6), i * 0.085, 0.9); lay(d, glock(nf(n), 0.7), i * 0.085, 0.4); }); thump(d, 0, 240, 150, 0.03, 0.35); return d; }, { jit: 0, room: 1 }],
  count: [-17, () => { const d = buf(0.6); lay(d, marimba(nf('D5'), 0.55), 0, 1); lay(d, vibes(nf('D5'), 0.55), 0, 0.3); thump(d, 0, 260, 110, 0.05, 0.8); slap(d, 0, 0.25); return d; }, { mus: 1, room: 1 }],
  go: [-13, () => { const c = two(1.3); const h = chord(horn, ['D4', 'A4', 'D5', 'F#5'], 0.62, { open: 2600 }); both(c, (d, i) => { lay(d, h, 0.02, 0.32); thump(d, 0.02, 210, 78, 0.12, 0.8); cym(d, 0.02, 0.22, 0.35, 1 + i * 0.03); lay(d, glock(nf(i ? 'D6' : 'A5'), 0.9), 0.02, 0.35); whoosh(d, 0, 0.09, 500, 2200, 0.2, 0.8); }); return crowd(c, ['hey'], 7, 0.015, 0.03, 0.9, 0.08); }, { jit: 0, room: 1, duck: [0.5, 0.35], pr: 3 }],
  whistle: [-17, () => { const d = buf(1.0); const f = (t) => 1570 * (1 + 0.05 * sin(TAU * 31 * t)); [[0, 0.16], [0.23, 0.55]].forEach(([at, T]) => { const a = (t) => hold(0.012, T, 0.03)(t) * (0.72 + 0.28 * sin(TAU * 31 * t)); tone(d, at, T + 0.18, f, a, [1, 0.1, 0.03]); tone(d, at, T + 0.18, (t) => f(t) * 0.752, (t) => 0.55 * a(t), [1, 0.08]); nz(d, at, T + 0.15, 'b', 1500, 2, (t) => 0.3 * a(t)); }); return d; }, { jit: 0.01, room: 1, duck: [0.45, 0.7], pr: 3 }],
  win: [-14, () => { const c = two(2.1); const seq = [['D5', 0, 0.13], ['F#5', 0.13, 0.13], ['A5', 0.26, 0.13], ['F#5', 0.39, 0.13], ['D6', 0.54, 0.75]]; both(c, (d, i) => { seq.forEach(([n, t, L]) => { lay(d, horn(nf(n), L + 0.12, { open: 2600 }), t, 0.55); lay(d, glock(nf(n) * 2, 0.8), t, i ? 0.24 : 0.14); }); lay(d, chord(horn, ['D4', 'A4', 'F#5'], 0.9), 0.54, 0.3); thump(d, 0.54, 180, 75, 0.12, 0.6); thump(d, 0, 180, 90, 0.07, 0.4); cym(d, 0.54, 0.3, 0.3, 1 + 0.03 * i); lay(d, run(glock, 5, 12, 0.045, 0.7, 0.6), 0.62 + i * 0.012, 0.16); }); return c; }, { jit: 0, room: 1, duck: [0.3, 1.5], pr: 4 }],
  lose: [-16, () => { const d = buf(2.0); [['F#4', 0, 0.3], ['F4', 0.34, 0.3], ['E4', 0.68, 0.95]].forEach(([n, at, T], k) => { const f = nf(n), s = buf(T + 0.1), h = [1, 0.8, 0.6, 0.45, 0.33, 0.25, 0.18, 0.13, 0.1, 0.07]; tone(s, 0, T + 0.08, (t) => f * (1 - 0.04 * exp(-t / 0.03)) * (k === 2 ? 1 - 0.1 * pow(sat(t / T), 2) : 1), hold(0.02, T - 0.06, 0.04), h, { vib: [5.5, k === 2 ? 0.016 : 0.004, 0.12] }); svf(d, s, round(at * SR), s.length, 'l', (t) => 480 + 1150 * (k === 2 ? 0.5 + 0.5 * sin(TAU * 3.4 * t - 1.2) : bell(T, 0.45)(t)), 2.2); }); thump(d, 0.68, 150, 70, 0.08, 0.35); boing(d, 1.45, 190, 0.4, 0.3); return d; }, { jit: 0, room: 1, duck: [0.35, 1.5], pr: 4 }],
  teamWin: [-13, () => { const c = two(2.6); const mel = [['A4', 0, 0.12], ['D5', 0.12, 0.12], ['F#5', 0.24, 0.24], ['E5', 0.48, 0.12], ['F#5', 0.6, 0.12], ['A5', 0.74, 0.95]]; both(c, (d, i) => { mel.forEach(([n, t, L]) => { lay(d, horn(nf(n), L + 0.12, { open: 2800 }), t, 0.5); lay(d, horn(nf(n) * (n === 'E5' ? 0.7492 : 0.7937), L + 0.12), t, 0.26); }); lay(d, chord(horn, ['D4', 'A4', 'D5', 'F#5'], 1.05), 0.74, 0.26); [0, 0.24, 0.48, 0.74].forEach((t) => skin(d, t, 105, 0.12, t > 0.7 ? 0.9 : 0.5)); cym(d, 0.74, 0.4, 0.32, 1 + 0.03 * i); lay(d, run(glock, 3, 12, 0.05, 0.8, 0.7), 0.85 + 0.01 * i, 0.16); }); crowd(c, ['yay', 'woo'], 8, 0.7, 0.2, 0.5); return c; }, { jit: 0, room: 1, duck: [0.25, 2], pr: 4 }],
  roundUp: [-17, () => { const c = two(1.9); both(c, (d, i) => { lay(d, run(marimba, -2, 6, 0.085, 0.5, 0.6), 0, 0.8); lay(d, run(glock, 3, 11, 0.085, 0.6, 0.6), 0.004 * i, 0.22); lay(d, glock(nf('D6'), 1.0), 0.86, 0.5); lay(d, glock(nf('A6'), 1.0), 0.86, 0.2); whoosh(d, 0, 0.85, 300, 1700, 0.18, 0.8); }); return c; }, { jit: 0, room: 1, duck: [0.6, 0.9], pr: 2 }],
  kick: [-17, (k) => { const d = buf(0.3); thump(d, 0, 330, 165, 0.035, 1); slap(d, 0, 0.8, 750); modes(d, 0, [[520 + 40 * k, 0.4, 0.03], [1240, 0.12, 0.018]]); [0.03, 0.06, 0.095, 0.14].forEach((t, i) => nz(d, t, 0.03, 'b', 1700, 1.2, (x) => 0.13 * (1 - i * 0.2) * pe(0.004, 0.008)(x))); return d; }, { jit: 0.03, n: 2 }],
  kickPerfect: [-15, () => { const d = buf(1.0); thump(d, 0, 360, 170, 0.04, 0.9); slap(d, 0, 0.7, 800); lay(d, glock(nf('D6'), 0.9), 0.004, 0.55); lay(d, glock(nf('A6'), 0.9), 0.05, 0.3); lay(d, marimba(nf('D5'), 0.6), 0, 0.5); whoosh(d, 0, 0.2, 700, 2400, 0.16, 0.3); return d; }, { mus: 1, room: 1 }],
  drop: [-18, () => { const d = buf(0.95); chimney(d, 0, 900, 260, 0.34, 0.45); thump(d, 0.36, 190, 85, 0.06, 1); slap(d, 0.36, 0.6, 620); [0.38, 0.44, 0.52, 0.6].forEach((t, i) => modes(d, t, [[1480 + R() * 260, 0.22 * (1 - i * 0.2), 0.05], [2050 + R() * 200, 0.1, 0.03]])); return d; }, { jit: 0.04 }],
  slam: [-13, (k) => { const d = buf(0.8); thump(d, 0, 230, 82, 0.09, 1.3); slap(d, 0, 1.2, 640); modes(d, 0, [[310, 0.5, 0.05], [470, 0.35, 0.035], [815, 0.2, 0.02]]); ceramic(d, 0.028, 1040 + 60 * k, 0.17); ceramic(d, 0.075, 1310, 0.13); ceramic(d, 0.13, 1150, 0.07); ceramic(d, 0.19, 1330, 0.035); return drive(d, 1.1); }, { jit: 0.02, room: 1, n: 2, pr: 2 }],
  fake: [-20, () => { const d = buf(0.55); whoosh(d, 0, 0.2, 500, 1900, 0.7, 0.6); vox(d, 0.17, 0.3, slide(230, 390, 0.26), 'mm', (t) => bell(0.3, 0.4)(t), { sh: 1.15, br: 0.03 }); return d; }, { jit: 0.05 }],
  glare: [-15, () => { const c = two(1.5); both(c, (d, i) => { skin(d, 0, 92, 0.16, 1); lay(d, chord(horn, ['B3', 'F4', 'C5'], 0.85, { open: 1300 }), 0.01, 0.3); gongy(d, 0.01, 196, 0.35, 0.35, -0.03); tone(d, 0.05, 1.2, (t) => (i ? 990 : 978) * (1 - 0.02 * t), (t) => 0.1 * hold(0.15, 0.5, 0.2)(t) * (0.6 + 0.4 * sin(TAU * 13 * t)), [1, 0.3]); }); return c; }, { jit: 0, room: 1, duck: [0.25, 1], pr: 3 }],
  flick: [-19, () => { const d = buf(0.4); pluck(d, 0, 196, 0.38, { dec: 0.24, damp: 0.45, bright: 0.42, bend: 0.35, v: 1 }); slap(d, 0, 0.7, 1100); thump(d, 0.004, 300, 190, 0.025, 0.5); return d; }, { jit: 0.03 }],
  clack: [-18, (k) => { const d = buf(0.2); modes(d, 0, [[760 + 90 * k, 1, 0.022], [1320 + 120 * k, 0.6, 0.014], [2140, 0.25, 0.008]]); thump(d, 0, 260, 170, 0.018, 0.6); nz(d, 0, 0.02, 'b', 1500, 0.8, (t) => 0.5 * pe(0.0005, 0.003)(t)); return d; }, { jit: 0.06, n: 2 }],
  fall: [-17, () => { const d = buf(1.0); chimney(d, 0, 1150, 210, 0.52, 0.6); thump(d, 0.56, 210, 90, 0.05, 1); modes(d, 0.56, [[430, 0.6, 0.05], [940, 0.3, 0.03]]); slap(d, 0.56, 0.5, 700); boing(d, 0.6, 230, 0.3, 0.22); return d; }, { jit: 0.03, room: 1 }],
  near: [-19, () => { const d = buf(0.65); tone(d, 0, 0.6, (t) => 430 * (1 + 0.3 * t) * (1 + 0.09 * sin(TAU * 9 * t)), (t) => 0.8 * bell(0.6, 0.3)(t), [1, 0.35, 0.14, 0.05]); lay(d, say('ooh.k'), 0.02, 0.8, 1.7); return d; }, { jit: 0.03, room: 1 }],
  pourStart: [-20, () => { const d = buf(0.6); [0, 0.07, 0.13, 0.2, 0.26].forEach((t, i) => drip(d, t, 300 + i * 90, 0.9 - i * 0.1)); nz(d, 0.05, 0.5, 'b', slide(500, 1300, 0.4), 1, (t) => 0.35 * bell(0.5, 0.5)(t)); return d; }, { jit: 0.05 }],
  spill: [-18, () => { const d = buf(0.8); nz(d, 0, 0.4, 'l', slide(3000, 500, 0.3), 0.8, (t) => 0.9 * pe(0.006, 0.07)(t)); thump(d, 0, 170, 90, 0.05, 0.5); for (let i = 0; i < 9; i++) drip(d, 0.06 + i * 0.055 + R() * 0.03, 480 + R() * 800, 0.4 * (1 - i * 0.07)); return d; }, { jit: 0.05 }],
  full: [-17, () => { const d = buf(1.0); ceramic(d, 0, nf('D6'), 0.55); lay(d, glock(nf('A5'), 0.9), 0.06, 0.5); lay(d, glock(nf('D6'), 0.9), 0.13, 0.5); drip(d, 0, 520, 0.6); thump(d, 0, 300, 190, 0.03, 0.4); return d; }, { mus: 1, room: 1 }],
  tossUp: [-19, () => { const c = two(0.75); both(c, (d, i) => { whoosh(d, 0, 0.42, 380, 2100, 0.8, 0.6); for (let k = 0; k < 6; k++) modes(d, 0.02 + k * 0.045 + R() * 0.02, [[980 + R() * 500, 0.24, 0.018], [1900 + R() * 400, 0.09, 0.01]]); for (let k = 0; k < 6; k++) nz(d, 0.18 + R() * 0.35, 0.05, 'b', 1200 + R() * 900, 1.3, (x) => 0.2 * pe(0.006, 0.012)(x)); }); return c; }, { jit: 0.05, n: 2 }],
  mess: [-16, () => { const d = buf(0.8); nz(d, 0, 0.3, 'l', slide(1900, 260, 0.22), 1.6, (t) => 1.1 * pe(0.004, 0.06)(t)); thump(d, 0, 200, 80, 0.06, 0.8); [0.11, 0.2, 0.27, 0.38, 0.46].forEach((t, i) => { tone(d, t, 0.09, slide(330 - i * 25, 150, 0.07), (x) => 0.55 * (1 - i * 0.13) * pe(0.004, 0.022)(x), [1, 0.5, 0.2]); nz(d, t, 0.05, 'l', 900, 1, (x) => 0.4 * (1 - i * 0.15) * pe(0.002, 0.012)(x)); }); return d; }, { jit: 0.05 }],
  loHei: [-14, () => { const c = two(1.9); crowd(c, ['lo'], 9, 0, 0.03, 0.9, 0.1); crowd(c, ['hei'], 11, 0.3, 0.04, 1, 0.1); both(c, (d, i) => { skin(d, 0, 118, 0.12, 0.6); skin(d, 0.3, 96, 0.2, 1); cym(d, 0.3, 0.32, 0.45, 1 + i * 0.03); lay(d, run(zither, 2, 9, 0.035, 0.9, 0.5), 0.34, 0.2); }); return c; }, { jit: 0.03, room: 1, duck: [0.4, 1], pr: 3 }],
  crowdOoh: [-18, () => crowd(two(1.55), ['ooh'], 10, 0, 0.16, 1, 0.16), { jit: 0.04, room: 1, n: 2 }],
  crowdLaugh: [-17, () => laughs(two(1.75), 8, 1.7), { jit: 0.05, room: 1, n: 2 }],
  crowdCheer: [-16, () => { const c = two(2.2); crowd(c, ['yay', 'woo', 'yay', 'hey'], 13, 0, 0.35, 1, 0.16); return claps(c, 46, 1.8, 0.3); }, { jit: 0.04, room: 1, n: 2, duck: [0.75, 0.8] }],
  grab: [-17, () => { const d = buf(0.4); whoosh(d, 0, 0.12, 600, 2000, 0.5, 0.7); tone(d, 0.05, 0.22, slide(240, 760, 0.13, 1.3), (t) => 0.9 * hold(0.008, 0.1, 0.03)(t), [1, 0.5, 0.28, 0.12]); thump(d, 0.05, 260, 150, 0.03, 0.7); slap(d, 0.05, 0.5, 900); return d; }, { jit: 0.05 }],
  paiseh: [-17, () => { const d = buf(1.35); vox(d, 0, 0.36, slide(300, 420, 0.3), 'ai', hold(0.02, 0.28, 0.03), { sh: 1.2, br: 0.08 }); vox(d, 0.36, 0.8, slide(400, 205, 0.7, 1.2), 'ioouu', hold(0.02, 0.5, 0.1), { sh: 1.2, br: 0.1, vib: 0.03 }); lay(d, marimba(nf('E4'), 0.5), 0.62, 0.3); lay(d, marimba(nf('D4'), 0.5), 0.8, 0.3); return d; }, { jit: 0.04, room: 1, duck: [0.6, 0.8] }],
  eat: [-18, () => { const d = buf(0.95); [0, 0.24, 0.48].forEach((t, i) => { for (let k = 0; k < 7; k++) nz(d, t + k * 0.011 + R() * 0.008, 0.03, 'b', 900 + R() * 900, 1.4, (x) => 0.7 * R() * pe(0.001, 0.006)(x)); vox(d, t + 0.03, 0.17, slide(210, 180, 0.15), 'mam', (x) => 0.8 * bell(0.17, 0.4)(x), { sh: 1.2, br: 0.03 }); }); vox(d, 0.72, 0.2, slide(240, 330, 0.18), 'mm', (x) => 0.6 * bell(0.2)(x), { sh: 1.15, br: 0.02 }); return d; }, { jit: 0.05 }],
  politeSigh: [-21, () => { const d = buf(1.05); vox(d, 0, 0.95, slide(270, 165, 0.8, 0.8), 'haou', hold(0.09, 0.42, 0.17), { sh: 1.12, br: 0.55 }); return d; }, { jit: 0.05, room: 1 }],
  packet: [-22, (k) => { const d = buf(0.45); for (let i = 0; i < 26; i++) { const t = pow(R(), 0.8) * 0.34, f = 1000 + R() * 1000; nz(d, t, 0.03, 'b', f, 2.6, (x) => (0.3 + R() * 0.7) * pe(0.0006, 0.004 + R() * 0.004)(x)); } nz(d, 0, 0.4, 'b', 1250 + 150 * k, 1.2, (t) => 0.22 * bell(0.4, 0.4)(t)); return d; }, { jit: 0.08, n: 2 }],
  boom: [-10, () => { const c = two(1.9); both(c, (d, i) => { thump(d, 0, 260, 58, 0.2, 1.6); nz(d, 0, 0.7, 'l', slide(5200, 260, 0.35), 0.8, (t) => 2.6 * pe(0.0015, 0.075)(t)); slap(d, 0, 1.2, 700); for (let k = 0; k < 22; k++) nz(d, 0.12 + pow(R(), 1.4) * 1.4, 0.05, 'b', 1300 + R() * 1200, 2, (x) => 0.5 * R() * pe(0.004, 0.014)(x)); tone(d, 0.16, 0.55, (t) => 392 * (1 + 0.24 * sat(t / 0.12) - 0.3 * sat((t - 0.25) / 0.25)) * (1 + (i ? 0.004 : -0.004)), (t) => 0.16 * hold(0.02, 0.3, 0.05)(t), [1, 0.7, 0.55, 0.4, 0.25, 0.12]); }); both(c, (d) => drive(d, 0.9)); return c; }, { jit: 0.02, room: 2, duck: [0.12, 1], pr: 5 }],
  safe: [-17, () => { const d = buf(1.4); [['A5', 0], ['B5', 0.08], ['D6', 0.16]].forEach(([n, t]) => { lay(d, glock(nf(n), 0.9), t, 0.6); lay(d, marimba(nf(n) / 2, 0.5), t, 0.5); }); vox(d, 0.34, 0.7, slide(250, 160, 0.6), 'wuu', hold(0.03, 0.3, 0.12), { sh: 1.1, br: 0.6, v: 0.5 }); return d; }, { jit: 0, room: 1 }],
  ding: [-18, () => { const d = buf(1.7); const f = nf('D6'); modes(d, 0, [[f, 1, 0.42], [f * 1.003, 0.4, 0.5], [f * 2.01, 0.28, 0.2], [f * 2.74, 0.14, 0.1], [f / 2, 0.35, 0.3]]); nz(d, 0, 0.012, 'b', 1800, 1, pe(0.0006, 0.003)); return d; }, { mus: 1, room: 1 }],
  doorsOpen: [-19, () => { const d = buf(1.1); thump(d, 0, 170, 90, 0.04, 0.7); modes(d, 0, [[620, 0.25, 0.03], [990, 0.12, 0.02]]); motor(d, 0.04, 0.85, slide(120, 185, 0.7), (t) => bell(0.85, 0.35)(t), 0.36); nz(d, 0.04, 0.85, 'b', slide(420, 900, 0.8), 1, (t) => 0.5 * bell(0.85, 0.4)(t) * (0.75 + 0.25 * sin(TAU * 23 * t))); thump(d, 0.84, 210, 120, 0.035, 0.6); slap(d, 0.84, 0.25, 700); return d; }, { jit: 0.02, room: 1 }],
  doorsClose: [-17, () => { const d = buf(1.1); motor(d, 0, 0.62, slide(190, 125, 0.6), (t) => bell(0.62, 0.45)(t), 0.36); nz(d, 0, 0.62, 'b', slide(950, 380, 0.6), 1, (t) => 0.5 * bell(0.62, 0.6)(t) * (0.75 + 0.25 * sin(TAU * 25 * t))); thump(d, 0.58, 210, 72, 0.09, 1.2); slap(d, 0.58, 0.5, 560); modes(d, 0.58, [[340, 0.4, 0.06], [530, 0.25, 0.045]]); thump(d, 0.69, 160, 90, 0.04, 0.35); return d; }, { jit: 0.02, room: 1 }],
  liftUp: [-18, () => { const c = two(2.1); both(c, (d, i) => { thump(d, 0, 200, 100, 0.03, 0.6); motor(d, 0.03, 1.7, (t) => 98 * (1 + (i ? 0.003 : -0.003)) * (1 + 0.65 * (1 - cos(Math.PI * sat(t / 1.1))) / 2), (t) => 0.42 * hold(0.15, 1.15, 0.17)(t)); nz(d, 0.03, 1.7, 'b', slide(300, 900, 1.3), 1.2, (t) => 0.4 * bell(1.6, 0.6)(t)); [0, 1, 2].forEach((k) => lay(d, vibes(hz(penta(k * 2)), 0.9), 0.32 + k * 0.33, 0.35)); }); return c; }, { jit: 0, room: 1 }],
  liftBreak: [-13, () => { const c = two(2.3); both(c, (d, i) => { thump(d, 0, 240, 66, 0.13, 1.3); modes(d, 0, [[233, 0.5, 0.2], [371, 0.45, 0.16], [557, 0.35, 0.12], [868, 0.2, 0.08], [1290, 0.1, 0.05]]); slap(d, 0, 0.8, 600); motor(d, 0.12, 1.0, (t) => 230 * pow(0.36, sat(t / 0.95)) * (1 + 0.05 * sin(TAU * 17 * t)), (t) => 0.5 * hold(0.02, 0.8, 0.1)(t)); nz(d, 0.12, 0.9, 'b', slide(1100, 300, 0.9), 3, (t) => 0.5 * bell(0.9, 0.3)(t) * (0.6 + 0.4 * sin(TAU * 17 * t))); boing(d, 0.95, 175 + i * 3, 0.85, 0.7, 8); thump(d, 1.0, 190, 70, 0.09, 0.9); slap(d, 1.0, 0.4, 500); lay(d, glock(nf('F5') * 0.985, 0.7), 1.45, 0.25); modes(d, 1.3 + i * 0.05, [[1380, 0.16, 0.03], [890, 0.2, 0.04]]); modes(d, 1.52, [[1180, 0.1, 0.03]]); }); return c; }, { jit: 0, room: 2, duck: [0.2, 1.8], pr: 5 }],
  buttonMash: [-19, () => { const d = buf(1.1); for (let i = 0; i < 11; i++) { const t = i * 0.074 + R() * 0.018; modes(d, t, [[700 + R() * 260, 0.6, 0.012], [1500, 0.2, 0.007]]); thump(d, t, 260, 170, 0.014, 0.5); if (i % 2 === 0) lay(d, marimba(hz(penta(floor(R() * 9))), 0.3), t + 0.01, 0.5); } return d; }, { jit: 0.02 }],
  stairs: [-19, () => { const d = buf(1.35); for (let i = 0; i < 6; i++) { footstep(d, i * 0.17, 0.75 + 0.25 * (i % 2), 0.9 + i * 0.05); lay(d, marimba(hz(penta(-5 + i)), 0.35), i * 0.17, 0.28); } return d; }, { jit: 0.02, room: 1 }],
  climb: [-18, () => { const d = buf(0.7); footstep(d, 0, 0.9); lay(d, marimba(nf('A4'), 0.5), 0, 0.6); lay(d, marimba(nf('D5'), 0.5), 0.09, 0.8); whoosh(d, 0, 0.22, 350, 1300, 0.25, 0.7); return d; }, { mus: 1, room: 1 }],
  step: [-20, (k) => footstep(buf(0.16), 0, 1, 1 + k * 0.08), { jit: 0.05, n: 2 }],
  slip: [-16, () => { const d = buf(0.95); tone(d, 0, 0.3, (t) => 620 + 900 * bell(0.3, 0.45)(t), (t) => 0.7 * bell(0.3, 0.3)(t), [1, 0.35, 0.15]); chimney(d, 0.16, 620, 1180, 0.2, 0.32); thump(d, 0.42, 200, 78, 0.08, 1.2); slap(d, 0.42, 0.8, 560); modes(d, 0.42, [[390, 0.4, 0.05]]); boing(d, 0.46, 210, 0.42, 0.35); return d; }, { jit: 0.04, room: 1, pr: 2 }],
  roof: [-11, () => { const c = two(2.9); both(c, (d, i) => { skin(d, 0, 84, 0.28, 1.2); lay(d, chord(horn, ['D4', 'A4', 'D5', 'F#5', 'A5'], 1.3, { open: 2900 }), 0.01, 0.34); [['D5', 0], ['D5', 0.16], ['F#5', 0.24], ['A5', 0.4]].forEach(([n, t], k) => lay(d, horn(nf(n), k === 3 ? 1.1 : 0.16), t + 0.01, 0.4)); lay(d, run(glock, 0, 13, 0.05, 0.9, 0.9), 0.42 + 0.012 * i, 0.26); cym(d, 0, 0.55, 0.5, 1 + 0.03 * i); gongy(d, 0.4, 147, 0.6, 0.35, 0.02); skin(d, 0.4, 96, 0.2, 0.9); }); return crowd(c, ['yay', 'woo'], 9, 0.35, 0.25, 0.55); }, { jit: 0, room: 2, duck: [0.15, 2.2], pr: 5 }],
  fireworks: [-14, () => { const c = two(3.0); const boomAt = (t, p, v) => both(c, (d, i) => { const g = v * (i ? p : 1 - p) * 1.4; thump(d, t, 170, 56, 0.16, 1.3 * g); nz(d, t, 0.6, 'l', slide(2600, 260, 0.4), 0.8, (x) => 1.1 * g * pe(0.003, 0.09)(x)); for (let k = 0; k < 26; k++) { const q = 0.12 + pow(R(), 1.2) * 0.75; nz(d, t + q, 0.03, 'b', 1400 + R() * 1300, 2.4, (x) => 0.34 * g * R() * (1 - q * 0.8) * pe(0.0008, 0.006)(x)); } }); both(c, (d) => tone(d, 0, 0.42, slide(500, 1500, 0.42, 0.8), (t) => 0.13 * bell(0.42, 0.7)(t), [1, 0.1], { vib: [9, 0.02] })); boomAt(0.42, 0.35, 1); boomAt(1.05, 0.7, 0.8); boomAt(1.62, 0.45, 1); lay(c[0], run(glock, 8, 13, 0.06, 0.6, 0.6), 0.55, 0.13); lay(c[1], run(glock, 13, 7, 0.06, 0.6, 0.6), 1.7, 0.13); return c; }, { jit: 0.04, room: 2, duck: [0.55, 1.6], pr: 3 }],
  drumroll: [-19, () => { const c = two(1.75); let t = 0, k = 0; while (t < 1.5) { const v = 0.35 + 0.65 * pow(t / 1.5, 1.4); both(c, (d, i) => { const g = v * (0.75 + 0.25 * R()) * (i === k % 2 ? 1 : 0.65); modes(d, t, [[182, 0.6, 0.05], [297, 0.4, 0.035], [430, 0.22, 0.02]], g); nz(d, t, 0.06, 'b', 1500, 0.7, (x) => 0.5 * g * pe(0.001, 0.014)(x)); }); t += 0.052 - 0.008 * t; k++; } both(c, (d) => { skin(d, 1.52, 110, 0.1, 0.9); }); return c; }, { jit: 0, room: 1, duck: [0.5, 1.5], pr: 2 }],
  reveal: [-15, () => { const c = two(1.9); both(c, (d, i) => { lay(d, run(i ? glock : zither, 0, 8, 0.03, 0.8, 0.5), 0, 0.3); nz(d, 0, 0.3, 'h', 5500, 0.7, (t) => 0.12 * bell(0.32, 0.9)(t)); const h = chord(horn, ['D4', 'F#4', 'A4', 'D5'], 0.75, { open: 2500 }); lay(d, h, 0.27, 0.34); lay(d, glock(nf(i ? 'F#6' : 'D6'), 1.2), 0.27, 0.35); lay(d, vibes(nf('A5'), 1.2), 0.27, 0.25); cym(d, 0.27, 0.28, 0.3, 1 + 0.03 * i); thump(d, 0.27, 190, 85, 0.09, 0.8); }); return c; }, { jit: 0, room: 1, duck: [0.45, 0.8], pr: 3 }],
  error: [-20, () => { const d = buf(0.5); [0, 0.13].forEach((t, i) => { tone(d, t, 0.2, i ? 208 : 233, pe(0.006, i ? 0.06 : 0.035), [1, 0.6, 0.35, 0.16, 0.06]); lay(d, marimba(i ? 208 : 233, 0.3), t, 0.5); }); return d; }, { jit: 0 }],
  // train games
  trainArrive: [-15, () => { const T = 3.0, c = two(T); both(c, (d, i) => { const pan = (t) => i ? 0.35 + 0.65 * sat(t / 1.6) : 1 - 0.3 * sat(t / 1.6), a = (t) => pow(sat(t / 1.1), 1.6) * (t < 1.5 ? 1 : exp(-(t - 1.5) / 0.42)) * pan(t); nz(d, 0, 2.7, 'l', slide(320, 700, 1.2), 0.8, (t) => 1.3 * a(t) * (0.8 + 0.2 * sin(TAU * (9 - 2 * t) * t))); tone(d, 0, 2.6, (t) => 520 * pow(0.3, sat((t - 0.3) / 2.2)), (t) => 0.3 * a(t), [1, 0.45, 0.25, 0.1]); [0.7, 0.86, 1.12, 1.3, 1.66, 1.9].forEach((t, k) => { thump(d, t, 170, 88, 0.03, 0.7 * pan(t)); modes(d, t, [[640, 0.14, 0.03], [1050, 0.07, 0.02]], pan(t)); }); nz(d, 2.1, 0.85, 'b', slide(2300, 1300, 0.6), 0.7, (t) => 0.55 * pe(0.03, 0.17)(t)); thump(d, 2.1, 150, 80, 0.05, 0.5); }); return c; }, { jit: 0.02, room: 1, duck: [0.55, 2.2], pr: 3 }],
  trainLeave: [-16, () => { const T = 3.0, c = two(T); both(c, (d, i) => { const pan = (t) => i ? 1 : 1 - 0.65 * sat((t - 0.8) / 1.8), a = (t) => sat(t / 0.25) * (t < 1.7 ? 1 : exp(-(t - 1.7) / 0.4)) * pan(t), st = [0, 2, 4, 7, 9, 12, 14, 16]; nz(d, 0, 0.3, 'b', 1700, 0.7, (t) => 0.35 * pe(0.01, 0.07)(t)); tone(d, 0.08, 2.8, (t) => 146.8 * pow(2, (t < 1.12 ? st[min(7, floor(t / 0.14))] : 16 + 5 * sat((t - 1.12) / 1.5)) / 12), (t) => 0.42 * a(t), [1, 0.55, 0.35, 0.2, 0.1]); nz(d, 0.1, 2.8, 'l', slide(260, 900, 2), 0.8, (t) => 1.1 * a(t) * sat(t / 1.2)); let t = 1.0; for (let k = 0; k < 9 && t < 2.5; k++) { thump(d, t, 160, 88, 0.026, 0.55 * a(t)); thump(d, t + 0.07, 170, 90, 0.022, 0.4 * a(t)); t += 0.36 - k * 0.028; } }); return c; }, { jit: 0.01, room: 1, duck: [0.6, 2], pr: 3 }],
  doorBeep: [-18, () => { const d = buf(1.5); for (let i = 0; i < 6; i++) { const f = nf(i % 2 ? 'A5' : 'D6'), at = i * 0.17; tone(d, at, 0.2, f, (t) => hold(0.006, 0.075, 0.03)(t), [1, 0.22, 0.06]); tone(d, at, 0.2, f / 2, (t) => 0.4 * hold(0.006, 0.075, 0.03)(t), [1, 0.3]); lay(d, glock(f, 0.4), at, 0.25); } return d; }, { jit: 0, room: 1, pr: 3 }],
  crowdOut: [-17, () => { const c = two(2.0); both(c, (d, i) => { for (let k = 0; k < 15; k++) footstep(d, k * 0.09 + R() * 0.06, (0.35 + R() * 0.35) * min(1, (17 - k) / 8), 0.8 + R() * 0.4); nz(d, 0, 1.6, 'b', 520, 0.7, (t) => 0.3 * bell(1.6, 0.35)(t)); }); return crowd(c, ['bla'], 9, 0, 0.6, 0.75, 0.2); }, { jit: 0.04, room: 1 }],
  shove: [-15, (k) => { const d = buf(0.5); thump(d, 0.03, 200, 78, 0.06, 1); nz(d, 0, 0.18, 'l', 1300, 0.8, (t) => 0.8 * bell(0.18, 0.25)(t)); slap(d, 0.03, 0.4, 520); vox(d, 0.02, 0.26, slide(k ? 300 : 210, k ? 220 : 150, 0.24), 'ha', (t) => bell(0.26, 0.25)(t), { sh: k ? 1.22 : 1.05, br: 0.2 }); return d; }, { jit: 0.06, n: 2 }],
  squash: [-17, () => { const d = buf(0.55); tone(d, 0.01, 0.26, (t) => slide(900, 420, 0.22)(t) * (1 + 0.05 * sin(TAU * 38 * t)), (t) => 0.7 * hold(0.012, 0.13, 0.04)(t), [1, 0.55, 0.22, 0.08]); nz(d, 0, 0.25, 'b', slide(1300, 500, 0.2), 1.2, (t) => 0.5 * bell(0.25, 0.3)(t)); thump(d, 0, 190, 90, 0.05, 0.7); drip(d, 0.32, 420, 0.5); return d; }, { jit: 0.07 }],
  bounceBack: [-16, () => { const d = buf(0.85); thump(d, 0, 240, 110, 0.05, 1); slap(d, 0, 0.5, 700); boing(d, 0.01, 215, 0.8, 0.8, 10); return d; }, { jit: 0.05, room: 1 }],
  bagStuck: [-16, () => { const d = buf(1.0); [0, 0.27].forEach((t, i) => { thump(d, t, 190, 80, 0.06, 1 - i * 0.15); nz(d, t, 0.1, 'l', 900, 0.8, (x) => 0.7 * pe(0.003, 0.025)(x)); tone(d, t + 0.05, 0.17, slide(430 + i * 90, 600 + i * 120, 0.14), (x) => 0.4 * bell(0.17, 0.4)(x), [1, 0.5, 0.25]); }); vox(d, 0.52, 0.36, slide(260, 330, 0.3), 'eeh', (t) => 0.8 * bell(0.36, 0.35)(t), { sh: 1.2, br: 0.1 }); return d; }, { jit: 0.03, room: 1 }],
  bump: [-17, (k) => { const d = buf(0.35); thump(d, 0, 300, 130, 0.045, 1); tone(d, 0.012, 0.13, slide(480 + 40 * k, 330, 0.1), (t) => 0.45 * pe(0.005, 0.03)(t), [1, 0.5, 0.2]); slap(d, 0, 0.35, 600); return d; }, { jit: 0.05, n: 2 }],
  bumpPerfect: [-14, () => { const d = buf(1.1); thump(d, 0, 340, 120, 0.06, 1); slap(d, 0, 0.5, 650); boing(d, 0.01, 300, 0.35, 0.35, 14); ['D5', 'A5', 'D6'].forEach((n, i) => lay(d, glock(nf(n), 1), 0.01 + i * 0.035, 0.45)); lay(d, marimba(nf('D5'), 0.6), 0, 0.5); cym(d, 0, 0.09, 0.25); return d; }, { mus: 1, room: 1 }],
  windUp: [-20, () => { const d = buf(1.2); let t = 0, k = 0; while (t < 1.0) { const x = t / 1.0; modes(d, t, [[620 + 700 * x, 0.7, 0.012], [1450 + 500 * x, 0.25, 0.008]], 0.5 + 0.5 * x); thump(d, t, 230, 160, 0.01, 0.4); t += 0.075 - 0.047 * x; k++; } tone(d, 0, 1.1, slide(150, 420, 1.05, 1.2), (y) => 0.3 * sat(y / 0.8) * hold(0.05, 1.02, 0.02)(y) * (0.8 + 0.2 * sin(TAU * 21 * y)), [1, 0.6, 0.35, 0.18]); return d; }, { jit: 0.02 }],
  slipFloor: [-16, () => { const d = buf(1.0); tone(d, 0, 0.34, (t) => (980 - 500 * t) * (1 + 0.07 * sin(TAU * 46 * t)), (t) => 0.5 * bell(0.34, 0.3)(t), [1, 0.5, 0.2]); nz(d, 0, 0.42, 'b', slide(1400, 500, 0.4), 1.2, (t) => 0.45 * bell(0.42, 0.35)(t)); thump(d, 0.44, 190, 72, 0.09, 1.2); slap(d, 0.44, 0.7, 500); [0.5, 0.57, 0.66].forEach((t) => drip(d, t, 500 + R() * 400, 0.3)); return d; }, { jit: 0.05, room: 1, pr: 2 }],
  snore: [-20, () => { const d = buf(3.4); vox(d, 0.05, 1.35, (t) => 34 + 7 * bell(1.3, 0.6)(t), 'moaam', (t) => 1.2 * bell(1.35, 0.6)(t), { sh: 0.85, br: 0.5, rough: 0.25 }); nz(d, 0.05, 1.35, 'b', slide(350, 620, 1.2), 1.6, (t) => 0.5 * bell(1.35, 0.6)(t) * (0.55 + 0.45 * sin(TAU * 31 * t))); tone(d, 1.75, 1.15, (t) => 760 * (1 + 0.16 * bell(1.15, 0.35)(t)), (t) => 0.32 * bell(1.15, 0.35)(t), [1, 0.08], { vib: [6, 0.012] }); nz(d, 1.7, 1.25, 'b', 900, 2, (t) => 0.2 * bell(1.25, 0.4)(t)); return d; }, { jit: 0.02, room: 1 }],
};
// loops: [loudness, render, seamless cross-fade seconds]
const LOOPS = {
  pour: [-24, () => { const d = buf(3.4); nz(d, 0, 3.4, 'b', (t) => 1050 + 160 * sin(t * 5) + 90 * sin(t * 13), 0.8, (t) => 0.6 + 0.08 * sin(t * 17)); nz(d, 0, 3.4, 'l', 420, 0.8, 0.45); for (let t = 0; t < 3.35; t += 0.035 + R() * 0.07) drip(d, t, 330 + R() * 520, 0.16 + R() * 0.24); return d; }, 0.4],
  fuse: [-23, () => { const d = buf(3.4); nz(d, 0, 3.4, 'b', (t) => 1250 + 180 * sin(t * 9), 1, (t) => 0.3 + 0.06 * sin(t * 23)); nz(d, 0, 3.4, 'h', 7000, 0.7, 0.035); for (let t = 0; t < 3.35; t += 0.008 + R() * 0.045) nz(d, t, 0.02, 'b', 900 + R() * 900, 2.6, (x) => (0.25 + R()) * pe(0.0005, 0.0035)(x)); for (let t = 0; t < 3.3; t += 0.119) thump(d, t, 150, 95, 0.02, 0.12); return d; }, 0.4],
  crowd: [-25, () => { const c = two(6.5); for (let k = 0; k < 6; k++) crowd(c, ['bla'], 7, k, 0.9, 0.5, 0.22); crowd(c, ['yay', 'woo'], 7, 0.2, 4.9, 0.36, 0.14); crowd(c, ['ha'], 26, 0.1, 6, 0.3, 0.2); return claps(c, 110, 6.3, 0.16); }, 0.6],
  snore: [-20, () => SFX.snore[1](0), 0.05],
};

// ---------------------------------------------------------------- music voices: [make, zone step, seconds, dB trim, sustained]
const INST = {
  zither: [zither, 3, 1.5], uke: [uke, 3, 0.75], glock: [glock, 3, 1.2], marimba: [marimba, 3, 0.65], vibes: [vibes, 3, 1.6], pizz: [pizz, 3, 0.5], bass: [bass, 3, 0.7],
  flute: [flute, 2, 1.75, 1], whistle: [whistle, 2, 1.75, 1], horn: [horn, 3, 1.6, 1],
};
const DRUM = {
  kick: () => { const d = buf(0.4); thump(d, 0, 210, 62, 0.075, 1); slap(d, 0, 0.2, 500); return d; },
  tang: () => skin(buf(0.8), 0, 98, 0.15), tanh: () => skin(buf(0.5), 0, 172, 0.08),
  rim: () => { const d = buf(0.15); modes(d, 0, [[860, 1, 0.016], [1430, 0.5, 0.01], [2250, 0.14, 0.006]]); return d; },
  cha: () => cym(buf(0.22), 0, 0.028, 1, 1.02, 4800), chang: () => cym(buf(1.1), 0, 0.17, 1, 1, 5200),
  gong: () => gongy(buf(1.6), 0, 311, 0.3, 1, 0.07), bgong: () => gongy(buf(3), 0, 116, 0.7, 1, -0.02),
  sleigh: () => jingle(buf(0.3), 0, 0.05), jing: () => jingle(buf(0.6), 0, 0.11, 1, 22),
  brush: () => { const d = buf(0.25); nz(d, 0, 0.24, 'b', 1700, 0.6, pe(0.004, 0.045)); modes(d, 0, [[205, 0.5, 0.04]]); return d; },
  clap: () => { const d = buf(0.25); [0, 0.011, 0.023].forEach((t, i) => nz(d, t, 0.12, 'b', 1250, 1.2, (x) => pe(0.001, i === 2 ? 0.035 : 0.006)(x))); return d; },
  shak: () => nz(buf(0.1), 0, 0.1, 'h', 5200, 0.8, bell(0.07, 0.35)), wood: () => { const d = buf(0.15); modes(d, 0, [[880, 1, 0.022], [1610, 0.3, 0.012]]); return d; }, woodL: () => { const d = buf(0.18); modes(d, 0, [[587, 1, 0.028], [1150, 0.3, 0.014]]); return d; },
  tri: () => { const d = buf(1.2); modes(d, 0, [[2350, 0.3, 0.25], [5230, 0.6, 0.3], [7100, 0.4, 0.2]]); return d; },
  crash: () => cym(buf(1.9), 0, 0.36, 1, 0.97, 5000), hey: () => crowd([buf(0.55)], ['hey'], 8, 0, 0.025, 1, 0.09)[0],
  zup: () => run(zither, -5, 7, 0.032, 0.9, 0.9), zdn: () => run(zither, 8, -4, 0.036, 0.9, 0.9), gup: () => run(glock, 0, 11, 0.036, 0.8, 0.8), tick: () => { const d = buf(0.1); modes(d, 0, [[1175, 1, 0.012], [1760, 0.3, 0.007]]); return d; },
  tock: () => { const d = buf(0.12); modes(d, 0, [[784, 1, 0.016], [1310, 0.3, 0.008]]); return d; }, heart: () => { const d = buf(0.5); thump(d, 0, 120, 58, 0.07, 1); thump(d, 0.17, 110, 55, 0.06, 0.7); return lowpass(d, 700); },
  timp: () => skin(buf(0.9), 0, 73.4, 0.22),
  roll: () => { const d = buf(2.0); for (let i = 0; i < 32; i++) skin(d, i * 0.0595, 98 + (i % 2) * 5, 0.07, 0.15 + 0.85 * pow(i / 31, 1.5)); return d; },
};
// chord stamps: a whole strum or stab in one buffer, so it costs one voice
const CHORDS = { D: 'D F# A', Dmaj7: 'D F# A C#', D6: 'D F# A B', G: 'G B D', Gmaj7: 'G B D F#', A: 'A C# E', A7: 'A C# E G', Asus: 'A D E', Bm: 'B D F#', Bm7: 'B D F# A', Em: 'E G B', Em7: 'E G B D', 'F#m': 'F# A C#', 'F#7': 'F# A# C# E' };
const pcs = (c) => CHORDS[c].split(' ').map((n) => PC[n[0]] + (n[1] ? 1 : 0));
const voicing = (c, lo, n = 4) => { const out = [], p = pcs(c); for (let m = lo; out.length < n; m++) if (p.includes(m % 12)) out.push(m); return out; };
const STAMP = {
  strum: (c, up) => { const d = buf(0.85), v = voicing(c, 62); (up ? v.slice(1).reverse() : v).forEach((m, i) => lay(d, uke(hz(m), 0.75), i * (up ? 0.008 : 0.013), 0.8)); return d; },
  roll: (c) => { const d = buf(1.7); voicing(c, 57, 4).forEach((m, i) => lay(d, zither(hz(m), 1.4), i * 0.045, 0.8)); return d; },
  stab: (c, up) => { const d = buf(0.45); voicing(c, 60, 3).forEach((m) => lay(d, horn(hz(m), up ? 0.2 : 0.34, { open: 2400, a: 0.012 }), 0, 0.7)); return d; },
  long: (c) => { const d = buf(1.9); voicing(c, 57, 4).forEach((m) => lay(d, horn(hz(m), 1.85, { open: 900, a: 0.12 }), 0, 0.6)); return d; },
  keys: (c) => { const d = buf(1.5); voicing(c, 59, 4).forEach((m, i) => lay(d, vibes(hz(m), 1.4), i * 0.012, 0.7)); return d; },
};
const PAN = { zither: 0.28, uke: -0.25, strum: -0.28, roll: -0.25, glock: 0.32, marimba: -0.2, stab: 0.2, keys: -0.22, long: 0, cha: 0.3, chang: 0.25, rim: -0.3, sleigh: 0.3, jing: 0.3, brush: 0.05, shak: -0.35, wood: -0.35, woodL: 0.35, clap: 0.1, gong: -0.2, tri: -0.4, tick: 0.25, tock: -0.25, hey: 0, pizz: 0.12 };
const WET = { flute: 0.22, whistle: 0.24, zither: 0.18, glock: 0.25, vibes: 0.25, keys: 0.22, horn: 0.18, stab: 0.16, long: 0.3, roll: 0.2, zup: 0.3, zdn: 0.3, gup: 0.3, hey: 0.25, gong: 0.25, bgong: 0.3, pizz: 0.22, marimba: 0.14, tang: 0.1, chang: 0.12 };

// ---------------------------------------------------------------- 4. scores. Notes are name/eighths, bars split by |. All in D major or B minor.
const TUNE = {
  hook: 'A4/1 D5/2 r/1 A4/1 D5/2 r/1 | E5/1 D5/1 E5/1 F#5/2 E5/1 D5/1 r/1 | B4/1 D5/2 r/1 B4/1 D5/2 r/1 | A4/1 B4/1 D5/1 E5/3 r/2 | A4/1 D5/2 r/1 A4/1 F#5/2 r/1 | A5/1 F#5/1 E5/1 F#5/2 D5/1 B4/1 r/1 | B4/1 D5/1 E5/1 F#5/2 E5/1 D5/1 E5/1 | D5/4 r/4',
  hookEnd: 'A4/1 D5/2 r/1 A4/1 D5/2 r/1 | E5/1 D5/1 E5/1 F#5/2 E5/1 D5/1 r/1 | B4/1 D5/2 r/1 B4/1 D5/2 r/1 | A4/1 B4/1 D5/1 E5/3 r/2 | A4/1 D5/2 r/1 A4/1 F#5/2 r/1 | A5/1 F#5/1 E5/1 F#5/2 A5/1 B5/1 r/1 | B5/1 A5/1 F#5/1 A5/2 F#5/1 E5/1 F#5/1 | D5/3 r/5',
  bridge: 'B4/3 D5/3 B4/2 | A4/6 r/2 | B4/3 E5/3 D5/2 | E5/4 r/1 E5/1 F#5/1 E5/1 | D5/3 B4/3 D5/2 | F#5/3 D5/3 A4/2 | B4/1 D5/1 E5/2 F#5/1 A5/1 F#5/1 E5/1 | A5/3 r/5',
  dingdong: 'r/8 | r/8 | r/8 | r/6 A5/1 F#5/1 | r/8 | r/8 | r/8 | r/4 A5/1 F#5/1 D5/1 r/1',
  muzak: 'F#5/3 E5/1 D5/2 B4/2 | A4/5 r/3 | B4/1 D5/1 E5/3 r/1 D5/1 E5/1 | F#5/2 E5/4 r/2 | A5/3 F#5/1 E5/2 D5/2 | B4/5 r/3 | E5/1 D5/1 B4/2 E5/2 E5/2 | D5/5 r/3',
  muzakB: 'B4/2 D5/1 r/1 B4/2 D5/1 r/1 | E5/3 D5/1 r/4 | A4/2 D5/1 r/1 A4/2 D5/1 r/1 | F#5/3 D5/1 r/4 | E5/1 F#5/1 A5/2 F#5/1 E5/1 D5/2 | B4/4 r/4 | E5/2 r/1 E5/1 F#5/2 E5/2 | A4/4 r/4',
  riff: 'D5/1 r/1 D5/1 F#5/1 r/1 E5/1 D5/1 r/1 | A4/1 B4/1 r/1 D5/1 r/4 | B4/1 r/1 B4/1 D5/1 r/1 E5/1 F#5/1 r/1 | E5/1 D5/1 r/1 E5/1 r/4 | D5/1 r/1 D5/1 F#5/1 r/1 E5/1 D5/1 r/1 | A5/1 F#5/1 r/1 D5/1 r/4 | B4/1 D5/1 E5/1 r/1 F#5/1 E5/1 D5/1 E5/1 | D5/1 r/1 D5/1 r/5',
  riffB: 'F#5/3 D5/3 B4/2 | D5/3 B4/3 r/2 | F#5/3 A5/3 F#5/2 | E5/6 r/2 | F#5/3 D5/3 F#5/2 | B5/3 A5/3 F#5/2 | E5/2 D5/2 B4/2 D5/2 | E5/4 r/4',
  sneak: 'B4/1 r/1 D5/1 r/1 E5/1 D5/1 B4/1 r/1 | r/8 | B4/1 r/1 D5/1 r/1 F#5/1 E5/1 D5/1 r/1 | r/4 E5/1 r/1 E5/1 r/1 | A4/1 r/1 B4/1 r/1 D5/1 B4/1 A4/1 r/1 | r/8 | E5/1 D5/1 E5/1 r/1 F#5/1 E5/1 F#5/1 r/1 | F#5/1 r/7',
  chase: 'D5/1 D5/1 F#5/1 A5/2 F#5/1 A5/2 | B5/3 A5/1 r/1 F#5/1 D5/2 | E5/1 E5/1 F#5/1 A5/2 E5/1 F#5/2 | D5/3 r/1 A4/1 B4/1 D5/1 E5/1 | F#5/1 F#5/1 E5/1 D5/2 F#5/1 E5/2 | B4/3 D5/1 r/1 D5/1 E5/1 F#5/1 | E5/3 F#5/3 A5/2 | A5/2 r/2 E5/1 E5/1 E5/1 r/1',
  chaseB: 'B5/4 A5/2 F#5/2 | A5/4 E5/4 | F#5/2 A5/2 F#5/2 E5/2 | D5/6 r/2 | B4/2 D5/2 E5/2 F#5/2 | E5/2 F#5/2 A5/2 B5/2 | D6/6 r/2 | A5/1 A5/1 r/1 A5/1 r/4',
  crown: 'D5/1 r/1 D5/1 E5/1 F#5/2 A5/2 | B5/2 A5/4 r/2 | B5/1 r/1 B5/1 A5/1 F#5/2 D5/2 | E5/5 r/3 | D5/1 r/1 D5/1 E5/1 F#5/2 A5/2 | B5/2 D6/4 r/2 | B5/2 A5/1 F#5/1 E5/2 F#5/2 | D5/4 r/4',
};
const HK = 'D|D|G|A|D|Bm|G A|D', BR = 'G|D|Em|A|G|D|Em A|A', MZ = 'Dmaj7|Bm7|Em7|A7|Dmaj7|Bm7|Em7 A7|D6', MB = 'Gmaj7|Gmaj7|Dmaj7|D6|Em7|Em7|A7|A7', RF = 'D|D|G|A|D|D|G A|D', RB = 'Bm|G|D|A|Bm|G|Em|A', SN = 'Bm|Bm|Bm|Em|G|G|Em|F#7', CH = 'D|G|A|D|Bm|G|A|A', CB = 'G|A|F#m|Bm|G|A|D|D', CR = 'D|G D|G|A|D|G|G A|D';
// a part is [voice, kind, pattern, level]. kinds: mel (tune), low (tune a third below), up (tune an octave up), bass (R 3 5 O by eighths), arp (chord steps), hit (drums), stamp (x down, u up), once (first bar only)
const A8 = (p, n = 8) => Array(n).fill(p);
const SCORE = {
  title: { bpm: 126, g: 1,
    cny: { swing: 0, secs: [
      [HK, [['flute', 'mel', 'hook', 1], ['zither', 'arp', '1.3.5.3.|1.3.4.3.', 0.4], ['bass', 'bass', 'R..R5.R.|R..5O.5.', 0.8], ['tang', 'hit', 'X.....x...x.x...|X.....x...x.x.xx', 0.55], ['rim', 'hit', '....x.......x...|....x.......x.x.', 0.3], ['cha', 'hit', '..x...x...x...x.', 0.30], ['bgong', 'once', 'x', 0.35], ['glock', 'mel', 'dingdong', 0.45]]],
      [HK, [['flute', 'mel', 'hook', 1], ['zither', 'low', 'hook', 0.6], ['roll', 'stamp', 'x.......', 0.45], ['bass', 'bass', 'R..R5.R.|R..5O.5.', 0.8], ['tang', 'hit', 'X..x..x.X.x.x...|X..x..x.X.x.xxxx', 0.55], ['tanh', 'hit', '..x.x.....x...x.', 0.25], ['cha', 'hit', '..x...x...x...x.', 0.38], ['chang', 'hit', 'x...............|................|................|........x.......', 0.35], ['glock', 'mel', 'dingdong', 0.45], ['zup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.35]]],
      [BR, [['zither', 'mel', 'bridge', 1], ['zither', 'low', 'bridge', 0.4], ['long', 'stamp', 'x.......', 0.32], ['bass', 'bass', 'R...5...|R...5.3.', 0.8], ['rim', 'hit', 'x..x..x.x..x..x.', 0.28], ['tang', 'hit', 'X.......x.......', 0.4], ['gong', 'hit', '........x.......|-', 0.22], ['roll', 'stamp', '-|-|-|-|-|-|-|x.......', 0.3], ['tanh', 'hit', '-|-|-|-|-|-|-|x.x.x.xxx.xxxxxx', 0.4]]],
      [HK, [['flute', 'mel', 'hookEnd', 1], ['horn', 'low', 'hookEnd', 0.5], ['zither', 'arp', '1.3.5.3.|1.3.4.3.', 0.4], ['bass', 'bass', 'R..R5.R.|R.5.O.5.', 0.85], ['tang', 'hit', 'X..x..x.X.x.x...|X..xX.x.X.xxx.x.', 0.6], ['chang', 'hit', 'x.......x.......', 0.34], ['cha', 'hit', '....x.x.....x.x.', 0.38], ['hey', 'hit', '-|-|-|............x...|-|-|-|........x.......', 0.45], ['glock', 'mel', 'dingdong', 0.45], ['zdn', 'hit', '-|-|-|-|-|-|-|........x.......', 0.3]]],
    ] },
    xmas: { swing: 0.2, secs: [
      [HK, [['whistle', 'mel', 'hook', 1], ['strum', 'stamp', 'x.xu.uxu', 0.5], ['bass', 'bass', 'R...5...|R...5.3.', 0.85], ['sleigh', 'hit', 'x...o...x...o...', 0.48], ['brush', 'hit', '....x.......x...', 0.36], ['kick', 'hit', 'x.......x.......', 0.4], ['glock', 'mel', 'dingdong', 0.6]]],
      [HK, [['whistle', 'mel', 'hook', 1], ['glock', 'up', 'hook', 0.32], ['strum', 'stamp', 'x.xu.uxu', 0.5], ['stab', 'stamp', '.......u|x.......', 0.35], ['bass', 'bass', 'R.3.5.6.|R.5.3.5.', 0.85], ['sleigh', 'hit', 'x.o.x.o.x.o.x.o.', 0.48], ['brush', 'hit', '....x.......x..o', 0.41], ['kick', 'hit', 'x.......x..x....', 0.42], ['glock', 'mel', 'dingdong', 0.6], ['gup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.3]]],
      [BR, [['glock', 'up', 'bridge', 0.7], ['whistle', 'low', 'bridge', 0.55], ['long', 'stamp', 'x.......', 0.35], ['strum', 'stamp', 'x..u..x.', 0.45], ['bass', 'bass', 'R...5...', 0.85], ['sleigh', 'hit', 'x...x...x...x...', 0.44], ['tri', 'hit', '-|........x.......', 0.17], ['kick', 'hit', 'x.......x.......', 0.35], ['clap', 'hit', '-|-|-|-|-|-|-|....x...x.x.x...', 0.42]]],
      [HK, [['whistle', 'mel', 'hookEnd', 1], ['horn', 'low', 'hookEnd', 0.5], ['glock', 'up', 'hookEnd', 0.28], ['strum', 'stamp', 'x.xu.uxu', 0.5], ['stab', 'stamp', '...u...u|..x....u', 0.35], ['bass', 'bass', 'R.3.5.6.|R.5.3.5.', 0.9], ['jing', 'hit', 'x...o...x...o...', 0.44], ['clap', 'hit', '....x.......x...', 0.42], ['kick', 'hit', 'x.....x.x.......', 0.45], ['glock', 'mel', 'dingdong', 0.5], ['hey', 'hit', '-|-|-|............x...|-|-|-|........x.......', 0.4]]],
    ] } },
  tower: { bpm: 126, g: 0.9, // lift music, literally: a tiny bossa
    cny: { swing: 0, secs: [
      [MZ, [['flute', 'mel', 'muzak', 0.85], ['roll', 'stamp', 'x.......', 0.45], ['bass', 'bass', 'R..5R..5', 0.8], ['woodL', 'hit', 'x..x..x...x..x..', 0.26], ['shak', 'hit', 'o.x.o.x.o.x.o.x.', 0.20], ['tang', 'hit', 'x.......o.......', 0.25]]],
      [MB, [['zither', 'mel', 'muzakB', 0.95], ['marimba', 'arp', '..3.5..3|..4.3...', 0.4], ['long', 'stamp', 'x.......', 0.22], ['bass', 'bass', 'R..5R..5', 0.8], ['woodL', 'hit', 'x..x..x...x..x..', 0.26], ['shak', 'hit', 'o.x.o.x.o.x.o.x.', 0.20], ['gong', 'hit', '-|........x.......', 0.12]]],
      [MZ, [['zither', 'mel', 'muzak', 0.95], ['flute', 'low', 'muzak', 0.4], ['marimba', 'arp', '1..3..5.|..5.3...', 0.35], ['bass', 'bass', 'R..5R..5|R..5O..5', 0.8], ['woodL', 'hit', 'x..x..x...x..x..', 0.26], ['shak', 'hit', 'o.x.o.x.o.x.o.x.', 0.20], ['tang', 'hit', 'x.......o.......', 0.25]]],
      [MB, [['flute', 'mel', 'muzakB', 0.8], ['roll', 'stamp', 'x.......', 0.42], ['bass', 'bass', 'R...5...', 0.8], ['rim', 'hit', '....x.......x...', 0.2], ['shak', 'hit', 'o.x.o.x.o.x.o.x.', 0.20], ['zup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.25]]],
    ] },
    xmas: { swing: 0, secs: [
      [MZ, [['vibes', 'mel', 'muzak', 0.95], ['strum', 'stamp', 'x..u..x.', 0.36], ['bass', 'bass', 'R..5R..5', 0.8], ['woodL', 'hit', 'x..x..x...x..x..', 0.22], ['sleigh', 'hit', '..o...o...o...o.', 0.29], ['brush', 'hit', '....o.......o...', 0.22]]],
      [MB, [['whistle', 'mel', 'muzakB', 0.75], ['keys', 'stamp', 'x..x....', 0.36], ['bass', 'bass', 'R..5R..5', 0.8], ['woodL', 'hit', 'x..x..x...x..x..', 0.22], ['sleigh', 'hit', '..o...o...o...o.', 0.29], ['tri', 'hit', '-|........x.......', 0.11]]],
      [MZ, [['whistle', 'mel', 'muzak', 0.75], ['glock', 'up', 'muzak', 0.2], ['strum', 'stamp', 'x..u..x.', 0.36], ['bass', 'bass', 'R..5R..5|R..5O..5', 0.8], ['woodL', 'hit', 'x..x..x...x..x..', 0.22], ['sleigh', 'hit', '..o...o...o...o.', 0.29], ['brush', 'hit', '....o.......o...', 0.22]]],
      [MB, [['vibes', 'mel', 'muzakB', 0.95], ['long', 'stamp', 'x.......', 0.22], ['strum', 'stamp', 'x..u..x.', 0.3], ['bass', 'bass', 'R...5...', 0.8], ['sleigh', 'hit', '..o...o...o...o.', 0.29], ['gup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.18]]],
    ] } },
  game: { bpm: 126, g: 0.7,
    cny: { swing: 0, secs: [
      [RF, [['zither', 'mel', 'riff', 1], ['bass', 'bass', 'R.ORR.5.|R.OR5.O.', 0.9], ['tang', 'hit', 'X..xX...x.x.X...|X..xX...x.x.X.xx', 0.55], ['rim', 'hit', '..x...x...x...x.', 0.25], ['cha', 'hit', '....x.......x...', 0.42], ['pizz', 'arp', '..3..5..', 0.35]]],
      [RF, [['zither', 'mel', 'riff', 1], ['flute', 'low', 'riff', 0.5], ['bass', 'bass', 'R.ORR.5.|R.OR5.O.', 0.9], ['tang', 'hit', 'X..xX...x.x.X...|X..xX...x.x.Xxxx', 0.55], ['tanh', 'hit', '..x...xx..x...x.', 0.25], ['cha', 'hit', '..x.x...x.x.x...', 0.38], ['chang', 'hit', 'x...............|-|-|-', 0.35], ['gong', 'hit', '-|........x.......', 0.2]]],
      [RB, [['flute', 'mel', 'riffB', 0.9], ['zither', 'arp', '1.3.5.3.|1.5.3.5.', 0.45], ['bass', 'bass', 'R..R..R.|R..R5.O.', 0.9], ['tang', 'hit', 'X.....x.X.....x.', 0.5], ['rim', 'hit', 'x.x.x.x.x.x.x.x.', 0.2], ['cha', 'hit', '....x.......x...', 0.42], ['tanh', 'hit', '-|-|-|-|-|-|-|x.xxx.xxx.xxxxxx', 0.35]]],
      [RF, [['zither', 'mel', 'riff', 1], ['flute', 'mel', 'riff', 0.55], ['stab', 'stamp', '...u....|x.......', 0.3], ['bass', 'bass', 'R.ORR.5.|R.OR5.O.', 0.9], ['tang', 'hit', 'X..xX...x.x.X...|X..xX.x.x.xxX.xx', 0.6], ['cha', 'hit', '..x.x...x.x.x...', 0.38], ['hey', 'hit', '-|........x.......|-|........x.......', 0.35], ['zup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.3]]],
    ] },
    xmas: { swing: 0.14, secs: [
      [RF, [['marimba', 'mel', 'riff', 1], ['glock', 'up', 'riff', 0.2], ['strum', 'stamp', '..x...x.|..x..ux.', 0.45], ['bass', 'bass', 'R.ORR.5.|R.OR5.O.', 0.8], ['kick', 'hit', 'x.......x.......', 0.5], ['brush', 'hit', '....x.......x...', 0.42], ['sleigh', 'hit', 'x.o.x.o.x.o.x.o.', 0.44]]],
      [RF, [['marimba', 'mel', 'riff', 1], ['glock', 'up', 'riff', 0.35], ['strum', 'stamp', '..x...x.|..x..ux.', 0.45], ['stab', 'stamp', '-|.....u.x', 0.35], ['bass', 'bass', 'R.ORR.5.|R.OR5.O.', 0.9], ['kick', 'hit', 'x.......x..x....', 0.5], ['clap', 'hit', '....x.......x...', 0.38], ['sleigh', 'hit', 'x.o.x.o.x.o.x.o.', 0.44]]],
      [RB, [['whistle', 'mel', 'riffB', 0.85], ['long', 'stamp', 'x.......', 0.25], ['uke', 'arp', '1.3.5.3.|1.4.3.5.', 0.45], ['bass', 'bass', 'R...5...|R...5.3.', 0.9], ['kick', 'hit', 'x.....x.x.......', 0.45], ['brush', 'hit', '....x.......x...', 0.42], ['sleigh', 'hit', 'x...x...x...x...', 0.44], ['clap', 'hit', '-|-|-|-|-|-|-|....x...x.x.x...', 0.42]]],
      [RF, [['marimba', 'mel', 'riff', 1], ['horn', 'mel', 'riff', 0.4], ['strum', 'stamp', 'x.x..ux.|..x..ux.', 0.45], ['stab', 'stamp', '-|.....u.x', 0.35], ['bass', 'bass', 'R.3.5.6.|R.5.3.5.', 0.9], ['kick', 'hit', 'x.....x.x..x....', 0.5], ['clap', 'hit', '....x.......x...', 0.38], ['jing', 'hit', 'x...o...x...o...', 0.44], ['gup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.28]]],
    ] } },
  tense: { bpm: 126, g: 1.15,
    cny: { swing: 0, secs: [
      [SN, [['pizz', 'bass', 'R.5.O.5.', 0.8], ['heart', 'hit', 'x...............', 0.6], ['tick', 'hit', 'x.......x.......', 0.2], ['tock', 'hit', '....x.......x...', 0.2], ['zither', 'mel', 'sneak', 0.75], ['gong', 'hit', '-|........x.......|-|-', 0.16]]],
      [SN, [['pizz', 'bass', 'R.5.O.5.', 0.8], ['heart', 'hit', 'x...............', 0.6], ['tick', 'hit', 'x...x...x...x...', 0.2], ['tock', 'hit', '..x...x...x...x.', 0.16], ['zither', 'mel', 'sneak', 0.75], ['flute', 'low', 'sneak', 0.4], ['long', 'stamp', 'x.......', 0.22], ['tang', 'hit', 'x..x..x.........', 0.35], ['cha', 'hit', '-|......x...x.....', 0.21], ['roll', 'stamp', '-|-|-|-|-|-|-|x.......', 0.3], ['tanh', 'hit', '-|-|-|-|-|-|-|o.o.o.o.x.x.xxxx', 0.3]]],
    ] },
    xmas: { swing: 0, secs: [
      [SN, [['pizz', 'bass', 'R.5.O.5.', 0.8], ['heart', 'hit', 'x...............', 0.6], ['tick', 'hit', 'x.......x.......', 0.2], ['tock', 'hit', '....x.......x...', 0.2], ['marimba', 'mel', 'sneak', 0.75], ['tri', 'hit', '-|........x.......|-|-', 0.10]]],
      [SN, [['pizz', 'bass', 'R.5.O.5.', 0.8], ['heart', 'hit', 'x...............', 0.6], ['tick', 'hit', 'x...x...x...x...', 0.2], ['sleigh', 'hit', '..x...x...x...x.', 0.30], ['marimba', 'mel', 'sneak', 0.75], ['glock', 'up', 'sneak', 0.22], ['long', 'stamp', 'x.......', 0.24], ['kick', 'hit', 'x..x..x.........', 0.35], ['timp', 'hit', '-|-|-|-|-|-|-|o.o.o.o.x.x.xxxx', 0.35]]],
    ] } },
  dash: { bpm: 168, g: 0.86,
    cny: { g: 0.84, swing: 0, secs: [
      [CH, [['flute', 'mel', 'chase', 1], ['zither', 'arp', '1.3.5.3.', 0.45], ['bass', 'bass', 'R.R.R.R.|R.R.R.5.', 0.9], ['tang', 'hit', 'X...x.x.X...x...|X...x.x.X.x.x.x.', 0.6], ['rim', 'hit', 'x.x.x.x.x.x.x.x.', 0.2], ['cha', 'hit', '....x.......x...', 0.45], ['chang', 'once', 'x', 0.42]]],
      [CB, [['flute', 'mel', 'chaseB', 1], ['horn', 'low', 'chaseB', 0.5], ['zither', 'arp', '1.3.5.3.', 0.4], ['bass', 'bass', 'R.R.R.R.|R.R.5.O.', 0.9], ['tang', 'hit', 'X..x..x.X...x.x.', 0.6], ['chang', 'hit', 'x...............|-', 0.36], ['cha', 'hit', '....x.......x...', 0.45], ['hey', 'hit', '-|-|-|........x...x...|-|-|-|........x.......', 0.42], ['zup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.3]]],
    ] },
    xmas: { swing: 0, secs: [
      [CH, [['horn', 'mel', 'chase', 0.9], ['glock', 'up', 'chase', 0.25], ['strum', 'stamp', '..x...x.|..x..ux.', 0.42], ['bass', 'bass', 'R...5...|R...5.3.', 0.95], ['kick', 'hit', 'x.......x.......', 0.5], ['brush', 'hit', '....x.......x...', 0.48], ['sleigh', 'hit', 'x.o.x.o.x.o.x.o.', 0.48], ['crash', 'once', 'x', 0.25]]],
      [CB, [['whistle', 'mel', 'chaseB', 1], ['horn', 'low', 'chaseB', 0.5], ['strum', 'stamp', '..x...x.|..x..ux.', 0.42], ['stab', 'stamp', 'x.......', 0.35], ['bass', 'bass', 'R...5...|R.3.5.6.', 0.95], ['kick', 'hit', 'x.....x.x.......', 0.5], ['clap', 'hit', '....x.......x...', 0.42], ['jing', 'hit', 'x...o...x...o...', 0.48], ['hey', 'hit', '-|-|-|........x...x...|-|-|-|........x.......', 0.42], ['gup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.28]]],
    ] } },
  podium: { bpm: 126, g: 0.92,
    cny: { swing: 0, secs: [
      [CR, [['horn', 'mel', 'crown', 1], ['horn', 'low', 'crown', 0.5], ['zither', 'arp', '1.3.5.3.|1.3.4.3.', 0.4], ['bass', 'bass', 'R..R5.R.|R..5O.5.', 0.85], ['tang', 'hit', 'X..xX.x.X.x.x...|X..xX.x.X.xxX.xx', 0.6], ['chang', 'hit', 'x.......x.......', 0.36], ['cha', 'hit', '....x.x.....x.x.', 0.38], ['bgong', 'once', 'x', 0.4], ['hey', 'hit', '-|............x...|-|............x...', 0.42]]],
      [HK, [['flute', 'mel', 'hook', 1], ['horn', 'low', 'hook', 0.45], ['zither', 'arp', '1.3.5.3.|1.3.4.3.', 0.45], ['bass', 'bass', 'R..R5.R.|R..5O.5.', 0.85], ['tang', 'hit', 'X..x..x.X.x.x...|X..x..x.X.x.xxxx', 0.55], ['cha', 'hit', '..x...x...x...x.', 0.38], ['glock', 'mel', 'dingdong', 0.5], ['zup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.35]]],
    ] },
    xmas: { swing: 0.14, secs: [
      [CR, [['horn', 'mel', 'crown', 1], ['horn', 'low', 'crown', 0.5], ['glock', 'up', 'crown', 0.28], ['strum', 'stamp', 'x.xu.uxu', 0.45], ['bass', 'bass', 'R.3.5.6.|R.5.3.5.', 0.9], ['kick', 'hit', 'x.....x.x.......', 0.5], ['clap', 'hit', '....x.......x...', 0.42], ['jing', 'hit', 'x...o...x...o...', 0.48], ['crash', 'once', 'x', 0.28], ['hey', 'hit', '-|............x...|-|............x...', 0.38]]],
      [HK, [['whistle', 'mel', 'hook', 1], ['horn', 'low', 'hook', 0.45], ['glock', 'up', 'hook', 0.25], ['strum', 'stamp', 'x.xu.uxu', 0.5], ['stab', 'stamp', '.......u|x.......', 0.32], ['bass', 'bass', 'R.3.5.6.|R.5.3.5.', 0.9], ['kick', 'hit', 'x.......x..x....', 0.45], ['clap', 'hit', '....x.......x...', 0.38], ['sleigh', 'hit', 'x.o.x.o.x.o.x.o.', 0.48], ['glock', 'mel', 'dingdong', 0.5], ['gup', 'hit', '-|-|-|-|-|-|-|........x.......', 0.28]]],
    ] } },
};
const bars = (s) => s.split('|').map((x) => x.trim());
const notes = (s) => { const out = []; let t = 0; for (const tok of s.replace(/\|/g, ' ').trim().split(/\s+/)) { const [n, l] = tok.split('/'); if (n !== 'r') out.push([t, midi(n), +l]); t += +l; } return out; }; // [eighth, midi, eighths]
const IN5 = new Set([2, 4, 6, 9, 11]);
const below = (m) => { let k = 0; while (k < 2) { m--; if (IN5.has(m % 12)) k++; } return m; };
const VEL = { X: 1, x: 0.78, o: 0.45, u: 0.62 };
const compiled = {};
function compile(track, ed) { // -> {bpm, beats, ev:[{t, key, rate, v, len, part}]} sorted, t in beats
  const id = track + '.' + ed; if (compiled[id]) return compiled[id]; const T = SCORE[track], S = T[ed], ev = [], jr = seeded(hash(id)); let bar = 0;
  const warp = (b) => { const s = S.swing; if (!s) return b; const i = floor(b + 1e-9), p = b - i; return i + (p < 0.5 ? p * (1 + s) : 0.5 * (1 + s) + (p - 0.5) * (1 - s)); };
  const put = (part, t, key, v, o = {}) => ev.push({ t: warp(t), key, v: v * (0.93 + 0.14 * jr()), part, rate: 1, ...o });
  const note = (part, t, m, v, len) => { const [, z] = INST[part], c = round(m / z) * z; put(part, t, part + ':' + c, v, { rate: pow(2, (m - c) / 12), len, m }); };
  S.secs.forEach(([ch, parts], si) => {
    const CH = bars(ch).map((b) => b.split(' ')), at = (b, x) => { const c = CH[b % 8]; return c.length > 1 && x >= 0.5 ? c[1] : c[0]; };
    for (const [part, kind, pat, v] of parts) {
      if (kind === 'mel' || kind === 'low' || kind === 'up') { for (const [t, m, l] of notes(TUNE[pat])) note(part, bar * 4 + t / 2, kind === 'low' ? below(m) : kind === 'up' ? m + 12 : m, v * (t % 8 === 0 ? 1.05 : t % 2 ? 0.92 : 1), l / 2); continue; }
      if (kind === 'once') { put(part, bar * 4, part, v, { once: si === 0 }); continue; }
      const P = bars(pat);
      for (let b = 0; b < 8; b++) { const p = P[b % P.length]; if (p === '-') continue; const n = p.length === 16 ? 16 : 8; for (let i = 0; i < min(p.length, n); i++) { const c = p[i]; if (c === '.') continue; const t = (bar + b) * 4 + i * 4 / n, co = at(b, i / n);
        if (kind === 'hit') put(part, t, part, v * (VEL[c] || 0.8));
        else if (kind === 'stamp') put(part, t, part + ':' + co + (c === 'u' ? ':u' : ''), v * (c === 'u' ? 0.75 : 1));
        else if (kind === 'bass') { const pc = pcs(co), r = 43 + ((pc[0] - 43 % 12) + 12) % 12, up = (q) => r + ((q - pc[0]) + 12) % 12; const m = c === 'R' ? r : c === 'O' ? r + 12 : c === '3' ? up(pc[1]) : c === '5' ? up(pc[2]) : r + 9; let L = 1; while (i + L < n && p[i + L] === '.') L++; note(part, t, part === 'pizz' ? m + 12 : m, v * (i ? 0.88 : 1), min(L * 4 / n, 1)); }
        else if (kind === 'arp') { const m = voicing(co, 62, 6)[+c - 1]; note(part, t, m, v * (i % 4 ? 0.85 : 1), 1); } } }
    }
    bar += 8;
  });
  ev.sort((a, b) => a.t - b.t); return compiled[id] = { bpm: T.bpm, g: T.g * (S.g || 1), beats: bar * 4, ev };
}

// ---------------------------------------------------------------- render cache (plain samples first, AudioBuffers when a context exists)
const RAW = {};
function render(id) { if (id.startsWith('say:')) { say(id.slice(4)); return null; } // 'sfx:name:variant' | 'loop:name' | 'zither:72' | 'strum:D:u' | 'tang'
  if (RAW[id]) return RAW[id]; const keep = R; R = seeded(hash(id)); const p = id.split(':'); let out;
  if (p[0] === 'sfx') { const s = SFX[p[1]]; out = finish(s[1](+p[2] || 0), s[0]); }
  else if (p[0] === 'loop') { const s = LOOPS[p[1]]; out = finish(s[1](0), s[0], { win: 0.4, loopFade: s[2] }); }
  else if (INST[p[0]]) { const [mk, , dur] = INST[p[0]]; out = finish(mk(hz(+p[1]), dur), -20, { win: 0.1 }); }
  else if (STAMP[p[0]]) out = finish(STAMP[p[0]](p[1], p[2] === 'u'), -20, { win: 0.1 });
  else out = finish(DRUM[p[0]](), -20);
  R = keep; NOTES = {}; return RAW[id] = out;
}
const SNAP = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3]; // from D: D E F# A B
const snap = (r) => { if (r < 0.98) return r < 0.7 ? 0.5 : r < 0.8 ? 0.75 : r < 0.92 ? 5 / 6 : 1; let b = 1; for (const s of SNAP) if (abs(Math.log(s / r)) < abs(Math.log(b / r))) b = s; return b; };

// ---------------------------------------------------------------- 5. createAudio
export const SOUND_NAMES = Object.keys(SFX), LOOP_NAMES = Object.keys(LOOPS), TRACK_NAMES = Object.keys(SCORE);
export const _audio = { SR, SFX, LOOPS, SCORE, TUNE, compile, render, loud, notes, midi, snap };
const KEY = 'liftparty.muted', MAX_SFX = 12, MAX_MUS = 16, AHEAD = 0.35;
export function createAudio({ ctx: given = null } = {}) {
  const W = typeof window !== 'undefined' ? window : {}, D = typeof document !== 'undefined' ? document : null, AC = W.AudioContext || W.webkitAudioContext, offline = !!given && typeof given.startRendering === 'function';
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } }, clock = () => (W.performance || Date).now();
  let ctx = null, G = null, timer = 0, want = null, player = null, late = [], hidden = false, wantLoops = {}, liveLoops = {}, voices = [], last = {}, turn = {}, warmQ = [], warmT = 0, seen = null;
  const bufs = {};
  const api = { muted: safe(() => W.localStorage.getItem(KEY) === '1', false), unlock: () => safe(unlock), play: (n, o) => safe(() => play(n, o || {})), loop: (n, on, o) => safe(() => loop(n, on, o || {})), music: (t, o) => safe(() => music(t, o || {})), setMuted: (b) => safe(() => setMuted(b)) };

  // graph: buses -> duck -> glue compressor -> limiter -> soft ceiling at 0.94
  function build(c) {
    ctx = c; voices = []; liveLoops = {}; player = null;
    const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const out = gain(api.muted ? 0 : 1, c.destination), ceil = c.createWaveShaper(), cv = new Float32Array(2049);
    for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.0, a = abs(x); cv[i] = a < 0.7 ? x : Math.sign(x) * (0.7 + 0.24 * tanh((a - 0.7) / 0.24)); } ceil.curve = cv; ceil.connect(out);
    const comp = (t, k, r, a, rel) => { const n = c.createDynamicsCompressor(); n.threshold.value = t; n.knee.value = k; n.ratio.value = r; n.attack.value = a; n.release.value = rel; return n; };
    const trim = gain(0.98, ceil), lim = comp(-5, 2, 18, 0.002, 0.09); lim.connect(trim);
    const pre = gain(0.72, lim), glue = comp(-14, 14, 2.2, 0.012, 0.22); glue.connect(pre);
    const sum = gain(1, glue), duck = gain(1, sum), wet = gain(0.9, sum), rev = c.createConvolver(); rev.connect(wet);
    const n = floor(c.sampleRate * 0.95), ir = c.createBuffer(2, n, c.sampleRate), r = seeded(5); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; if (t < 0.009) continue; const k = 0.55 * exp(-t / 0.25) + 0.08; y += k * ((r() * 2 - 1) - y); z += 0.03 * (y - z); d[i] = (y - z) * exp(-t / 0.17) * min(1, (0.95 - t) * 8); } } rev.buffer = ir;
    const sfx = [0, 0.14, 0.34].map((w) => { const g = gain(1, sum); if (w) g.connect(gain(w, rev)); return g; });
    G = { out, sum, duck, rev, sfx, loops: gain(1, sum), gain, music: gain(0.66, duck) };
  }
  const buffer = (id) => { if (bufs[id]) return bufs[id]; const chs = render(id), b = ctx.createBuffer(chs.length, chs[0].length, SR); chs.forEach((d, i) => { if (b.copyToChannel) b.copyToChannel(d, i); else b.getChannelData(i).set(d); }); if (!offline) RAW[id] = null; return bufs[id] = b; };
  // render in small slices while nothing else needs the thread
  const warm = (ids, front) => { if (offline) return; const add = ids.filter((id) => !bufs[id] && !RAW[id] && !warmQ.includes(id)); warmQ = front ? add.concat(warmQ) : warmQ.concat(add); if (!warmT && warmQ.length) warmT = setTimeout(warmStep, 60); };
  const warmStep = () => { warmT = 0; const id = warmQ.shift(); if (id) safe(() => { if (!bufs[id]) { if (ctx && !id.startsWith('say:')) buffer(id); else render(id); } }); if (warmQ.length) warmT = setTimeout(warmStep, 28); };
  const ids = (n) => Array.from({ length: SFX[n][2].n || 1 }, (_, i) => 'sfx:' + n + ':' + i), trackIds = (t, ed) => [...new Set(compile(t, ed).ev.map((e) => e.key))];

  function voice(b, to, t, { v = 1, rate = 1, pan = 0, len = 0, pr = 1, mus = false, name = '' }) {
    const end = t + (len ? len + 0.12 : b.duration / rate), lim = mus ? MAX_MUS : MAX_SFX, now = offline ? -1 : ctx.currentTime;
    if (voices.length > 60 || !offline) voices = voices.filter((x) => x.end > (offline ? t - 0.5 : now));
    const on = voices.filter((x) => x.mus === mus && x.t <= t && x.end > t), same = name ? on.filter((x) => x.name === name) : [];
    const cut = (x) => { x.g.gain.setTargetAtTime(0, t, 0.012); safe(() => x.s.stop(t + 0.07)); x.end = t; };
    if (same.length >= 4) cut(same[0]); else if (on.length >= lim) { const x = on.reduce((a, b) => b.pr < a.pr || (b.pr === a.pr && b.t < a.t) ? b : a); if (x.pr > pr) return null; cut(x); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(v, t); s.connect(g); let tail = g;
    if (pan && ctx.createStereoPanner) { tail = ctx.createStereoPanner(); tail.pan.value = max(-1, min(1, pan)); g.connect(tail); } tail.connect(to); s.start(t);
    if (len) { g.gain.setTargetAtTime(0, t + max(0.03, len - 0.02), 0.022); s.stop(t + len + 0.16); }
    const x = { s, g, t, end, pr, mus, name }; voices.push(x); s.onended = () => { safe(() => { g.disconnect(); if (tail !== g) tail.disconnect(); }); x.end = -1; }; return x;
  }
  const duckTo = (v, sec, t) => { const p = G.duck.gain; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, 0.025); p.setTargetAtTime(1, t + sec, 0.3); };
  const awake = () => ctx && (offline || ctx.state === 'running');

  function play(name, o) {
    const S = SFX[name]; if (!S || api.muted) return; if (!awake()) { if (!offline) { late.push([name, o, clock()]); if (late.length > 4) late.shift(); } return; }
    const t = o.at != null ? o.at : ctx.currentTime + 0.003, opt = S[2], v = o.v == null ? 1 : max(0, min(1.5, o.v)); if (v < 0.01) return; if (last[name] != null && abs(t - last[name]) < 0.028) return; last[name] = t;
    const k = opt.n && o.k != null ? min(opt.n - 1, max(0, o.k)) : opt.n ? (turn[name] = ((turn[name] || 0) + 1) % opt.n) : 0, r0 = max(0.4, min(3, o.rate || 1)), rate = opt.mus ? snap(r0) : r0 * (1 + (Math.random() * 2 - 1) * (opt.jit || 0));
    voice(buffer('sfx:' + name + ':' + k), G.sfx[opt.room || 0], t, { v: v * (opt.jit ? 0.93 + Math.random() * 0.1 : 1), rate, pan: o.pan || 0, pr: opt.pr || 1, name });
    if (opt.duck) duckTo(1 - (1 - opt.duck[0]) * min(1, v), opt.duck[1], t);
  }
  function loop(name, on, o) {
    if (on) wantLoops[name] = o.v == null ? 1 : o.v; else delete wantLoops[name]; if (!awake() || api.muted) return; const L = liveLoops[name], t = o.at != null ? o.at : ctx.currentTime + 0.003;
    if (!on) { if (L) { L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(0, t, 0.05); safe(() => L.s.stop(t + 0.4)); delete liveLoops[name]; } return; }
    const v = max(0, min(1.5, wantLoops[name])); if (L) { L.g.gain.setTargetAtTime(v, t, 0.08); return; }
    const id = LOOPS[name] ? 'loop:' + name : SFX[name] ? 'sfx:' + name + ':0' : null; if (!id) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer(id); s.loop = true; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(v, t, 0.04); s.connect(g); g.connect(G.loops); s.start(t); s.onended = () => safe(() => g.disconnect()); liveLoops[name] = { s, g };
  }

  // music: one player per track; notes are laid down a third of a second ahead
  function music(track, o) {
    const ed = o.edition === 'cny' ? 'cny' : o.edition === 'xmas' ? 'xmas' : want ? want.ed : 'xmas', T = track && SCORE[track] ? track : null; if (want && want.track === T && want.ed === ed && (player || !awake() || api.muted)) return;
    want = T ? { track: T, ed } : null; if (T) { warm(trackIds(T, ed), true); if (wake.once) warmAll(ed); } if (!awake() || api.muted) return; swap(o.at, o.from || 0);
  }
  function swap(at, from = 0) {
    let t = at != null ? at : ctx.currentTime + 0.09; const old = player; player = null;
    if (old) { const b = 60 / old.S.bpm; if (t > old.t0) t = old.t0 + ceil((t - old.t0) / b - 1e-6) * b; old.bus.gain.setTargetAtTime(0, t, 0.09); old.stop = t; if (!offline) setTimeout(() => safe(() => old.bus.disconnect()), (t - ctx.currentTime) * 1000 + 1500); }
    if (!want) return; const S = compile(want.track, want.ed), bus = G.gain(S.g, G.music); player = { S, bus, t0: t - from * 60 / S.bpm, i: 0, loops: 0, parts: {}, stop: 1e9 }; if (from) { while (player.i < S.ev.length && S.ev[player.i].t < from) player.i++; }
    if (offline) lay2(ctx.length / ctx.sampleRate); else { pump(); if (!timer) timer = setInterval(() => safe(pump), 70); }
  }
  const partBus = (P, p) => { if (P.parts[p]) return P.parts[p]; const g = G.gain(1, null); let x = g; if (PAN[p] && ctx.createStereoPanner) { x = ctx.createStereoPanner(); x.pan.value = PAN[p]; g.connect(x); } x.connect(P.bus); if (WET[p]) { const w = G.gain(WET[p], G.rev); x.connect(w); P.wets = P.wets || []; P.wets.push(w); } return P.parts[p] = g; };
  function lay2(until) {
    const P = player; if (!P) return; const b = 60 / P.S.bpm, ev = P.S.ev;
    for (let guard = 0; guard < 6000; guard++) { if (P.i >= ev.length) { P.i = 0; P.loops++; } const e = ev[P.i], t = P.t0 + (e.t + P.loops * P.S.beats) * b; if (t > until) break; P.i++; if (e.once && P.loops) continue; if (!offline && t < ctx.currentTime - 0.02) continue; voice(buffer(e.key), partBus(P, e.part), max(t, 0), { v: e.v, rate: e.rate, len: e.len && INST[e.part][3] ? e.len * b * 0.94 : 0, pr: e.v > 0.7 ? 3 : e.v > 0.35 ? 2 : 1, mus: true }); }
  }
  function pump() { if (!player || !awake()) return; const now = ctx.currentTime, P = player, b = 60 / P.S.bpm, len = P.S.beats * b; if (now - (P.t0 + P.loops * len) > len + 2) { P.loops = floor((now - P.t0) / len); P.i = 0; } lay2(now + AHEAD); }

  // life on a phone: first tap, calls, hidden tab, silent switch
  function unlock() {
    if (offline || !AC) return; safe(() => { if (W.navigator.audioSession && W.navigator.audioSession.type !== 'playback') W.navigator.audioSession.type = 'playback'; });
    if (ctx && ctx.state === 'running') { const n = clock(); if (!seen || n - seen[0] > 800) { if (seen && ctx.currentTime === seen[1]) { const c = ctx; ctx = null; safe(() => { c.onstatechange = null; c.close(); }); } seen = ctx ? [n, ctx.currentTime] : null; } }
    if (!ctx || ctx.state === 'closed') { let c; try { c = new AC({ latencyHint: 'interactive' }); } catch (e) { c = new AC(); } build(c); c.onstatechange = () => safe(wake); const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); }
    if (ctx.state !== 'running') resume(); else wake();
  }
  const ready = {}, warmAll = (ed) => { if (!ready[ed]) { ready[ed] = true; warm(['game', 'tower', 'tense', 'dash', 'podium', 'title'].flatMap((t) => trackIds(t, ed))); } };
  const resume = () => { if (!ctx || hidden || ctx.state === 'running' || ctx.state === 'closed') return; safe(() => { const p = ctx.resume(); if (p && p.then) p.then(() => safe(wake), () => {}); }); };
  function wake() { // running again: bring back whatever should be sounding
    if (!awake()) return; const now = clock(); late.splice(0).forEach(([n, o, t]) => { if (now - t < 450) play(n, o); });
    if (api.muted) return; if (want && !player) swap(); Object.keys(wantLoops).forEach((n) => { if (!liveLoops[n]) loop(n, true, { v: wantLoops[n] }); });
    if (!wake.once) { wake.once = true; const ed = want ? want.ed : 'xmas'; warm(['tap', 'pop', 'ding', 'count'].flatMap(ids).concat(['hey', 'yay', 'woo', 'ooh', 'ha', 'lo', 'hei', 'bla'].flatMap((w) => ['m', 'f', 'k'].map((x) => 'say:' + w + '.' + x)), ['go', 'ready', 'reveal'].flatMap(ids), trackIds('game', ed), SOUND_NAMES.flatMap(ids), LOOP_NAMES.map((n) => 'loop:' + n))); warmAll(ed); }
  }
  function show(vis) { hidden = !vis; seen = null; if (!ctx || offline) return; if (hidden) { safe(() => { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); }); return; } resume(); const at = ctx.currentTime; setTimeout(() => safe(() => { if (hidden || !ctx || ctx.state !== 'running' || ctx.currentTime > at) return; const p = ctx.suspend(); if (p && p.then) p.then(resume, () => {}); }), 700); } // iPhones sometimes say running but stand still
  function setMuted(b) {
    api.muted = !!b; safe(() => W.localStorage.setItem(KEY, b ? '1' : '0')); if (!ctx) return; const t = ctx.currentTime; G.out.gain.cancelScheduledValues(t); G.out.gain.setTargetAtTime(b ? 0 : 1, t, 0.03);
    if (b) { if (player) { const p = player; player = null; p.bus.gain.setTargetAtTime(0, t, 0.03); setTimeout(() => safe(() => p.bus.disconnect()), 900); } Object.keys(liveLoops).forEach((n) => { const L = liveLoops[n]; safe(() => L.s.stop(t + 0.3)); delete liveLoops[n]; }); late = []; } else if (awake()) wake(); else resume();
  }
  if (offline) build(given); else if (given) build(given);
  if (D && !offline) safe(() => { D.addEventListener('visibilitychange', () => safe(() => show(D.visibilityState !== 'hidden'))); W.addEventListener('pageshow', () => safe(() => show(true))); W.addEventListener('focus', () => safe(() => { if (D.visibilityState !== 'hidden') show(true); })); });
  if (!offline) warm(['tap', 'pop'].flatMap(ids));
  if (!given) return api; api.ctx = ctx; api.voices = () => voices; return api;
}
