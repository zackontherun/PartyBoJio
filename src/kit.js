// Toy kit: materials, the 8 vinyl people of the block (and 8 animals for cameos), props, particles.
//
// Quick guide for set builders
//   mat(color,{rough,metal,emissive,glow,opacity,side,map})  cached glossy material (do not dispose it)
//   makeCharacter('auntie') -> {group,set(anim),tick(dt,t),face(name|null),bump(v),look(x,y),pose({aLf,..}|null),height,dispose()}
//      people: auntie uncle nsboy rider student office makcik cyclist   animals (cameos only): otter cat mynah hornbill macaque chicken lizard pangolin
//      faces +z, feet at y=0, about 1 unit tall, 3 draw calls, already has its own contact shadow (pass {shadow:false} to drop it)
//      set() with a new anim also picks a fitting face; call face(name) after it to override
//      anims: idle happy sad run kick grab polite throw shake cheer squash dance  + wave hold sit panic lean sig (own signature gesture; idle does it now and then)
//      faces: normal joy shock sulk effort   pose channels sL, sR stretch an arm (0.8 = 80% longer)
//   roundBox(w,h,d,r) geometry   textSprite(text,opts)   canvasTex(w,h,draw)   glow(color,size)   blob(size)
//   lantern()   fairyLights([Vector3|[x,y,z],...])   burst(sceneOrGroup,{at,color,n,kind,power,size})   ease.outBack(k) ...
//   Clay: merges many painted parts into ONE mesh and ONE draw call (per part: color, rough, metal, glow, sway, twinkle)
//      const c = new Clay(); c.add(roundBox(1,1,1,.1), '#ff6b57', {p:[0,1,0], r:[0,0,0], s:1, glow:0, rough:.35}); group.add(c.mesh());
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CHARS, CRITTERS } from './content.js';

export { THREE };
export const PAL = { night: '#120c2b', dusk: '#3b1d60', warm: '#ffcf87', coral: '#ff6b57', mint: '#38d6a8', mango: '#ffb52e', sky: '#5cc8ff', cream: '#fff1dc', plum: '#5a2d82', ink: '#1d1436', gold: '#ffc83d', red: '#e8282e', leaf: '#2fa866' };

// ---------------------------------------------------------------- maths
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const TAU = Math.PI * 2;
export const ease = {
  linear: (k) => k, inQuad: (k) => k * k, outQuad: (k) => k * (2 - k), inOutQuad: (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2),
  inCubic: (k) => k ** 3, outCubic: (k) => 1 - (1 - k) ** 3, inOutCubic: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - 4 * (1 - k) ** 3),
  inOutSine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k), outBack: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, inBack: (k) => 2.7 * k ** 3 - 1.7 * k * k,
  outElastic: (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 2 ** (-10 * k) * Math.sin((k * 10 - 0.75) * (TAU / 3)) + 1),
  outBounce: (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; },
};
export function seeded(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Small tween runner. const tw = tweens(); await tw.run(0.4, k => ..., ease.outBack); call tw.tick(dt) every frame.
export function tweens() {
  let list = [], dead = false;
  return {
    run(dur, fn, e = ease.linear, delay = 0) { if (dead) return new Promise(() => {}); return new Promise((ok) => { const w = { t: -delay, dur: Math.max(0.0001, dur), fn, e, ok }; list.push(w); if (!delay) { try { fn(e(0), 0); } catch (_) { /* ignore */ } } }); },
    wait(s) { return this.run(s, () => {}); },
    tick(dt) { if (!list.length) return; const L = list; list = []; for (const w of L) { if (dead) return; w.t += dt; if (w.t < 0) { list.push(w); continue; } const k = Math.min(1, w.t / w.dur); try { w.fn(w.e(k), k); } catch (_) { /* never stop the loop */ } if (k >= 1) w.ok(); else list.push(w); } },
    clear() { const L = list; list = []; L.forEach((w) => w.ok()); }, kill() { dead = true; list = []; }, /* the view is gone: whatever was waiting must not wake up and move toys that now stand somewhere else */ get busy() { return list.length; },
  };
}
const _c = new THREE.Color(), _c2 = new THREE.Color();
export const shade = (hex, k) => { _c.set(hex); const h = {}; _c.getHSL(h); return '#' + new THREE.Color().setHSL(h.h, clamp(h.s * (k > 0 ? 1 : 1.04)), clamp(h.l + k)).getHexString(); };
export const mix = (a, b, k) => '#' + new THREE.Color().set(a).lerp(_c2.set(b), k).getHexString();

// ---------------------------------------------------------------- materials
const _t0 = performance.now(); let _fixed = null;
export const U = { time: { get value() { return _fixed != null ? _fixed : (performance.now() - _t0) / 1000; }, set value(x) { _fixed = x; } }, /* runs by itself; a test page may set it */ rim: { value: new THREE.Color('#8f7bff') }, rimPow: { value: 0.55 } }; // shared by every toy material
const RIM_FRAG = `
  { float fr = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.2);
    outgoingLight += uRim * fr * uRimPow * (0.45 + 0.55 * saturate(normal.y + 0.4)) * (0.25 + diffuseColor.rgb); }
  #include <opaque_fragment>`;
function rimPatch(m) {
  m.onBeforeCompile = (s) => { s.uniforms.uRim = U.rim; s.uniforms.uRimPow = U.rimPow; s.fragmentShader = 'uniform vec3 uRim; uniform float uRimPow;\n' + s.fragmentShader.replace('#include <opaque_fragment>', RIM_FRAG); };
  m.customProgramCacheKey = () => 'htl-rim';
  return m;
}
const mats = new Map();
export function mat(color = '#ffffff', o = {}) {
  const key = color + JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v));
  let m = mats.get(key); if (m) return m;
  const { rough = 0.34, metal = 0, emissive, glow: gl = 0, opacity = 1, side, map = null, alphaTest = 0, flat = false } = o;
  m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map, alphaTest, flatShading: flat, transparent: opacity < 1 || !!o.transparent, opacity, side: side === 'double' ? THREE.DoubleSide : side === 'back' ? THREE.BackSide : side || THREE.FrontSide });
  if (emissive || gl) { m.emissive.set(emissive || color); m.emissiveIntensity = o.emissiveIntensity != null ? o.emissiveIntensity : gl || 1; if (map && o.emissiveMap !== false) m.emissiveMap = map; }
  rimPatch(m); m.userData.shared = true; mats.set(key, m); return m;
}
// One material for everything built with Clay. Attribute aFx = rough, metal, glow, motion (above 0 sways like cloth, below 0 twinkles).
function clayPatch(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = U.rim; s.uniforms.uRimPow = U.rimPow; s.uniforms.uTime = U.time;
    s.vertexShader = 'attribute vec4 aFx; varying vec3 vFx; uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vFx = aFx.xyz;
      if (aFx.w > 0.0) { float ph = position.x * 0.9 + position.z * 1.3; transformed.x += sin(uTime * 1.7 + ph) * aFx.w; transformed.z += cos(uTime * 1.3 + ph * 1.4) * aFx.w * 0.8; }
      else if (aFx.w < 0.0) { vFx.z *= 0.35 + 0.75 * (0.5 + 0.5 * sin(uTime * 2.6 - aFx.w * 7.0)); }`);
    s.fragmentShader = 'varying vec3 vFx; uniform vec3 uRim; uniform float uRimPow;\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vFx.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFx.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vFx.z;').replace('#include <opaque_fragment>', RIM_FRAG);
  };
  m.customProgramCacheKey = () => 'htl-clay';
  m.userData.shared = true; return m;
}
export const clayMat = clayPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
export const clayMat2 = clayPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }));

// A private copy of the Clay material whose .color tints (dims) everything that uses it
export const clayCopy = () => { const m = clayPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })); m.userData.shared = false; return m; };

// ---------------------------------------------------------------- geometry
const geos = new Map();
const cached = (key, make) => { let g = geos.get(key); if (!g) { g = make(); g.userData.shared = true; geos.set(key, g); } return g; };
let DET = 1; export const roundBox = (w = 1, h = 1, d = 1, r = 0.08, seg = 2) => (seg = DET < 0.7 && seg > 1 ? seg - 1 : seg, 0) || cached(`rb${w},${h},${d},${r},${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)));
export const boxG = (w = 1, h = 1, d = 1) => cached(`bx${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const sg = (n, lo = 5) => (DET === 1 ? n : Math.max(Math.min(lo, n), Math.round(n * DET))); // DET lowers segment counts while a low detail toy is built
export const ball = (seg = 20) => (seg = sg(seg, 6), 0) || cached('sp' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))));
export const cap = (r = 0.1, len = 0.3, seg = 12, hs = 1) => (seg = sg(seg), hs = sg(hs, 3), 0) || cached(`cp${r},${len},${seg},${hs},${DET < 0.6 ? 2 : DET < 0.7 ? 1 : 0}`, () => new THREE.CapsuleGeometry(r, len, r < 0.02 || DET < 0.6 ? 2 : r < 0.05 || DET < 0.7 ? 3 : 4, seg, hs));
export const cyl = (r1 = 0.5, r2 = 0.5, h = 1, seg = 18, open = false) => (seg = sg(seg, 6), 0) || cached(`cy${r1},${r2},${h},${seg},${open}`, () => new THREE.CylinderGeometry(r1, r2, h, seg, 1, open));
export const ring = (R = 0.5, r = 0.1, seg = 24, arc = TAU, rs = 7) => (seg = sg(seg, 8), rs = sg(rs, 5), 0) || cached(`to${R},${r},${seg},${arc},${rs}`, () => new THREE.TorusGeometry(R, r, rs, seg, arc));
export const lathe = (pts, seg = 20) => (seg = sg(seg, 10), 0) || cached('la' + pts.join() + seg, () => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(0.0001, p[0]), p[1])), seg));
// Sphere cap that hugs a unit ball around +z. ang = half angle in radians.
export const dome = (ang = 0.6, seg = 18, rings = 5) => (seg = sg(seg, 9), rings = sg(rings, 3), 0) || cached(`do${ang},${seg},${rings}`, () => new THREE.SphereGeometry(1, seg, rings, 0, TAU, 0, ang).rotateX(Math.PI / 2));
// Tapered tube through points. radii: number or array along the length. uv.y runs along it.
export function tube(points, radii, seg = 14, rad = 8, flat = 1) {
  seg = sg(seg, 4); rad = sg(rad, 5); const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)))), F = curve.computeFrenetFrames(seg, false);
  const R = (k) => { if (!Array.isArray(radii)) return radii; const f = k * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)); return lerp(radii[i], radii[i + 1], f - i); };
  const pos = [], nor = [], uv = [], idx = [], P = new THREE.Vector3(), N = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const k = i / seg; curve.getPointAt(k, P); const r = R(k); for (let j = 0; j <= rad; j++) { const a = (j / rad) * TAU; N.copy(F.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a) * flat).normalize(); pos.push(P.x + N.x * r, P.y + N.y * r, P.z + N.z * r); nor.push(N.x, N.y, N.z); uv.push(j / rad, k); } }
  const w = rad + 1; for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * w + j, b = a + w; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  for (const end of [0, 1]) { curve.getPointAt(end, P); const T = F.tangents[end ? seg : 0], s = end ? 1 : -1, r = R(end), c = pos.length / 3; pos.push(P.x + T.x * s * r * 0.8, P.y + T.y * s * r * 0.8, P.z + T.z * s * r * 0.8); nor.push(T.x * s, T.y * s, T.z * s); uv.push(0.5, end); const o = end ? seg * w : 0; for (let j = 0; j < rad; j++) idx.push(...(end ? [o + j, o + j + 1, c] : [o + j + 1, o + j, c])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// Flat shape with rounded thickness. pts = [[x,y],...] smooth closed outline.
export function slab(pts, depth = 0.05, bevel = 0.02, smooth = true) {
  const s = new THREE.Shape(); if (smooth) { s.setFromPoints(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], 0)), true, 'catmullrom', 0.5).getPoints(pts.length * 3).map((p) => new THREE.Vector2(p.x, p.y))); } else s.setFromPoints(pts.map((p) => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: smooth ? 2 : 1, curveSegments: 6 }); g.translate(0, 0, -depth / 2); return g;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Matrix3();
const v3 = (a) => (a && a.isVector3 ? a.toArray() : a);
// Draws only the shadow-casting part of a merged mesh into the shadow map (fewer triangles).
export function lean(m) { const g = m.geometry; if (g.userData.shadow) { m.onBeforeShadow = (r, o, c, sc, geo) => { const [a, n] = geo.userData.shadow || [0, Infinity]; geo.setDrawRange(a, n); }; m.onAfterShadow = (r, o, c, sc, geo) => { if (geo.userData.shadow) geo.setDrawRange(0, geo.userData.shadow[2]); }; } return m; }
export class Clay {
  constructor(o = {}) { this.cast = o.cast !== false; this.only = []; this.shy = []; this.pos = []; this.nor = []; this.col = []; this.fx = []; this.idx = []; this.si = []; this.sw = []; this.n = 0; this.stack = [new THREE.Matrix4()]; }
  static matrix(o = {}, out = new THREE.Matrix4()) { if (o.m) return out.copy(o.m); const p = v3(o.p) || [0, 0, 0], s = o.s == null ? 1 : v3(o.s); if (o.q) _q.copy(o.q); else { const r = o.r || [0, 0, 0]; _q.setFromEuler(_e.set(r[0] || 0, r[1] || 0, r[2] || 0, o.order || 'XYZ')); } return out.compose(_p.set(...p), _q, typeof s === 'number' ? _s.setScalar(s) : _s.set(...s)); }
  // Everything added inside fn is placed relative to o ({p,r,s}).
  in(o, fn) { const top = this.stack[this.stack.length - 1]; this.stack.push(new THREE.Matrix4().multiplyMatrices(top, Clay.matrix(o))); try { fn(this); } finally { this.stack.pop(); } return this; }
  add(geo, color = '#ffffff', o = {}) {
    if (!geo) return this;
    const M = _m.multiplyMatrices(this.stack[this.stack.length - 1], Clay.matrix(o, new THREE.Matrix4())); _n.getNormalMatrix(M); const flip = M.determinant() < 0;
    const gp = geo.attributes.position, gn = geo.attributes.normal, gu = geo.attributes.uv, base = this.n, { rough = 0.34, metal = 0, glow: gl = 0, sway = 0, twinkle = null, top = null, bone = 0, dark = 0 } = o;
    let y0 = 0, y1 = 1; if (sway || top || dark) { if (!geo.boundingBox) geo.computeBoundingBox(); y0 = geo.boundingBox.min.y; y1 = geo.boundingBox.max.y; }
    _c.set(color); if (top) _c2.set(top); const cr = _c.r, cg = _c.g, cb = _c.b;
    for (let i = 0; i < gp.count; i++) {
      const lx = gp.getX(i), ly = gp.getY(i), lz = gp.getZ(i), k = (ly - y0) / (y1 - y0 || 1);
      _v.set(lx, ly, lz).applyMatrix4(M); this.pos.push(_v.x, _v.y, _v.z);
      if (typeof bone === 'function') { const w = bone(_v.x, _v.y, _v.z, gu ? gu.getY(i) : 0); this.si.push(w[0][0], w[1] ? w[1][0] : 0, 0, 0); this.sw.push(w[0][1], w[1] ? w[1][1] : 0, 0, 0); } else { this.si.push(bone, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
      _v.set(gn.getX(i), gn.getY(i), gn.getZ(i)).applyMatrix3(_n).normalize(); if (flip) _v.negate(); this.nor.push(_v.x, _v.y, _v.z);
      const d = dark ? 1 - dark * (1 - k) : 1; if (top) this.col.push(lerp(cr, _c2.r, k) * d, lerp(cg, _c2.g, k) * d, lerp(cb, _c2.b, k) * d); else this.col.push(cr * d, cg * d, cb * d);
      this.fx.push(rough, metal, gl, sway ? sway * (1 - k) : twinkle != null ? -(0.01 + Math.abs(twinkle) % 1) : 0);
    }
    const ix = geo.index, cnt = ix ? ix.count : gp.count, at = (i) => base + (ix ? ix.getX(i) : i), to = o.shadowOnly ? this.only : (o.cast == null ? this.cast : o.cast) ? this.idx : this.shy; // shadow casters are kept together, see lean()
    for (let i = 0; i < cnt; i += 3) if (flip) to.push(at(i), at(i + 2), at(i + 1)); else to.push(at(i), at(i + 1), at(i + 2));
    this.n += gp.count; return this;
  }
  geometry(skinned = false) {
    const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    F('position', this.pos, 3); F('normal', this.nor, 3); F('color', this.col, 3); F('aFx', this.fx, 4);
    if (skinned) { g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4)); F('skinWeight', this.sw, 4); }
    const nS = this.shy.length, nM = nS + this.idx.length, all = nS || this.only.length ? this.shy.concat(this.idx, this.only) : this.idx; if (all.length !== this.idx.length) { g.setDrawRange(0, nM); g.userData.shadow = [nS, all.length - nS, nM]; } this.idx = all;
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1)); g.computeBoundingSphere();
    this.pos = this.nor = this.col = this.fx = this.idx = this.si = this.sw = null; return g;
  }
  mesh({ cast = true, receive = true, double = false } = {}) { const m = new THREE.Mesh(this.geometry(), double ? clayMat2 : clayMat); m.castShadow = cast; m.receiveShadow = receive; return lean(m); }
}
// Frees geometries, textures and materials under an object, but leaves the shared cached ones alone.
export function disposeTree(o) { if (!o) return; o.traverse((x) => { if (x.geometry && !x.geometry.userData.shared && !x.isSprite) x.geometry.dispose(); if (x.isInstancedMesh) x.dispose(); if (x.skeleton) x.skeleton.dispose(); const L = x.material ? (Array.isArray(x.material) ? x.material : [x.material]) : []; for (const m of L) if (!m.userData.shared) { if (m.map && !m.map.userData.shared) m.map.dispose(); m.dispose(); } }); if (o.parent) o.parent.remove(o); }

// ---------------------------------------------------------------- textures and sprites
export function canvasTex(w, h, draw, { srgb = true, repeat = false, mip = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); try { draw && draw(g, w, h, c); } catch (_) { /* keep going */ }
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.userData = { canvas: c, ctx: g, redraw(fn) { g.clearRect(0, 0, w, h); fn(g, w, h); t.needsUpdate = true; } }; return t;
}
export const FONT = '900 {px}px ui-rounded, "SF Pro Rounded", "Baloo 2", Nunito, "Arial Rounded MT Bold", system-ui, sans-serif';
export const font = (px) => FONT.replace('{px}', px);
export function textSprite(text = '', o = {}) {
  const { color = '#ffffff', stroke = '#1d1436', size = 0.5, px = 72, pad = 16, bg = null, weight = 0.2, additive = false } = o;
  const m = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: o.depthTest !== false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false }), s = new THREE.Sprite(m);
  s.userData.set = (txt) => {
    txt = String(txt); if (s.userData.text === txt) return; s.userData.text = txt; if (m.map) m.map.dispose();
    const probe = textSprite.ctx || (textSprite.ctx = document.createElement('canvas').getContext('2d')); probe.font = font(px); const w = Math.ceil(probe.measureText(txt).width) + pad * 2 + px * weight, h = Math.ceil(px * 1.25) + pad;
    m.map = canvasTex(w, h, (g) => { if (bg) { g.fillStyle = bg; g.beginPath(); const r = h * 0.42; g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.fill(); } g.font = font(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (stroke) { g.strokeStyle = stroke; g.lineWidth = px * weight; g.strokeText(txt, w / 2, h * 0.54); } g.fillStyle = color; g.fillText(txt, w / 2, h * 0.54); }); m.needsUpdate = true; s.scale.set((size * w) / px, (size * h) / px, 1);
  };
  s.userData.set(text); return s;
}
let _glowTex, _blobMat, _softTex;
const glowTex = () => _glowTex || (_glowTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,255,255,.62)'); r.addColorStop(0.35, 'rgba(255,255,255,.2)'); r.addColorStop(0.7, 'rgba(255,255,255,.045)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }), _glowTex.userData.shared = true, _glowTex);
export function glow(color = '#ffcf87', size = 1, k = 0.7) { const m = new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), s = new THREE.Sprite(m); s.scale.set(size, size, 1); s.renderOrder = 5; return s; }
// Many soft lights in ONE draw call: [{p:[x,y,z], color, size, tw}] tw = twinkle amount 0..1
export function glowField(list, { opacity = 0.7 } = {}) {
  const n = list.length, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3), D = new Float32Array(n * 3);
  list.forEach((o, i) => { P.set(v3(o.p), i * 3); _c.set(o.color || PAL.warm); C.set([_c.r, _c.g, _c.b], i * 3); D.set([o.size || 1, o.tw || 0, (i * 2.399) % TAU], i * 3); });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aD', new THREE.BufferAttribute(D, 3));
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: U.time, uH: { value: 800 }, map: { value: glowTex() }, uO: { value: opacity } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aD; attribute vec3 color; varying vec3 vC; uniform float uTime,uH; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float s=length(modelMatrix[0].xyz); gl_PointSize=min(512.,aD.x*s*projectionMatrix[1][1]*uH*.5/max(.1,-mv.z)); vC=color*(1.-aD.y*(.5+.5*sin(uTime*2.8+aD.z))); }',
    fragmentShader: 'varying vec3 vC; uniform sampler2D map; uniform float uO; void main(){ gl_FragColor=vec4(vC,texture2D(map,gl_PointCoord).a*uO);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4; pts.onBeforeRender = (r) => { m.uniforms.uH.value = r.getDrawingBufferSize(_v2).y; }; return pts;
}
const _v2 = new THREE.Vector2();
export function blob(size = 1, k = 0.55) {
  if (!_softTex) { _softTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(10,4,30,1)'); r.addColorStop(0.45, 'rgba(10,4,30,.72)'); r.addColorStop(0.8, 'rgba(10,4,30,.16)'); r.addColorStop(1, 'rgba(10,4,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); _softTex.userData.shared = true; _blobMat = {}; }
  const m = _blobMat[k] || (_blobMat[k] = new THREE.MeshBasicMaterial({ map: _softTex, transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false })); m.userData.shared = true;
  const b = new THREE.Mesh(cached('blob', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), m); b.scale.set(size, 1, size); b.position.y = 0.012; b.renderOrder = 1; return b;
}

// ---------------------------------------------------------------- particles: one draw call per scene, moved on the GPU
const PMAX = 700, KIND = { confetti: 0, stars: 1, star: 1, smoke: 2, sparks: 3, spark: 3, dots: 4, dust: 2, feather: 5, leaves: 5 };
const pools = new WeakMap(), PARTY = ['#ff6b57', '#38d6a8', '#ffb52e', '#5cc8ff', '#ff8fc7', '#fff1dc'];
function pool(root) {
  let p = pools.get(root); if (p) return p;
  const g = new THREE.BufferGeometry(), A = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(PMAX * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  p = { a: { position: A('position', 3), aV: A('aV', 4), aC: A('aC', 3), aK: A('aK', 4), aG: A('aG', 2) }, i: 0, until: 0, t: 0 }; for (let i = 0; i < PMAX; i++) p.a.aV.setW(i, -99);
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uH: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aV; attribute vec3 aC; attribute vec4 aK; attribute vec2 aG; varying vec3 vC; varying vec4 vD; uniform float uT,uH;
      void main(){ float t=uT-aV.w, k=t/aK.z; vC=aC; vD=vec4(k,aK.x,aK.w,t); if(k<0.||k>=1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
      float d=aG.y; float f=d>.01?(1.-exp(-d*t))/d:t; vec3 p=position+aV.xyz*f; p.y-=aG.x*(d>.01?(t-f)/d:.5*t*t); if(aK.x<.5||aK.x>4.5){ p.x+=sin(t*4.+aK.w*9.)*.06*min(1.,t); p.z+=cos(t*3.+aK.w*7.)*.06*min(1.,t); }
      float s=aK.y; if(aK.x>1.5&&aK.x<2.5){ s*=.5+1.3*sqrt(k); p.y+=s*.42; } else if(aK.x>.5&&aK.x<1.5) s*=min(1.,k*8.)*(1.-k*k); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min(400.,s*projectionMatrix[1][1]*uH*.5/max(.1,-mv.z)); }`,
    fragmentShader: `varying vec3 vC; varying vec4 vD;
      void main(){ vec2 q=gl_PointCoord-.5; q.y=-q.y; float K=vD.y,k=vD.x,a=0.,add=0.; vec3 c=vC; float r=vD.z*6.283+vD.w*(3.+vD.z*5.); mat2 R=mat2(cos(r),-sin(r),sin(r),cos(r));
      if(K<.5){ vec2 p=R*q; float flip=abs(cos(vD.w*(5.+vD.z*6.)+vD.z*9.)); p.y/=.25+.75*flip; a=step(abs(p.x),.2)*step(abs(p.y),.32); c*=.7+.6*flip; a*=1.-smoothstep(.8,1.,k); }
      else if(K<1.5){ vec2 p=(vD.w>0.?R:R)*q; float an=atan(p.x,p.y), l=length(p); float s=cos(floor(.5+an/1.2566)*1.2566-an)*l; a=1.-smoothstep(.26,.29,s+.10*(1.-cos(an*5.))*0.); float w=.5+.5*cos(an*5.); a=1.-smoothstep(.0,.03,l-mix(.2,.46,w*w)); c=mix(c,vec3(1.),.35*(1.-smoothstep(0.,.3,l))); }
      else if(K<2.5){ float l=length(q)*2.; a=(1.-smoothstep(.55,1.,l))*.62*(1.-k)*(1.-k*.3); c*=.8+.5*q.y+.25; }
      else if(K<3.5){ float l=length(q)*2.; float g=pow(max(0.,1.-l),2.5); a=g*(1.-k); add=1.; c=mix(c,vec3(1.),g*.45)*1.35; }
      else if(K<4.5){ float l=length(q)*2.; a=1.-smoothstep(.86,.94,l); c*=.85+.4*(1.-smoothstep(0.,.8,length(q-vec2(-.12,.14))*2.)); a*=1.-smoothstep(.7,1.,k); }
      else { vec2 p=R*q; a=1.-smoothstep(.9,1.,length(vec2(p.x*5.,p.y*2.1))); c*=.8+.4*step(0.,p.x); a*=1.-smoothstep(.8,1.,k); }
      if(a<.01) discard; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add)); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 8; pts.name = 'burst'; p.pts = pts; p.t0 = performance.now();
  pts.onBeforeRender = (r) => { m.uniforms.uT.value = p.now(); m.uniforms.uH.value = r.getDrawingBufferSize(_v2).y; };
  p.now = () => U.time.value; pools.set(root, p); root.add(pts); return p;
}
// burst(root, {at:[x,y,z]|Vector3, color:'#'|[..], n, kind:'confetti'|'stars'|'smoke'|'sparks'|'dots'|'leaves', power, size, life, spread, dir:[x,y,z], gravity})
export function burst(root, o = {}) {
  if (!root) return; const p = pool(root); if (!p.pts.parent) root.add(p.pts);
  const kn = o.kind || 'confetti', K = KIND[kn] == null ? 0 : KIND[kn], at = v3(o.at) || [0, 1, 0], n = Math.min(PMAX / 2, Math.round(o.n || 24)), cols = o.color ? (Array.isArray(o.color) ? o.color : [o.color]) : K === 2 ? ['#cfc6e6', '#a99cc9'] : K === 3 ? ['#ffd27a', '#ff9f4a'] : PARTY;
  const D = [[3.4, 0.17, 1.7, 5, 1.7], [2.6, 0.32, 0.9, 1.5, 1.6], [0.9, 0.62, 1.1, -0.7, 1.4], [3.8, 0.24, 0.6, 5, 1.2], [2.8, 0.13, 0.9, 6, 0.8], [1.6, 0.2, 2.2, 1.6, 1.8]][K], pw = (o.power == null ? 1 : o.power) * D[0], sz = o.size || D[1], life = o.life || D[2], gr = o.gravity == null ? D[3] : o.gravity, sp = o.spread || 0.12, dir = v3(o.dir);
  const now = p.now(), i0 = p.i; let wrap = false;
  for (let j = 0; j < n; j++) {
    const i = p.i; p.i = (p.i + 1) % PMAX; if (!p.i) wrap = true; const u = Math.random() * 2 - 1, th = Math.random() * TAU, s = Math.sqrt(1 - u * u), v = pw * (0.45 + 0.75 * Math.random()); let x = s * Math.cos(th) * v, y = u * v, z = s * Math.sin(th) * v;
    if (dir) { x = x * 0.4 + dir[0] * v; y = y * 0.4 + dir[1] * v; z = z * 0.4 + dir[2] * v; } else if (K !== 3 && K !== 1) y = Math.abs(y) * 1.1 + pw * 0.25;
    p.a.position.setXYZ(i, at[0] + (Math.random() - 0.5) * sp * 2, at[1] + (Math.random() - 0.5) * sp * 2, at[2] + (Math.random() - 0.5) * sp * 2); p.a.aV.setXYZW(i, x, y, z, now + (o.stagger ? Math.random() * o.stagger : 0));
    _c.set(cols[(Math.random() * cols.length) | 0]); p.a.aC.setXYZ(i, _c.r, _c.g, _c.b); p.a.aK.setXYZW(i, K, sz * (0.7 + 0.6 * Math.random()), life * (0.7 + 0.5 * Math.random()), Math.random()); p.a.aG.setXY(i, gr, D[4]);
  }
  for (const a of Object.values(p.a)) { const z = a.itemSize; if (a.updateRanges.length > 60) { a.clearUpdateRanges(); a.addUpdateRange(0, PMAX * z); } else if (wrap) { a.addUpdateRange(i0 * z, (PMAX - i0) * z); if (p.i) a.addUpdateRange(0, p.i * z); } else a.addUpdateRange(i0 * z, n * z); a.needsUpdate = true; } // ranges add up until the next frame uploads them
}

// ---------------------------------------------------------------- props
export function lantern(o = {}) { // red paper lantern hanging from y=0, about 0.75 tall
  const { size = 1, color = '#d81616', string = 0.25 } = o, k = `lan${color}${string}`;
  const g = cached(k, () => { const c = new Clay(), y = -string - 0.26; c.add(cyl(0.008, 0.008, string + 0.05, 5), '#7a3a1c', { p: [0, -string / 2, 0] });
    c.add(lathe([[0.001, -0.2], [0.13, -0.2], [0.24, -0.12], [0.285, 0], [0.24, 0.12], [0.13, 0.2], [0.001, 0.2]], 20), color, { p: [0, y, 0], glow: 0.62, rough: 0.5, top: '#ff4a1c' });
    for (let i = 0; i < 10; i++) c.add(ring(0.205, 0.009, 14, Math.PI, 5), '#ffb52e', { p: [0, y, 0], r: [0, (i / 10) * TAU, Math.PI / 2], s: [1, 1.41, 1], order: 'YXZ', glow: 0.35 });
    c.add(cyl(0.12, 0.14, 0.05, 14), PAL.gold, { p: [0, y + 0.21, 0], metal: 0.7, rough: 0.25 }); c.add(cyl(0.14, 0.12, 0.05, 14), PAL.gold, { p: [0, y - 0.21, 0], metal: 0.7, rough: 0.25 });
    c.add(cyl(0.035, 0.06, 0.22, 8), '#ffb52e', { p: [0, y - 0.35, 0], sway: 0.03 }); return c.geometry(); });
  const G = new THREE.Group(), m = new THREE.Mesh(g, clayMat); m.castShadow = true; G.add(m); const s = glow('#ff5a2e', 1.5, 0.5); s.position.y = -string - 0.26; G.add(s); G.scale.setScalar(size); G.userData.lit = m; return G;
}
// Wire with bulbs along the given points. {droop, every, colors}
export function fairyLights(points = [], o = {}) {
  const G = new THREE.Group(), P = points.map((p) => new THREE.Vector3(...v3(p))); if (P.length < 2) return G;
  const { droop = 0.18, every = 0.32, colors = ['#ffcf87', '#ff6b57', '#38d6a8', '#5cc8ff', '#ffb52e'], bulb = 0.035, wire = '#2a1f4a', size = 0.42 } = o, c = new Clay(), field = []; let n = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], L = a.distanceTo(b), at = (k) => a.clone().lerp(b, k).setY(lerp(a.y, b.y, k) - Math.sin(Math.PI * k) * droop * Math.min(1.6, L / 2)), pts = []; for (let k = 0; k <= 8; k++) pts.push(at(k / 8));
    c.add(tube(pts, 0.008, 10, 4), wire); const m = Math.max(1, Math.round(L / every));
    for (let k = 0; k < m; k++) { const p = at((k + 0.5) / m), col = colors[n % colors.length]; p.y -= bulb * 1.3; c.add(ball(8), col, { p, s: [bulb, bulb * 1.35, bulb], glow: 2.4, twinkle: (n * 0.37) % 1 }); field.push({ p, color: col, size, tw: 0.6 }); n++; }
  }
  G.add(c.mesh({ cast: false, receive: false }), glowField(field, { opacity: 0.55 })); return G;
}

// ---------------------------------------------------------------- characters
// Bones: 0 root, 1 body, 2 head, 3/4 left arm, 5/6 right arm (left = the toy's own left, +x), 7/8 legs, 9/10 tail, 11 flop (ears, comb, crest)
const BONES = [[0, 0, 0, -1], [0, 0.17, 0, 0], [0, 0.45, 0, 1], [0.165, 0.415, 0.01, 1], [0.165, 0.3, 0.01, 3], [-0.165, 0.415, 0.01, 1], [-0.165, 0.3, 0.01, 5], [0.085, 0.16, 0, 0], [-0.085, 0.16, 0, 0], [0, 0.2, -0.13, 1], [0, 0.22, -0.34, 9], [0, 0.86, 0, 2]];
const HC = [0, 0.7, 0.02]; // head centre
const armW = (up, lo) => (x, y) => { const k = clamp((0.36 - y) / 0.12); return [[lo, k], [up, 1 - k]]; };
const tailW = (x, y, z, v) => { const k = clamp((v - 0.25) / 0.4); return [[10, k], [9, 1 - k]]; };

// Shared build pieces. S = character spec.
const puffG = (u) => Math.exp(-(((u + 0.42) / 0.42) ** 2)); // people have cheeks: the lower half of the head is a little fuller
function headZ(S, x, y) { const [rx, ry, rz] = S.head, u = y / ry, g = puffG(u), kx = 1 + S.puff * g, kz = 1 + S.puff * 0.55 * g; return rz * kz * Math.sqrt(Math.max(0.0004, 1 - (x / (rx * kx)) ** 2 - u * u)); }
function onHead(S, x, y, lift = 0) { if (S.puff) { const e = 0.004, z = headZ(S, x, y), n = new THREE.Vector3(-(headZ(S, x + e, y) - headZ(S, x - e, y)) / (2 * e), -(headZ(S, x, y + e) - headZ(S, x, y - e)) / (2 * e), 1).normalize(); return { p: [HC[0] + x + n.x * lift, HC[1] + y + n.y * lift, HC[2] + z + n.z * lift], q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n) }; } const [rx, ry, rz] = S.head, z = rz * Math.sqrt(Math.max(0.02, 1 - (x / rx) ** 2 - (y / ry) ** 2)), n = new THREE.Vector3(x / rx ** 2, y / ry ** 2, z / rz ** 2).normalize(); return { p: [HC[0] + x + n.x * lift, HC[1] + y + n.y * lift, HC[2] + z + n.z * lift], q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n) }; }
const smoothPts = (pts, n) => new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(n).map((p) => [p.x, p.y]);
function torso(c, S) { const b = S.belly; c.add(lathe(smoothPts([[0.001, 0.1], [0.11, 0.105], [0.175, 0.15], [0.2, 0.225], [0.19, 0.31], [0.15, 0.4], [0.11, 0.47], [0.001, 0.52]], 12), 24), shade(S.body, -0.05), { bone: 1, top: S.body, s: S.fat || 1 }); if (b) c.add(ball(24), b, { p: [0, 0.256, 0.108], s: [0.13, 0.146, 0.13], bone: 1 }); }
function arms(c, S, o = {}) { const col = S.arm || S.body, hand = S.hand || shade(S.body, -0.12), r = o.r || 0.05; for (const s of [1, -1]) { const w = s > 0 ? armW(3, 4) : armW(5, 6); c.add(cap(r, 0.17, 10, 6), col, { p: [s * 0.165, 0.32, 0.01], bone: w }); c.add(ball(14), hand, { p: [s * 0.165, 0.205, 0.012], s: [r * 1.32, r * 1.42, r * 1.32], bone: s > 0 ? 4 : 6 }); c.add(ball(8), hand, { p: [s * 0.165 - s * r * 0.4, 0.215, 0.012 + r * 1.25], s: r * 0.55, bone: s > 0 ? 4 : 6 }); } }
function wings(c, S, tip) { for (const s of [1, -1]) { const w = s > 0 ? armW(3, 4) : armW(5, 6); c.add(ball(14), S.arm || S.body, { p: [s * 0.175, 0.305, 0], s: [0.05, 0.15, 0.1], bone: w }); for (let i = 0; i < 3; i++) c.add(ball(10), tip || shade(S.body, -0.1), { p: [s * 0.18, 0.19 - i * 0.012, 0.045 - i * 0.05], r: [0.25 - i * 0.28, 0, 0], s: [0.036, 0.085, 0.036], bone: s > 0 ? 4 : 6 }); } }
function paws(c, S, o = {}) { const col = S.leg || S.body, f = S.foot || shade(S.body, -0.1); for (const s of [1, -1]) { const bone = s > 0 ? 7 : 8; c.add(cap(0.062, 0.05, 10), col, { p: [s * 0.088, 0.115, 0], bone }); c.add(ball(14), f, { p: [s * 0.095, 0.045, 0.035], s: [0.075, 0.048, 0.1], bone }); if (o.pads !== false) for (let i = -1; i <= 1; i++) c.add(ball(6), shade(f, 0.12), { p: [s * 0.095 + i * 0.036, 0.04, 0.118 - Math.abs(i) * 0.012], s: 0.02, bone }); } }
function claws(c, col) { for (const s of [1, -1]) { const bone = s > 0 ? 7 : 8; c.add(cyl(0.02, 0.02, 0.14, 8), col, { p: [s * 0.08, 0.09, 0], bone }); for (let i = -1; i <= 1; i++) c.add(cap(0.02, 0.075, 8), col, { p: [s * 0.08 + i * 0.038, 0.022, 0.045 - Math.abs(i) * 0.008], r: [Math.PI / 2, 0, -i * 0.42], order: 'ZXY', bone }); c.add(cap(0.018, 0.035, 7), col, { p: [s * 0.08, 0.02, -0.035], r: [Math.PI / 2, 0, 0], bone }); } }
const headBall = (c, S, seg = 30) => c.add(ball(seg), shade(S.body, -0.03), { p: HC, s: S.head, bone: 2, top: shade(S.body, 0.03) });
const ear = (c, S, x, y, r, col, inner, o = {}) => { for (const s of [1, -1]) { c.add(ball(14), col, { p: [s * x, HC[1] + y, o.z || 0], r: [0, s * 0.35, 0], s: [r, r, r * 0.5], bone: 2 }); if (inner) c.add(ball(12), inner, { p: [s * x * 1.01, HC[1] + y, (o.z || 0) + r * 0.24], r: [0, s * 0.3, 0], s: [r * 0.66, r * 0.66, r * 0.36], bone: 2 }); } };
const stripe = (c, S, col, rx, rz, arc, t = 0.05, o = {}) => c.add(ring(1, t, 18, arc, 6), col, { p: HC, s: S.head.map((v) => v * (o.k || 0.985)), r: [rx, o.ry || 0, rz], order: 'YXZ', bone: 2 });

const CRITTER_SPECS = {
  otter: { body: CRITTERS.otter.color, belly: '#f2d9b0', head: [0.315, 0.255, 0.27], hand: '#6e4526', foot: '#6e4526', eye: { x: 0.125, y: 0.03, r: 0.072, iris: '#5a3a1c' }, lid: 0.16, brow: '#4f3018', mouth: { y: 0.598, z: 0.352, w: 0.05 },
    build(c, S) {
      headBall(c, S); torso(c, S); arms(c, S); paws(c, S);
      c.add(ball(22), '#f7e3bf', { p: [0, 0.625, 0.18], s: [0.2, 0.125, 0.145], bone: 2 }); for (const s of [1, -1]) c.add(ball(16), '#fbeccc', { p: [s * 0.062, 0.628, 0.275], s: [0.082, 0.066, 0.064], bone: 2 });
      c.add(ball(14), '#2b1a14', { p: [0, 0.682, 0.327], s: [0.058, 0.04, 0.036], bone: 2, rough: 0.12 });
      ear(c, S, 0.272, 0.115, 0.066, S.body, '#d79a86'); for (const s of [1, -1]) for (let i = 0; i < 3; i++) c.add(cap(0.0045, 0.12, 5), '#fff6e0', { p: [s * 0.175, 0.632 - i * 0.022, 0.29 - i * 0.004], r: [0, s * 0.5, s * (Math.PI / 2 - 0.12 + i * 0.16)], order: 'YXZ', bone: 2 });
      c.add(tube([[0, 0.19, -0.12], [0, 0.12, -0.26], [0, 0.1, -0.42], [0, 0.17, -0.58]], [0.1, 0.085, 0.06, 0.03], 16, 10, 0.75), S.body, { bone: tailW });
      // Sunglasses pushed up, mango frames
      const a = CRITTERS.otter.accent; for (const s of [1, -1]) { c.add(ball(12), a, { p: [s * 0.108, 0.892, 0.178], r: [-0.72, s * 0.12, 0], s: [0.102, 0.078, 0.028], bone: 2, rough: 0.2 }); c.add(ball(14), '#2a1140', { p: [s * 0.108, 0.904, 0.188], r: [-0.72, s * 0.12, 0], s: [0.084, 0.06, 0.028], bone: 2, rough: 0.04, metal: 0.35, top: '#7a3fc0' }); c.add(cap(0.014, 0.2, 6), a, { p: [s * 0.226, 0.862, 0.07], r: [1.22, s * -0.22, 0], bone: 2 }); }
      c.add(cap(0.015, 0.05, 6), a, { p: [0, 0.9, 0.196], r: [0, 0, Math.PI / 2], bone: 2 });
    } },
  cat: { body: CRITTERS.cat.color, belly: '#fff0dc', head: [0.31, 0.25, 0.265], hand: '#fff0dc', foot: '#fff0dc', eye: { x: 0.122, y: 0.028, r: 0.078, iris: '#2fc76b', slit: 0.62 }, lid: 0.34, tilt: 0.1, brow: '#a85a14', mouth: { y: 0.607, z: 0.3, w: 0.042 },
    build(c, S) {
      const st = '#c9661a'; headBall(c, S); torso(c, S); arms(c, S); paws(c, S);
      for (const s of [1, -1]) c.add(ball(16), '#fff4e4', { p: [s * 0.052, 0.622, 0.247], s: [0.07, 0.054, 0.056], bone: 2 }); c.add(ball(10), '#ff8a86', { p: [0, 0.658, 0.3], s: [0.03, 0.022, 0.02], bone: 2, rough: 0.2 });
      const E = slab([[-0.115, -0.03], [-0.075, 0.075], [0, 0.2], [0.03, 0.2], [0.085, 0.075], [0.115, -0.03], [0, -0.06]], 0.05, 0.018), T = slab([[-0.115, -0.03], [-0.088, 0.07], [-0.045, 0.125], [0.05, 0.105], [0.088, 0.06], [0.115, -0.03], [0, -0.06]], 0.05, 0.018), I = slab([[-0.06, 0], [-0.035, 0.06], [0, 0.13], [0.02, 0.13], [0.05, 0.06], [0.06, 0], [0, -0.02]], 0.02, 0.012);
      c.add(E, S.body, { p: [-0.185, 0.885, 0.02], r: [-0.12, -0.2, 0.36], bone: 2 }); c.add(I, '#ffb0a0', { p: [-0.187, 0.89, 0.052], r: [-0.12, -0.2, 0.36], bone: 2 });
      c.add(T, S.body, { p: [0.185, 0.885, 0.02], r: [-0.12, 0.2, -0.36], bone: 2 }); c.add(I, '#ffb0a0', { p: [0.183, 0.886, 0.05], r: [-0.12, 0.2, -0.36], s: [1, 0.62, 1], bone: 2 });
      for (const [rz, a] of [[-0.17, 0.62], [0, 0.82], [0.17, 0.62]]) stripe(c, S, st, 0, 0, a, 0.045, { ry: Math.PI / 2 + rz * 1.7 });
      for (const s of [1, -1]) for (let i = 0; i < 2; i++) c.add(cap(0.017, 0.07, 7), st, { p: [s * (0.284 - i * 0.006), 0.7 - i * 0.062, 0.105 + i * 0.01], r: [0, s * 1.12, s * (Math.PI / 2 - 0.22 + i * 0.12)], order: 'YXZ', bone: 2 });
      for (const s of [1, -1]) for (let i = 0; i < 2; i++) c.add(cap(0.004, 0.13, 5), '#ffffff', { p: [s * 0.17, 0.634 - i * 0.024, 0.264], r: [0, s * 0.5, s * (Math.PI / 2 - 0.08 + i * 0.2)], order: 'YXZ', bone: 2 });
      c.add(tube([[0, 0.2, -0.13], [0, 0.17, -0.3], [0.03, 0.27, -0.44], [0.08, 0.45, -0.46], [0.06, 0.58, -0.38]], [0.046, 0.046, 0.045, 0.043, 0.036], 20, 9), S.body, { bone: tailW }); c.add(ball(12), st, { p: [0.062, 0.575, -0.383], s: [0.05, 0.062, 0.05], bone: 10 });
      const a = CRITTERS.cat.accent; c.add(ring(0.145, 0.032, 24), a, { p: [0, 0.462, 0.015], r: [Math.PI / 2 + 0.1, 0, 0], bone: 1, rough: 0.25 }); c.add(ball(16), PAL.gold, { p: [0, 0.415, 0.178], s: 0.05, bone: 1, metal: 0.75, rough: 0.2 }); c.add(cap(0.007, 0.045, 5), '#5a3a08', { p: [0, 0.4, 0.224], r: [0, 0, Math.PI / 2], bone: 1 });
    } },
  mynah: { body: '#54465e', belly: '#8d7c96', head: [0.285, 0.255, 0.262], eye: { x: 0.122, y: 0.028, r: 0.074, iris: '#ffb703' }, lid: 0.3, tilt: -0.16, brow: '#1c1424', beak: { y: 0.645, z: 0.27, w: 0.066, h: 0.036, l: 0.15, col: '#ffb703' },
    build(c, S) {
      const a = CRITTERS.mynah.accent; headBall(c, S); torso(c, S); wings(c, S, '#ffffff'); claws(c, '#ffb01f');
      for (const s of [1, -1]) { const e = onHead(S, s * 0.128, 0.02, -0.03); c.add(ball(16), a, { p: e.p, q: e.q, s: [0.118, 0.1, 0.042], bone: 2, rough: 0.28 }); } // yellow eye patch
      c.add(cap(0.05, 0.1, 12, 2), a, { p: [0, 0.662, 0.33], r: [Math.PI / 2 + 0.2, 0, 0], s: [1.25, 1, 0.82], bone: 2, rough: 0.25 }); c.add(ball(12), a, { p: [0, 0.642, 0.42], s: [0.045, 0.034, 0.045], bone: 2, rough: 0.25 });
      for (let i = 0; i < 5; i++) c.add(tube([[0, 0.885 + i * 0.012, 0.19 - i * 0.045], [0, 0.98 + i * 0.022, 0.21 - i * 0.055], [0, 1.045 + i * 0.02 - Math.abs(i - 1.5) * 0.018, 0.245 - i * 0.078]], [0.04, 0.03, 0.008], 6, 7), i % 2 ? '#3a2f42' : '#2a2132', { bone: 11 }); // spiky quiff
      for (let i = -1; i <= 1; i++) c.in({ p: [i * 0.03, 0.2, -0.13], r: [-0.62, Math.PI + i * -0.34, 0], order: 'YXZ' }, () => { c.add(ball(12), i ? '#3a2f42' : '#2f2637', { p: [0, 0, 0.14], s: [0.052, 0.022, 0.16], bone: 9 }); c.add(ball(10), '#ffffff', { p: [0, 0, 0.255], s: [0.046, 0.024, 0.055], bone: 9 }); });
      // Fat gold chain
      for (let i = 0; i < 15; i++) { const t = (i / 15) * TAU, z = Math.cos(t), x = Math.sin(t); c.add(ring(0.03, 0.013, 10, TAU, 6), PAL.gold, { p: [x * 0.168, 0.43 - (z > 0 ? z * z * 0.07 : 0), 0.02 + z * 0.162], r: [i % 2 ? 1.2 : 0.2, t + Math.PI / 2, 0], order: 'YXZ', bone: 1, metal: 0.85, rough: 0.18, glow: 0.12 }); } c.add(cyl(0.05, 0.05, 0.022, 18), PAL.gold, { p: [0, 0.315, 0.225], r: [Math.PI / 2 - 0.15, 0, 0], bone: 1, metal: 0.85, rough: 0.18, glow: 0.12 }); c.add(cyl(0.032, 0.032, 0.03, 14), '#ffe58a', { p: [0, 0.315, 0.227], r: [Math.PI / 2 - 0.15, 0, 0], bone: 1, metal: 0.6, rough: 0.2, glow: 0.2 });
    } },
  hornbill: { body: CRITTERS.hornbill.color, belly: '#fff6e6', head: [0.265, 0.245, 0.25], eye: { x: 0.136, y: 0.035, r: 0.072, iris: '#c2321e' }, lid: 0.32, tilt: 0.06, brow: '#10161f', beak: { y: 0.6, z: 0.25, w: 0.078, h: 0.05, l: 0.27, col: '#ffd56a', droop: 0.1 },
    build(c, S) {
      headBall(c, S); torso(c, S); wings(c, S, '#1b2432'); claws(c, '#5c6a7e');
      for (const s of [1, -1]) { const e = onHead(S, s * 0.138, 0.02, -0.028); c.add(ball(16), '#e9f1f7', { p: e.p, q: e.q, s: [0.102, 0.1, 0.036], bone: 2 }); }
      // Huge curved beak with a casque on top: the silhouette
      c.add(tube([[0, 0.675, 0.17], [0, 0.69, 0.33], [0, 0.655, 0.47], [0, 0.56, 0.575]], [0.1, 0.092, 0.066, 0.018], 16, 12, 0.92), '#ff9d1f', { bone: 2, rough: 0.2, top: '#ffd24a' });
      c.add(tube([[0, 0.83, 0.12], [0, 0.875, 0.25], [0, 0.845, 0.37], [0, 0.775, 0.42]], [0.075, 0.085, 0.066, 0.03], 14, 12, 0.7), '#ffb21f', { bone: 2, rough: 0.2, top: '#ffe27a' }); c.add(ball(12), '#2a1c16', { p: [0, 0.89, 0.335], s: [0.034, 0.024, 0.052], r: [0.5, 0, 0], bone: 2 });
      c.add(tube([[0, 0.9, -0.05], [0, 0.96, -0.16], [0, 0.95, -0.26]], [0.05, 0.036, 0.01], 8, 8), '#1b2432', { bone: 11 });
      for (let i = -1; i <= 1; i++) c.in({ p: [i * 0.03, 0.2, -0.13], r: [-0.55, Math.PI + i * -0.3, 0], order: 'YXZ' }, () => c.add(ball(12), i ? '#ffffff' : '#1b2432', { p: [0, 0, 0.17], s: [0.056, 0.024, 0.2], bone: 9 }));
      // Condo look: orange jumper knotted round the shoulders
      const a = CRITTERS.hornbill.accent; c.add(ring(0.15, 0.05, 24, TAU, 10), a, { p: [0, 0.44, 0.0], r: [Math.PI / 2 + 0.16, 0, 0], s: [1.08, 1, 0.9], bone: 1, rough: 0.6 }); c.add(ball(12), shade(a, -0.05), { p: [0, 0.39, 0.175], s: [0.05, 0.045, 0.045], bone: 1, rough: 0.6 }); for (const s of [1, -1]) c.add(tube([[s * 0.01, 0.385, 0.185], [s * 0.05, 0.31, 0.215], [s * 0.07, 0.215, 0.215]], [0.032, 0.04, 0.046], 8, 8), a, { bone: 1, rough: 0.6 });
    } },
  macaque: { body: CRITTERS.macaque.color, belly: '#f0dcbc', head: [0.29, 0.25, 0.255], hand: '#e8a58c', foot: '#e8a58c', eye: { x: 0.092, y: 0.028, r: 0.068, iris: '#8a4b16' }, lid: 0.22, tilt: 0.12, brow: '#7a5533', lidCol: '#eaa88f', mouth: { y: 0.572, z: 0.285, w: 0.068 },
    build(c, S) {
      const skin = '#f3b59d'; headBall(c, S); torso(c, S); arms(c, S); paws(c, S);
      for (const s of [1, -1]) c.add(ball(18), skin, { p: [s * 0.083, 0.735, 0.19], s: [0.118, 0.115, 0.082], bone: 2 }); c.add(ball(20), shade(skin, 0.03), { p: [0, 0.615, 0.2], s: [0.15, 0.1, 0.115], bone: 2 }); for (const s of [1, -1]) c.add(ball(6), '#7a3b2c', { p: [s * 0.017, 0.663, 0.305], s: [0.01, 0.013, 0.008], bone: 2 });
      ear(c, S, 0.315, 0.0, 0.092, skin, '#ff9a90', { z: -0.01 });
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) c.add(ball(12), shade(S.body, 0.1 - i * 0.03), { p: [s * (0.235 - i * 0.03), 0.6 - i * 0.035, 0.1 - i * 0.045], r: [0, 0, s * (0.75 - i * 0.12)], s: [0.055, 0.1, 0.075], bone: 2 });
      c.add(tube([[0, 0.18, -0.13], [0.03, 0.12, -0.3], [0.08, 0.28, -0.46], [0.02, 0.5, -0.48], [-0.09, 0.56, -0.42], [-0.12, 0.46, -0.4], [-0.05, 0.42, -0.42]], [0.034, 0.032, 0.03, 0.03, 0.03, 0.028, 0.024], 28, 8), shade(S.body, -0.06), { bone: tailW });
      // Red cap, brim to the side
      const a = '#f2304c'; c.add(new THREE.SphereGeometry(1, 26, 10, 0, TAU, 0, Math.PI * 0.46), a, { p: [0, 0.755, 0.0], s: [0.292, 0.235, 0.272], r: [-0.16, 0, 0], bone: 2, rough: 0.5 }); c.add(ring(0.283, 0.018, 28), shade(a, -0.1), { p: [0, 0.782, 0.0], r: [Math.PI / 2 - 0.16, 0, 0], s: [1, 0.93, 1], bone: 2, rough: 0.5 }); c.in({ p: [0, 0.79, 0], r: [0, 0.62, 0] }, () => c.add(ball(18), shade(a, -0.06), { p: [0, 0.028, 0.34], r: [0.16, 0, 0], s: [0.19, 0.024, 0.17], bone: 2, rough: 0.42 })); c.add(ball(10), '#ffd23f', { p: [0, 0.99, -0.045], s: [0.032, 0.02, 0.032], bone: 2 });
      
    } },
  chicken: { body: CRITTERS.chicken.color, belly: '#ffd08a', head: [0.27, 0.255, 0.25], eye: { x: 0.125, y: 0.03, r: 0.078, iris: '#ff9d1a' }, lid: 0.12, brow: '#7a2410', beak: { y: 0.642, z: 0.245, w: 0.056, h: 0.036, l: 0.12, col: '#ffc62e' },
    build(c, S) {
      const gold = '#ffa92e'; c.add(ball(30), '#f6822a', { p: HC, s: S.head, bone: 2, top: '#ffb436' }); torso(c, S); wings(c, { ...S, arm: '#c43c1c' }, '#1f7a5c'); claws(c, '#ffc02e');
      for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU; c.add(ball(9), i % 2 ? gold : '#ffc84a', { p: [Math.sin(t) * 0.15, 0.44, 0.01 + Math.cos(t) * 0.14], r: [-Math.cos(t) * 0.45, 0, Math.sin(t) * 0.45], s: [0.055, 0.1, 0.05], bone: 1 }); } // neck feathers
      c.add(cap(0.045, 0.07, 12, 2), '#ffc62e', { p: [0, 0.662, 0.3], r: [Math.PI / 2 + 0.28, 0, 0], s: [1.15, 1, 0.85], bone: 2, rough: 0.22 });
      const R = '#ee1c2e'; for (const [z, y, r] of [[0.15, 0.94, 0.062], [0.05, 1.0, 0.08], [-0.065, 0.99, 0.076], [-0.165, 0.93, 0.056]]) c.add(ball(14), R, { p: [0, y, z], s: [r * 0.62, r * 1.15, r], bone: 11, rough: 0.28 }); c.add(ball(14), R, { p: [0, 0.915, -0.01], s: [0.045, 0.07, 0.19], bone: 11, rough: 0.28 });
      for (const s of [1, -1]) c.add(ball(12), R, { p: [s * 0.034, 0.54, 0.262], s: [0.034, 0.062, 0.03], bone: 2, rough: 0.28 });
      for (const [i, col] of [[-2, '#15604a'], [-1, '#1f9a72'], [0, '#0f4a4a'], [1, '#2bb583'], [2, '#15604a']]) c.add(tube([[i * 0.018, 0.24, -0.13], [i * 0.05, 0.44 + (2 - Math.abs(i)) * 0.03, -0.27], [i * 0.075, 0.5 + (2 - Math.abs(i)) * 0.04, -0.42], [i * 0.09, 0.33 + (2 - Math.abs(i)) * 0.05, -0.54]], [0.045, 0.05, 0.044, 0.01], 12, 7, 0.6), col, { bone: tailW, rough: 0.22 });
      // Green slippers
      const a = '#4fd06b'; for (const s of [1, -1]) { const bone = s > 0 ? 7 : 8; c.add(ball(16), a, { p: [s * 0.088, 0.012, 0.038], s: [0.078, 0.022, 0.125], bone, rough: 0.5 }); for (const q of [1, -1]) c.add(tube([[s * 0.088, 0.045, 0.105], [s * 0.088 + q * 0.04, 0.06, 0.05], [s * 0.088 + q * 0.066, 0.02, 0.0]], 0.013, 8, 6), '#ffffff', { bone }); }
    } },
  lizard: { body: CRITTERS.lizard.color, belly: '#e9dd9a', head: [0.255, 0.215, 0.25], hand: '#4f6838', foot: '#4f6838', eye: { x: 0.142, y: 0.105, r: 0.08, iris: '#ffc21f', slit: 0.42 }, lid: 0.26, tilt: 0.05, brow: '#394c26', lidCol: '#5c7840', mouth: { y: 0.6, z: 0.47, w: 0.09, wide: 1 },
    build(c, S) {
      const dk = '#3e5429', yl = '#e8d85a'; headBall(c, S); torso(c, S); arms(c, S); paws(c, S);
      c.add(ball(20), S.body, { p: [0, 0.648, 0.3], s: [0.175, 0.105, 0.21], bone: 2, top: shade(S.body, 0.05) }); c.add(ball(16), '#dfd592', { p: [0, 0.605, 0.27], s: [0.172, 0.082, 0.215], bone: 2 }); for (const s of [1, -1]) c.add(ball(7), '#26331a', { p: [s * 0.05, 0.72, 0.462], s: [0.014, 0.012, 0.014], bone: 2 });
      for (const s of [1, -1]) c.add(ball(16), S.body, { p: [s * 0.142, 0.8, 0.13], s: [0.1, 0.095, 0.1], bone: 2 }); // eye bumps
      const spots = [[0, 0.2, -0.05], [0.1, 0.17, -0.1], [-0.1, 0.17, -0.1], [0.19, 0.06, -0.12], [-0.19, 0.06, -0.12], [0.05, 0.13, -0.18], [-0.07, 0.1, -0.2], [0.13, 0.03, -0.2], [-0.13, 0.03, -0.2]]; for (const [x, y, z] of spots) { const n = new THREE.Vector3(x / S.head[0] ** 2, y / S.head[1] ** 2, z / S.head[2] ** 2).normalize(), k = 1 / Math.sqrt((x / S.head[0]) ** 2 + (y / S.head[1]) ** 2 + (z / S.head[2]) ** 2); c.add(ball(10), yl, { p: [x * k, HC[1] + y * k, HC[2] + z * k], q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), s: [0.04, 0.034, 0.012], bone: 2 }); }
      for (const [x, y, z] of [[0.17, 0.33, -0.05], [-0.17, 0.33, -0.05], [0.1, 0.38, -0.12], [-0.1, 0.38, -0.12], [0, 0.32, -0.19], [0.17, 0.22, -0.09], [-0.17, 0.22, -0.09]]) c.add(ball(9), yl, { p: [x, y, z], s: 0.028, bone: 1 });
      c.add(tube([[0, 0.2, -0.1], [0, 0.09, -0.27], [0.05, 0.07, -0.5], [0.16, 0.1, -0.68], [0.3, 0.13, -0.72]], [0.115, 0.088, 0.062, 0.036, 0.01], 22, 10), S.body, { bone: tailW }); for (const [z, y, r, x] of [[-0.3, 0.085, 0.086, 0.005], [-0.43, 0.07, 0.071, 0.03], [-0.56, 0.078, 0.054, 0.085]]) c.add(ring(r, 0.012, 14), yl, { p: [x, y, z], r: [0.1, z < -0.5 ? -0.75 : z < -0.4 ? -0.3 : 0, 0], bone: z < -0.4 ? 10 : 9 });
      // Purple striped towel round the neck
      const a = CRITTERS.lizard.accent; c.add(ring(0.14, 0.05, 24, TAU, 10), a, { p: [0, 0.455, 0.0], r: [Math.PI / 2 + 0.22, 0, 0], s: [1.12, 1.05, 0.85], bone: 1, rough: 0.75 }); for (const s of [1, -1]) { const y = s > 0 ? 0 : 0.04; c.add(roundBox(0.085, 0.24, 0.035, 0.016), a, { p: [s * 0.09, 0.3 + y, 0.188], r: [-0.08, s * 0.2, 0], bone: 1, rough: 0.75 }); for (const q of [0, 0.03]) c.add(roundBox(0.088, 0.013, 0.038, 0.005), '#ffffff', { p: [s * 0.09, 0.21 + y + q, 0.197], r: [-0.08, s * 0.2, 0], bone: 1, rough: 0.75 }); }
    }, extra(c, face) { if (face === 'normal' || face === 'joy') { c.add(tube([[0, 0.585, 0.46], [0, 0.565, 0.56], [0, 0.585, 0.61]], [0.02, 0.017, 0.014], 8, 6, 0.6), '#c23b8a', { bone: 2 }); for (const s of [1, -1]) c.add(tube([[0, 0.585, 0.61], [s * 0.02, 0.6, 0.64], [s * 0.035, 0.625, 0.655]], [0.012, 0.01, 0.004], 6, 5), '#c23b8a', { bone: 2 }); } } },
  pangolin: { body: CRITTERS.pangolin.color, belly: '#f2d3b4', head: [0.27, 0.24, 0.26], hand: '#e8bd98', foot: '#7e5239', arm: '#c99874', eye: { x: 0.118, y: -0.005, r: 0.074, iris: '#3a2418' }, lid: 0.1, tilt: -0.18, brow: '#6b412a', lidCol: '#dcae8a', mouth: { y: 0.568, z: 0.4, w: 0.034 },
    build(c, S) {
      const skin = '#eec7a4', sc = [shade(S.body, -0.07), S.body, shade(S.body, 0.07)]; c.add(ball(28), skin, { p: HC, s: S.head, bone: 2 }); torso(c, S); arms(c, S); paws(c, S);
      c.add(tube([[0, 0.655, 0.2], [0, 0.635, 0.33], [0, 0.612, 0.43]], [0.125, 0.078, 0.046], 10, 14), skin, { bone: 2 }); c.add(ball(12), '#3a221a', { p: [0, 0.625, 0.462], s: [0.036, 0.03, 0.026], bone: 2, rough: 0.12 }); for (const s of [1, -1]) c.add(ball(12), '#ffa58f', { p: [s * 0.185, 0.62, 0.185], s: [0.05, 0.034, 0.03], bone: 2 });
      // Overlapping scales: hood over the head, coat down the back, tail
      const scale = slab([[-0.5, 0.5], [0.5, 0.5], [0.56, 0], [0.3, -0.45], [0, -0.62], [-0.3, -0.45], [-0.56, 0]].map(([x, y]) => [x * 1.05, y * 1.05]), 0.12, 0.09, false);
      const up = new THREE.Vector3(0, 1, 0), put = (p, n, w, bone, i) => { const x = new THREE.Vector3().crossVectors(up, n); if (x.lengthSq() < 0.01) x.set(1, 0, 0); x.normalize(); const y = new THREE.Vector3().crossVectors(n, x), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n)); q.multiply(_q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.24)); c.add(scale, sc[i % 3], { p, q, s: [w, w * 1.15, w], bone, rough: 0.3, top: sc[(i + 1) % 3] }); };
      for (let r = 0; r < 6; r++) { const th = 0.12 + r * 0.33, m = r === 0 ? 1 : Math.round(3 + r * 2.4); for (let i = 0; i < m; i++) { let ph = Math.PI + (i / m + (r % 2) * (0.5 / m)) * TAU; const n = new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)).applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.45); if (n.z > 0.62 || (n.z > 0.22 && n.y < 0.45)) continue; const p = new THREE.Vector3(n.x * S.head[0], n.y * S.head[1], n.z * S.head[2]).multiplyScalar(1.02).add(new THREE.Vector3(...HC)); const nn = new THREE.Vector3(n.x / S.head[0], n.y / S.head[1], n.z / S.head[2]).normalize(); put(p, nn, 0.125, 2, r + i); } }
      for (let r = 0; r < 4; r++) { const y = 0.43 - r * 0.082, R = [0.135, 0.175, 0.195, 0.185][r]; for (let i = -2; i <= 2; i++) { const a = Math.PI + (i + (r % 2 ? 0.5 : 0)) * 0.52; if (Math.abs(a - Math.PI) > 1.35) continue; const n = new THREE.Vector3(Math.sin(a), 0.12, Math.cos(a)).normalize(); put(new THREE.Vector3(Math.sin(a) * R, y, Math.cos(a) * R), n, 0.115, 1, r + i + 3); } }
      c.add(tube([[0, 0.2, -0.12], [0, 0.1, -0.3], [0.02, 0.075, -0.46], [0.1, 0.09, -0.62], [0.2, 0.12, -0.68]], [0.13, 0.105, 0.082, 0.052, 0.018], 18, 10, 0.7), S.body, { bone: tailW }); for (let i = 0; i < 5; i++) for (const s of [-1, 0, 1]) { const z = -0.2 - i * 0.09, k = 1 - i * 0.14; put(new THREE.Vector3(s * 0.062 * k + (i > 3 ? 0.05 : i > 2 ? 0.02 : 0), 0.2 - i * 0.014 - Math.abs(s) * 0.025, z), new THREE.Vector3(s * 0.55, 1, -0.25).normalize(), 0.1 * k, i > 1 ? 10 : 9, i + s + 1); }
      // Big blue headphones
      const a = CRITTERS.pangolin.accent; c.add(ring(0.292, 0.024, 26, Math.PI, 8), a, { p: [0, 0.7, 0.03], r: [-0.05, 0, 0], s: [1, 0.98, 1], bone: 2, rough: 0.22 }); for (const s of [1, -1]) { c.add(cyl(0.082, 0.082, 0.055, 20), a, { p: [s * 0.29, 0.69, 0.03], r: [0, 0, Math.PI / 2], bone: 2, rough: 0.22 }); c.add(cyl(0.06, 0.06, 0.065, 18), '#ffffff', { p: [s * 0.297, 0.69, 0.03], r: [0, 0, Math.PI / 2], bone: 2, rough: 0.25 }); c.add(ring(0.066, 0.026, 18), '#1f3b4d', { p: [s * 0.262, 0.69, 0.03], r: [0, Math.PI / 2, 0], bone: 2, rough: 0.6 }); }
    } },
};

// ---------------------------------------------------------------- the people of the block
// Same skeleton, height and finish as the animals. Bones 9, 10 and 11 are props here (S.bones moves their pivots): packs, trolley, kopi bag, tray, ponytail.
// S.sig = signature gesture {every, dur, fn(o, k, s), face(k)}; S.rest = arm pose while carrying; S.drive(B, x) moves the prop bones each frame.
const TOR = [[0.001, 0.1], [0.11, 0.105], [0.17, 0.15], [0.19, 0.225], [0.178, 0.31], [0.146, 0.39], [0.105, 0.45], [0.06, 0.5], [0.001, 0.52]];
const torR = (y) => { for (let i = 1; i < TOR.length; i++) if (y <= TOR[i][1]) return lerp(TOR[i - 1][0], TOR[i][0], clamp((y - TOR[i - 1][1]) / (TOR[i][1] - TOR[i - 1][1] || 1))); return 0.05; };
const onTor = (y, a, lift = 0, k = 1) => { const r = torR(y) * k + lift; return { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [(0.2 - y) * -0.9, a, 0], order: 'YXZ' }; };
const Z = Math.PI / 2, both = (fn) => { fn(1); fn(-1); };
// A shirt, trousers or apron: the torso profile between two heights, a little fatter. o.arc = [from, length] for a panel
const cloth = (c, col, y0, y1, o = {}) => { const n = 7, pts = [], L = o.lift == null ? 0.008 : o.lift; if (!o.arc) pts.push([0.001, y0 + 0.004]); for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); pts.push([torR(y) + L + (o.flare || 0) * (1 - i / n) ** 2, y]); } if (!o.arc && !o.open) pts.push([0.001, y1 + 0.004]); const g = o.arc ? new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), sg(o.seg || 14, 6), o.arc[0], o.arc[1]) : lathe(pts, o.seg || 24); c.add(g, col, { bone: 1, rough: o.rough || 0.42, top: o.top, s: o.s || 1, dark: o.dark || 0 }); };
const belt = (c, col, y, o = {}) => c.add(ring(torR(y) + 0.006, o.t || 0.016, 24, TAU, 6), col, { p: [0, y, 0], r: [Z, 0, 0], bone: 1, rough: o.rough || 0.4, metal: o.metal || 0, s: o.s || 1 });
// arms: skin all the way, a sleeve over the top. sl = sleeve length 0..1, roll = a rolled-up cuff
function limbs(c, S, o = {}) {
  const { sleeve = '#fff', sl = 0.45, roll = null, hand = null, slim = 1 } = o, r = 0.045 * slim; both((s) => {
    const w = s > 0 ? armW(3, 4) : armW(5, 6), hb = s > 0 ? 4 : 6; c.add(cap(r, 0.17, 10, 6), S.skin, { p: [s * 0.165, 0.32, 0.01], bone: w, rough: 0.36 });
    if (sl > 0) { const y1 = 0.445, y0 = lerp(y1, 0.235, sl), L = y1 - y0; c.add(cap(r + 0.014, Math.max(0.01, L - 0.05), 12, sl > 0.6 ? 6 : 2), sleeve, { p: [s * 0.162, (y0 + y1) / 2, 0.008], bone: w, rough: 0.42 }); if (roll) c.add(ring(r + 0.01, 0.014, 14, TAU, 6), roll, { p: [s * 0.165, y0 + 0.012, 0.01], r: [Z, 0, 0], bone: sl > 0.5 ? hb : w, rough: 0.45 }); }
    c.add(ball(14), hand || S.skin, { p: [s * 0.165, 0.205, 0.014], s: [0.058, 0.062, 0.056], bone: hb, rough: 0.34 }); c.add(ball(8), hand || S.skin, { p: [s * 0.143, 0.22, 0.062], s: [0.022, 0.028, 0.026], bone: hb });
  });
}
// legs: pant = trouser colour, len 0..1 (1 = full length), shoe fn(c, s, bone)
function legs(c, S, o = {}) { const { pant = '#333', len = 1, shoe = null, sock = null } = o; both((s) => { const bone = s > 0 ? 7 : 8, x = s * 0.084; c.add(cap(0.05, 0.08, 10), len > 0.95 ? pant : S.skin, { p: [x, 0.1, 0], bone, rough: 0.4 }); if (len <= 0.95) { const y0 = lerp(0.16, 0.05, len); c.add(cyl(0.074, 0.08, 0.19 - y0, 14), pant, { p: [x, (0.19 + y0) / 2, 0.002], bone, rough: 0.45 }); } else c.add(cyl(0.066, 0.062, 0.1, 12), pant, { p: [x, 0.1, 0.002], bone, rough: 0.45 }); if (sock) sock(c, s, bone, x); (shoe || sneaker('#fff', '#ddd'))(c, s, bone, x); }); }
const sneaker = (a, sole, b = null) => (c, s, bone, x) => { c.add(ball(14), a, { p: [x + s * 0.004, 0.046, 0.034], s: [0.07, 0.046, 0.098], bone, rough: 0.35 }); c.add(roundBox(0.135, 0.028, 0.2, 0.013, 1), sole, { p: [x + s * 0.004, 0.015, 0.032], bone, rough: 0.5 }); if (b) for (let i = 0; i < 2; i++) c.add(cap(0.008, 0.055, 5), b, { p: [x + s * 0.004, 0.084 - i * 0.012, 0.062 + i * 0.026], r: [0, 0, Z], bone }); };
const slipper = (sole, strap, skin) => (c, s, bone, x) => { c.add(ball(14), skin, { p: [x + s * 0.004, 0.044, 0.03], s: [0.06, 0.034, 0.088], bone, rough: 0.36 }); for (let i = -1; i <= 1; i++) c.add(ball(6), skin, { p: [x + s * 0.004 + i * 0.03, 0.04, 0.106 - Math.abs(i) * 0.008], s: 0.019, bone }); c.add(roundBox(0.14, 0.026, 0.225, 0.013, 1), sole, { p: [x + s * 0.004, 0.013, 0.03], bone, rough: 0.55 }); for (const q of [1, -1]) c.add(tube([[x + s * 0.004, 0.066, 0.1], [x + s * 0.004 + q * 0.035, 0.078, 0.055], [x + s * 0.004 + q * 0.062, 0.03, 0.0]], 0.012, 6, 6), strap, { bone, rough: 0.4 }); };
// head: skull, cheeks, ears, nose. o.ear = x offset, o.nose = size
function skull(c, S, o = {}) { const sk = S.skin, g = new THREE.SphereGeometry(1, sg(32, 12), sg(24, 9)), P0 = g.attributes.position; for (let i = 0; i < P0.count; i++) { const q = puffG(P0.getY(i)); P0.setX(i, P0.getX(i) * (1 + S.puff * q)); P0.setZ(i, P0.getZ(i) * (1 + S.puff * 0.55 * q)); } g.computeVertexNormals(); { const N0 = g.attributes.normal, w = g.parameters.widthSegments + 1; for (let j = 0; j <= g.parameters.heightSegments; j++) { const a = j * w, b = a + w - 1; _v.set(N0.getX(a) + N0.getX(b), N0.getY(a) + N0.getY(b), N0.getZ(a) + N0.getZ(b)).normalize(); N0.setXYZ(a, _v.x, _v.y, _v.z); N0.setXYZ(b, _v.x, _v.y, _v.z); } } c.add(g, sk, { p: HC, s: S.head, bone: 2, rough: 0.36, top: shade(sk, 0.015), glow: 0.1 }); if (o.ears !== false) both((s) => { const x = S.head[0] * (o.ear || 0.985); c.add(ball(12), sk, { p: [s * x, HC[1] - 0.02, 0.012], r: [0, s * 0.5, s * -0.12], s: [0.034, 0.062, 0.048], bone: 2, rough: 0.36 }); c.add(ball(8), shade(sk, -0.09), { p: [s * (x + 0.012), HC[1] - 0.02, 0.03], r: [0, s * 0.5, 0], s: [0.02, 0.036, 0.026], bone: 2 }); }); const n = onHead(S, 0, o.ny == null ? -0.035 : o.ny, 0.004), q = o.nose || 1; c.add(ball(12), shade(sk, -0.035), { p: n.p, s: [0.034 * q, 0.026 * q, 0.028 * q], bone: 2, rough: 0.32 }); }
// Hair as a shell that leaves the face free: half angle from the crown, tipped back
const shell = (c, S, col, o = {}) => c.add(new THREE.SphereGeometry(1, sg(o.seg || 26, 10), sg(o.rings || 11, 5), 0, TAU, 0, o.ang || 1.7), col, { p: [HC[0], HC[1] + (o.y || 0), HC[2] + (o.z || 0)], s: S.head.map((v, i) => v * (Array.isArray(o.k) ? o.k[i] : o.k || 1.05)), r: [o.tip == null ? -0.62 : o.tip, 0, 0], bone: o.bone || 2, rough: o.rough || 0.5, top: o.top });
let _flower; const flower = () => _flower || (_flower = (() => { const p = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = 0.62 + 0.38 * Math.cos(a * 5); p.push([Math.sin(a) * r, Math.cos(a) * r]); } return new THREE.ShapeGeometry(new THREE.Shape(p.map((q) => new THREE.Vector2(...q)))); })());
const straps = (c, col, w = 0.024, x = 0.1) => both((s) => c.add(tube([[s * x, 0.24, 0.185], [s * (x + 0.005), 0.34, 0.172], [s * x, 0.43, 0.115], [s * x, 0.462, 0.0], [s * x, 0.42, -0.12]], w, 10, 6, 0.4), col, { bone: 1, rough: 0.55 }));
// A prop that hangs from a hand stays upright whatever the arm does
const _qh = new THREE.Quaternion(), _eh = new THREE.Euler(), _qs = new THREE.Quaternion();
const hang = (B, i, a, b, sx, sz) => { _qh.setFromEuler(_eh.set(B[0].rotation.x, 0, B[0].rotation.z)).multiply(B[a].quaternion).multiply(B[b].quaternion).invert(); B[i].quaternion.copy(_qh).multiply(_qs.setFromEuler(_eh.set(sx, 0, sz))); };
const wob = (x, k) => clamp(x * k, -0.5, 0.5), arcK = (k, a = 0.18, b = 0.82) => ease.inOutSine(clamp(k / a)) * (1 - ease.inOutSine(clamp((k - b) / (1 - b))));

// Digital camouflage: small squares scattered over the shirt, sleeves and trousers
const pixels = (c) => { const K = ['#3f4c2d', '#8a9468', '#4b5936', '#7a6a4a']; let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < (DET < 0.8 ? 46 : 96); i++) { const y = 0.215 + rnd() * 0.2, a = rnd() * TAU, w = 0.026 + rnd() * 0.028; if (Math.abs(a - Math.PI) < 0.9) continue; c.add(boxG(1, 1, 1), K[i % 4], { ...onTor(y, a, 0.0125), s: [w, 0.02, 0.008], bone: 1, rough: 0.7 }); if (i % 3 === 0) c.add(boxG(1, 1, 1), K[(i + 1) % 4], { ...onTor(y + 0.019, a + 0.09, 0.0125), s: [w * 0.7, 0.02, 0.008], bone: 1, rough: 0.7 }); } both((s) => { for (let i = 0; i < 9; i++) { const a = rnd() * TAU, y = 0.35 + rnd() * 0.075; c.add(boxG(1, 1, 1), K[i % 4], { p: [s * 0.162 + Math.sin(a) * 0.058, y, 0.008 + Math.cos(a) * 0.058], r: [0, a, 0], s: [0.026, 0.018, 0.006], bone: s > 0 ? 3 : 5, rough: 0.7 }); const b = rnd() * TAU; c.add(boxG(1, 1, 1), K[(i + 2) % 4], { p: [s * 0.084 + Math.sin(b) * 0.064, 0.1 + rnd() * 0.045, 0.002 + Math.cos(b) * 0.064], r: [0, b, 0], s: [0.026, 0.018, 0.006], bone: s > 0 ? 7 : 8, rough: 0.7 }); } }); };

const PEOPLE = {
  // ---- short dark perm, floral blouse, jade bangle, plastic fan, market trolley with spring onions
  auntie: { skin: '#f3c6a0', puff: 0.09, head: [0.29, 0.258, 0.255], eye: { x: 0.112, y: 0.0, r: 0.066, iris: '#4a2a18' }, lid: 0.2, tilt: -0.05, brow: '#2a1c1c', lash: 1, lip: '#c2454f', blush: '#f0a08e', mouth: { y: -0.118, w: 0.058 }, height: 1.1,
    bones: { 9: [0.28, 0.06, -0.24, 0], 10: [0.28, 0.6, -0.24, 9], 11: [0, 0.86, 0, 2] },
    build(c, S) {
      const H = '#2b1d1f', H2 = '#4a302c'; skull(c, S, { ny: -0.045 }); shell(c, S, H, { ang: 1.55, tip: -0.75, k: 1.08, seg: 18, rings: 7 });
      for (let i = 0; i < 64; i++) { const u = 1 - (i + 0.5) / 64 * 1.46, a = i * 2.39996, R = Math.sqrt(Math.max(0, 1 - u * u)), x = Math.sin(a) * R, z = Math.cos(a) * R; if (z > 0.3 && u < 0.66 - Math.abs(x) * 0.4) continue; c.add(ball(DET < 0.8 ? 8 : 10), [H, H2, H, '#38262a'][i % 4], { p: [x * 0.278, HC[1] + 0.03 + u * (u > 0 ? 0.25 : 0.22), HC[2] - 0.02 + z * 0.228], s: 0.06 + (i % 3) * 0.006, bone: u > 0.35 ? 11 : 2, rough: 0.42 }); }
      both((s) => { c.add(ball(9), H2, { p: [s * 0.272, 0.68, 0.1], s: 0.055, bone: 2, rough: 0.42 }); c.add(ball(9), H, { p: [s * 0.282, 0.605, 0.03], s: 0.058, bone: 2, rough: 0.42 }); c.add(ball(9), PAL.gold, { p: [s * 0.272, 0.575, 0.105], s: 0.026, bone: 2, metal: 0.7, rough: 0.2 }); });
      cloth(c, '#26222e', 0.1, 0.225, { lift: 0.004 }); cloth(c, '#8f3f63', 0.165, 0.5, { lift: 0.014, flare: 0.022, top: '#a64f76' }); limbs(c, S, { sleeve: '#97456a', sl: 0.5 }); c.add(ring(0.066, 0.02, 18, TAU, 6), '#c98aa4', { p: [0, 0.462, 0.012], r: [Z + 0.2, 0, 0], bone: 1 });
      const F = ['#f2c879', '#f6e6dc', '#e59ab0', '#7fb09a']; for (let i = 0; i < 17; i++) { const y = 0.2 + (i % 4) * 0.066, a = i * 1.27 + (i % 4) * 0.4, k = onTor(y, a, 0.018 + 0.022 * (1 - clamp((y - 0.165) / 0.335)) ** 2); c.add(flower(), F[i % 4], { ...k, s: [0.045, 0.045, 0.04], bone: 1, rough: 0.5 }); c.add(ball(6), i % 4 === 0 ? '#ff7a2f' : '#ffb52e', { p: k.p, s: 0.014, bone: 1 }); } both((s) => { c.add(flower(), F[s > 0 ? 0 : 1], { p: [s * 0.222, 0.375, 0.02], r: [0, s * Z, 0], s: 0.03, bone: s > 0 ? 3 : 5, rough: 0.5 }); });
      legs(c, S, { pant: '#26222e', len: 0.8, shoe: slipper('#4a3328', '#7a5238', S.skin) }); c.add(ring(0.05, 0.014, 18, TAU, 7), '#37c98a', { p: [0.165, 0.252, 0.012], r: [Z, 0, 0], bone: 4, rough: 0.12, glow: 0.12 });
      c.in({ p: [-0.165, 0.2, 0.05], r: [0.55, 0, 0] }, () => { c.add(cap(0.012, 0.09, 6), '#ffffff', { p: [0, 0, 0.05], r: [Z, 0, 0], bone: 6 }); c.add(cyl(0.108, 0.108, 0.014, 22), '#c8353a', { p: [0, 0, 0.185], bone: 6, rough: 0.25, glow: 0.2 }); c.add(cyl(0.076, 0.076, 0.02, 18), '#e8605a', { p: [0, 0, 0.185], bone: 6, rough: 0.3, glow: 0.25 }); c.add(cyl(0.04, 0.04, 0.026, 12), '#f3e3c8', { p: [0, 0, 0.185], bone: 6, rough: 0.3, glow: 0.25 }); });
      // the trolley: tartan bag, two wheels, bent handle, greens on top
      const t = [0.29, 0, -0.25]; c.in({ p: t, r: [0, 0.18, 0] }, () => { const o = { bone: 9, rough: 0.6 }; c.add(roundBox(0.26, 0.36, 0.2, 0.045), '#d9303f', { p: [0, 0.29, 0], ...o }); for (const x of [-0.07, 0.07]) c.add(roundBox(0.032, 0.364, 0.206, 0.012, 1), '#ffe9c4', { p: [x, 0.29, 0], ...o }); for (const y of [0.2, 0.36]) c.add(roundBox(0.266, 0.032, 0.206, 0.012, 1), '#23407c', { p: [0, y, 0], ...o }); c.add(roundBox(0.27, 0.05, 0.215, 0.022, 1), '#a81f30', { p: [0, 0.47, 0], ...o }); both((s) => { c.add(ring(0.062, 0.022, 14, TAU, 6), '#241a3a', { p: [s * 0.135, 0.07, -0.06], r: [0, Z, 0], bone: 9, rough: 0.5 }); c.add(ball(6), '#dfe6f4', { p: [s * 0.15, 0.07, -0.06], s: 0.024, bone: 9, metal: 0.6 }); c.add(tube([[s * 0.1, 0.1, -0.11], [s * 0.1, 0.5, -0.115], [s * 0.1, 0.62, -0.1], [s * 0.1, 0.665, -0.03]], 0.0125, 8, 6), '#dfe6f4', { bone: 9, metal: 0.65, rough: 0.2 }); }); c.add(cap(0.02, 0.18, 8), '#241a3a', { p: [0, 0.668, -0.025], r: [0, 0, Z], bone: 9 }); });
      for (let i = 0; i < 7; i++) { const a = i * 0.9 - 2.6, q = 0.05 + (i % 3) * 0.022; c.add(tube([[t[0] + Math.sin(a) * 0.03, 0.44, t[2] + 0.03 + Math.cos(a) * 0.03], [t[0] + Math.sin(a) * q, 0.62, t[2] + 0.03 + Math.cos(a) * 0.05], [t[0] + Math.sin(a) * (q + 0.1), 0.78 + (i % 3) * 0.035, t[2] + 0.03 + Math.cos(a) * 0.08]], [0.021, 0.017, 0.006], 6, 6), i % 3 ? '#2fb84e' : '#58d45a', { bone: i % 2 ? 10 : 9, rough: 0.35, top: '#8bea6a' }); }
      c.add(ball(12), '#ff8a1c', { p: [t[0] + 0.075, 0.5, t[2] + 0.055], s: 0.05, bone: 9, rough: 0.4 }); c.add(ball(12), '#ff9a2c', { p: [t[0] - 0.07, 0.5, t[2] + 0.06], s: 0.046, bone: 9, rough: 0.4 });
    }, drive(B, x) { const r = x.anim === 'run' ? 1 : 0, s = x.sit; B[9].position.set(0.28 + s * 0.1 - r * 0.02, 0.06 + s * 0.1, -0.24 - r * 0.1 + s * 0.32); B[9].rotation.set(-0.42 * r + wob(x.vsq, 0.01), 0, Math.sin(x.t * 13) * 0.07 * r + wob(x.vroll, 0.03)); B[10].rotation.set(Math.sin(x.t * 1.9) * 0.05 + wob(x.vsq, 0.025), 0, Math.sin(x.t * 1.4) * 0.07 + wob(x.vroll, 0.06)); B[11].rotation.set(wob(x.vsq, 0.012), 0, wob(x.vroll, 0.03)); B[11].scale.setScalar(1 + clamp(x.vsq * 0.008, -0.06, 0.08)); },
    sig: { every: 5.5, dur: 2.6, fn(o, k) { const a = arcK(k), w = Math.sin(k * 2.6 * 13); o.aRf = lerp(o.aRf, 1.12 + w * 0.05, a); o.aRo = lerp(o.aRo, 0.3 + w * 0.2, a); o.fR = lerp(o.fR, 0.5 + w * 0.12, a); o.sR = 0.75 * a; o.hp -= 0.12 * a; o.hr += 0.1 * a; o.hy -= 0.12 * a; o.aLo += 0.5 * a; o.fL += 0.9 * a; }, face: (k) => (k > 0.2 && k < 0.85 ? 'blink' : null) } },

  // ---- white singlet, towel on the shoulder, thin moustache, kopi in a tied bag
  uncle: { skin: '#cf9464', puff: 0.1, head: [0.282, 0.266, 0.258], eye: { x: 0.104, y: 0.004, r: 0.06, iris: '#4a2c18' }, lid: 0.36, tilt: 0.0, brow: '#8d8794', browT: 0.02, blush: '#e07a5c', mouth: { y: -0.142, w: 0.05 }, height: 1.02, rest: { aLf: 0.95, fL: 0.62, aLo: 0.12 },
    bones: { 9: [0.165, 0.18, 0.02, 4], 10: [-0.12, 0.46, 0, 1], 11: [0, 0.94, 0.02, 2] },
    build(c, S) {
      const G = '#8e8b8f'; skull(c, S, { nose: 1.3, ny: -0.04, ear: 1.0 }); both((s) => { c.add(ball(14), G, { p: [s * 0.252, 0.755, -0.06], s: [0.058, 0.085, 0.125], bone: 2, rough: 0.7 }); c.add(ball(12), G, { p: [s * 0.18, 0.66, -0.2], s: [0.11, 0.1, 0.075], bone: 2, rough: 0.7 }); c.add(ball(8), G, { p: [s * 0.268, 0.7, 0.045], s: [0.022, 0.05, 0.028], bone: 2, rough: 0.7 }); }); c.add(ball(14), G, { p: [0, 0.67, -0.215], s: [0.15, 0.1, 0.07], bone: 2, rough: 0.7 });
      for (let i = 0; i < 5; i++) c.add(tube([[-0.225, 0.835 - i * 0.004, 0.06 - i * 0.045], [-0.1, 0.955 + i * 0.002, 0.085 - i * 0.045], [0.06, 0.972 + i * 0.002, 0.075 - i * 0.042], [0.19, 0.905, 0.04 - i * 0.036]], [0.013, 0.016, 0.014, 0.005], 10, 5), '#5c5668', { bone: 11, rough: 0.4 });
      both((s) => c.add(tube([[s * 0.012, 0.598, 0.283], [s * 0.05, 0.597, 0.278], [s * 0.092, 0.578, 0.255]], [0.014, 0.012, 0.004], 7, 6), '#5c5668', { bone: 2, rough: 0.5 }));
      c.add(lathe(smoothPts(TOR, 12), 22), S.skin, { bone: 1, rough: 0.36 }); c.add(ball(20), '#ffffff', { p: [0, 0.225, 0.05], s: [0.183, 0.125, 0.172], bone: 1, rough: 0.55 }); cloth(c, '#ffffff', 0.15, 0.375, { lift: 0.012, rough: 0.55, dark: 0.08, open: 1 }); both((s) => { c.add(tube([[s * 0.095, 0.355, 0.135], [s * 0.095, 0.43, 0.095], [s * 0.093, 0.46, 0.0], [s * 0.095, 0.42, -0.095], [s * 0.09, 0.35, -0.135]], 0.027, 10, 6, 0.4), '#ffffff', { bone: 1, rough: 0.55 }); });
      limbs(c, S, { sl: 0 }); c.add(ring(0.05, 0.012, 16, TAU, 6), PAL.gold, { p: [-0.165, 0.25, 0.012], r: [Z, 0, 0], bone: 6, metal: 0.7, rough: 0.25 }); c.add(cyl(0.022, 0.022, 0.014, 12), '#f6f1e2', { p: [-0.21, 0.25, 0.03], r: [0, 0, Z], bone: 6, rough: 0.2 }); cloth(c, '#3d4452', 0.095, 0.185, { lift: 0.014 }); belt(c, '#2b303b', 0.183, { t: 0.014 }); c.add(tube([[-0.012, 0.18, 0.205], [-0.03, 0.14, 0.215], [-0.02, 0.105, 0.2]], 0.008, 5, 5), '#ffffff', { bone: 1 }); c.add(tube([[0.012, 0.18, 0.205], [0.034, 0.145, 0.215], [0.04, 0.12, 0.2]], 0.008, 5, 5), '#ffffff', { bone: 1 }); legs(c, S, { pant: '#3d4452', len: 0.45, shoe: slipper('#f1efe8', '#2f62a8', S.skin) });
      const T = [[-0.118, 0.255, 0.205], [-0.12, 0.33, 0.187], [-0.122, 0.42, 0.13], [-0.124, 0.475, 0.0], [-0.12, 0.41, -0.135], [-0.118, 0.3, -0.198]]; c.add(tube(T, 0.062, 18, 8, 0.24), '#fdf6e6', { bone: 10, rough: 0.85 }); for (const [a, b] of [[0, 1], [5, 4]]) for (const k of [0.18, 0.5]) { const p = (u) => T[a].map((q, i) => lerp(q, T[b][i], u)); c.add(tube([p(k), p(k + 0.09), p(k + 0.18)], 0.065, 3, 8, 0.27), '#3f7fc4', { bone: 10, rough: 0.85 }); }
      // kopi, dabao: bag, string, straw
      c.in({ p: [0.165, 0.18, 0.02] }, () => { const o = { bone: 9 }; c.add(lathe([[0.001, -0.232], [0.05, -0.228], [0.074, -0.2], [0.078, -0.16], [0.066, -0.118], [0.001, -0.112]], 16), '#8a4418', { ...o, rough: 0.08, top: '#b5652a', glow: 0.08 }); c.add(lathe([[0.066, -0.12], [0.05, -0.09], [0.018, -0.062], [0.03, -0.035], [0.012, -0.03]], 14), '#f6e7d4', { ...o, rough: 0.12 }); c.add(ring(0.02, 0.009, 12, TAU, 5), '#ff3f5a', { ...o, p: [0, -0.062, 0], r: [Z, 0, 0] }); c.add(tube([[-0.014, -0.06, 0], [-0.03, -0.02, 0], [0, 0.022, 0], [0.03, -0.02, 0], [0.014, -0.06, 0]], 0.007, 12, 5), '#ff3f5a', o); c.add(cap(0.01, 0.15, 6), '#ff3f5a', { ...o, p: [0.032, -0.03, 0.022], r: [0.2, 0, -0.34] }); c.add(ball(8), '#ffffff', { ...o, p: [-0.03, -0.155, 0.062], s: [0.012, 0.03, 0.008], glow: 0.5 }); });
    }, drive(B, x) { hang(B, 9, 3, 4, Math.sin(x.t * 2.1) * 0.08 + wob(x.vy, 0.05) + wob(x.valf, 0.02), Math.sin(x.t * 2.7) * 0.1 + wob(x.vroll, 0.06)); const g = x.sig; B[10].position.lerpVectors(x.r[10], x.hand(1), g); B[10].rotation.set(wob(x.vsq, 0.01) + g * 0.9, 0, 0); B[11].rotation.set(0, 0, Math.max(0, wob(x.vsq, 0.03))); },
    sig: { every: 6.5, dur: 2.4, fn(o, k) { const a = arcK(k, 0.2, 0.8), w = Math.sin(k * 2.4 * 8.5); o.aRf = lerp(o.aRf, 2.45, a); o.aRo = lerp(o.aRo, 0.1 + w * 0.26, a); o.fR = lerp(o.fR, 0.35, a); o.sR = 1.0 * a; o.hp += -0.12 * a; o.hr += w * 0.09 * a; }, move: (k) => arcK(k, 0.2, 0.8), face: (k) => (k > 0.2 && k < 0.8 ? 'blink' : null) } },

  // ---- buzz cut, black frames, pixel camouflage uniform with rank and name tape, field pack
  nsboy: { skin: '#e9b487', puff: 0.09, head: [0.278, 0.258, 0.252], eye: { x: 0.107, y: -0.004, r: 0.062, iris: '#3a2114' }, lid: 0.32, tilt: -0.16, brow: '#2a211f', browT: 0.018, blush: '#f58f78', mouth: { y: -0.128, w: 0.04 }, height: 1.08,
    bones: { 9: [0, 0.4, -0.12, 1], 10: [0, 0.4, -0.3, 9], 11: [0, 0.86, 0, 2] },
    build(c, S) {
      const U0 = '#66774a', U1 = '#5d6d43', DK = '#38452a'; skull(c, S, { ear: 1.05, ny: -0.045 }); shell(c, S, '#2b2422', { ang: 1.42, tip: -0.5, k: DET < 0.7 ? 1.06 : 1.034, rough: 0.95, seg: 24 });
      both((s) => { const e = onHead(S, s * S.eye.x, S.eye.y, 0.043); c.add(ring(0.084, 0.0115, 22, TAU, 6), '#1d1826', { p: e.p, q: e.q, bone: 2, rough: 0.2 }); c.add(tube([0.19, 0.235, 0.268, 0.282].map((x) => onHead(S, s * x, 0.012, 0.012).p), 0.0095, 6, 5), '#1d1826', { bone: 2, rough: 0.2 }); }); c.add(cap(0.0105, 0.03, 5), '#1d1826', { p: [0, 0.704, 0.325], r: [0, 0, Z], bone: 2, rough: 0.2 });
      cloth(c, U1, 0.1, 0.2, { lift: 0.008 }); cloth(c, U0, 0.17, 0.5, { lift: 0.012, top: '#71824f' }); limbs(c, S, { sleeve: U0, sl: 0.5, roll: '#71824f' }); pixels(c); belt(c, '#2c3324', 0.195, { t: 0.02 }); c.add(roundBox(0.06, 0.045, 0.02, 0.008, 1), '#c9b98a', { p: [0, 0.195, 0.212], bone: 1, metal: 0.5, rough: 0.3 });
      both((s) => { c.add(roundBox(0.085, 0.07, 0.022, 0.012, 1), '#5d6d43', { ...onTor(0.335, s * 0.48, 0.016), bone: 1, rough: 0.55 }); c.add(slab([[-0.05, 0.03], [0.045, 0.045], [0.05, -0.02], [0, -0.04]], 0.012, 0.008, false), '#71824f', { p: [s * 0.048, 0.445, 0.115], r: [-0.55, s * 0.25, s * 0.2], s: [s, 1, 1], bone: 1, rough: 0.5 }); c.add(roundBox(0.078, 0.02, 0.012, 0.004, 1), '#2c3324', { ...onTor(0.388, s * 0.46, 0.022), bone: 1, rough: 0.6 }); }); c.add(roundBox(0.04, 0.052, 0.012, 0.004, 1), '#2c3324', { ...onTor(0.335, 0, 0.026), bone: 1 }); for (const y of [0.327, 0.343]) c.add(boxG(0.026, 0.006, 0.006), '#d8d2b4', { ...onTor(y, 0, 0.034), bone: 1 }); legs(c, S, { pant: U1, len: 1, shoe: (c2, s, bone, x) => { c2.add(cyl(0.063, 0.066, 0.06, 14), '#1c1824', { p: [x, 0.066, 0.002], bone, rough: 0.25 }); sneaker('#1c1824', '#3b3446', '#6f6884')(c2, s, bone, x); } });
      // field pack: main sack, lid, pockets, rolled mat, bottle, mess tin
      straps(c, DK, 0.03); const o = { bone: 9, rough: 0.7 }; c.add(roundBox(0.5, 0.6, 0.25, 0.09, 3), '#5d6d43', { p: [0, 0.5, -0.32], ...o, dark: 0.25, top: '#71824f' }); c.add(roundBox(0.52, 0.16, 0.28, 0.07, 2), '#4e5c38', { p: [0, 0.8, -0.325], ...o }); c.add(roundBox(0.34, 0.26, 0.1, 0.05), '#4e5c38', { p: [0, 0.4, -0.47], ...o }); c.add(roundBox(0.36, 0.09, 0.12, 0.035, 1), '#71824f', { p: [0, 0.52, -0.47], ...o }); both((s) => { c.add(roundBox(0.12, 0.27, 0.19, 0.045), '#4e5c38', { p: [s * 0.275, 0.4, -0.31], ...o }); c.add(roundBox(0.13, 0.075, 0.2, 0.03, 1), '#71824f', { p: [s * 0.275, 0.53, -0.31], ...o }); c.add(boxG(0.035, 0.62, 0.02), DK, { p: [s * 0.16, 0.56, -0.476], ...o }); c.add(roundBox(0.05, 0.035, 0.02, 0.008, 1), '#1c1824', { p: [s * 0.16, 0.66, -0.486], ...o }); });
      c.add(cap(0.07, 0.42, 14), '#7d8a60', { p: [0, 0.925, -0.3], r: [0, 0, Z], bone: 10, rough: 0.85 }); both((s) => { c.add(ring(0.072, 0.012, 14, TAU, 5), DK, { p: [s * 0.17, 0.925, -0.3], r: [0, Z, 0], bone: 10 }); for (const q of [0.026, 0.05]) c.add(ring(q, 0.007, 14, TAU, 4), '#4e5c38', { p: [s * 0.279, 0.925, -0.3], r: [0, Z, 0], s: [1, 1, 0.6], bone: 10 }); }); c.add(cyl(0.05, 0.05, 0.16, 14), '#c9d2de', { p: [0.355, 0.36, -0.2], ...o, metal: 0.5, rough: 0.3 }); c.add(cyl(0.032, 0.032, 0.04, 12), '#1c1824', { p: [0.355, 0.46, -0.2], ...o });
    }, drive(B, x) { const s = x.sit; B[9].rotation.set(wob(x.vsq, 0.012) + (x.anim === 'run' ? Math.sin(x.t * 26) * 0.05 : 0) - 0.02, 0, wob(x.vroll, 0.025) + Math.sin(x.t * 1.1) * 0.012); B[9].scale.set(1, 1, 1 - 0.55 * s); B[10].rotation.set(wob(x.vsq, 0.02), 0, wob(x.vroll, 0.03)); },
    sig: { every: 4.5, dur: 3.4, fn(o, k) { const d = clamp(k / 0.7), a = k < 0.7 ? ease.inQuad(d) : 0, j = k >= 0.7 ? 1 - ease.outQuad(clamp((k - 0.7) / 0.25)) : 0; o.hp += 0.62 * a - 0.35 * j; o.hr += 0.22 * a; o.pitch += 0.2 * a - 0.12 * j; o.roll += 0.1 * a; o.sq += -0.05 * a + 0.12 * j; o.y += 0.1 * j; o.aLo += 0.9 * j - 0.25 * a; o.aRo += 0.9 * j - 0.25 * a; o.hy *= 1 - a; }, face: (k) => (k > 0.12 && k < 0.7 ? 'blink' : k >= 0.7 && k < 0.95 ? 'shock' : null) } },

  // ---- white open-face helmet, ponytail, dark jacket with reflective bands, cube bag, phone on the wrist
  rider: { skin: '#bd7f54', puff: 0.05, head: [0.28, 0.256, 0.254], eye: { x: 0.112, y: -0.012, r: 0.068, iris: '#3a1f14' }, lid: 0.16, tilt: 0.1, brow: '#2e1712', lash: 1, blush: '#e8745a', lip: '#d8404a', mouth: { y: -0.13, w: 0.05, smirk: 1 }, height: 1.1,
    bones: { 9: [0, 0.4, -0.12, 1], 10: [0, 0.6, -0.2, 9], 11: [0.17, 0.64, -0.2, 2] },
    build(c, S) {
      const O = '#ff6a1f', Y = '#ffd52e', H = '#221718', J = '#2f3a4c', W = '#eef0f2'; skull(c, S, { ears: false, ny: -0.05 }); shell(c, S, H, { ang: 1.75, tip: -0.7, k: 1.03, seg: 22 }); both((s) => { c.add(ball(12), H, { p: [s * 0.255, 0.63, 0.075], s: [0.045, 0.1, 0.055], bone: 2, rough: 0.35 }); }); for (const [x, y, q] of [[-0.13, 0.83, 0.5], [-0.04, 0.845, 0.25], [0.07, 0.842, -0.1], [0.16, 0.815, -0.45]]) c.add(ball(10), H, { p: [x, y, 0.262 - x * x * 1.6], r: [0.35, 0, q], s: [0.075, 0.034, 0.032], bone: 2, rough: 0.35 });
      c.add(new THREE.SphereGeometry(1, sg(30, 12), sg(12, 6), 0, TAU, 0, 1.62), W, { p: [0, 0.76, -0.015], s: [0.318, 0.31, 0.318], r: [-0.3, 0, 0], bone: 2, rough: 0.12 }); c.add(ring(0.316, 0.022, 30, TAU, 7), '#2a2d36', { p: [0, 0.748, -0.018], r: [Z - 0.3, 0, 0], bone: 2, rough: 0.2 }); c.add(ring(1, 0.06, 20, Math.PI * 0.92, 5), O, { p: [0, 0.76, -0.015], s: [0.312, 0.305, 0.312], r: [0, Z, 0.32], order: 'YXZ', bone: 2, rough: 0.15 }); both((s) => { c.add(cyl(0.04, 0.04, 0.03, 14), '#2a2d36', { p: [s * 0.312, 0.79, 0.03], r: [0, 0, Z], bone: 2, rough: 0.2 }); });
      { const g = new THREE.SphereGeometry(1, sg(20, 10), sg(6, 4), Math.PI * 0.14, Math.PI * 0.72, 1.02, 0.42); c.add(g, '#7c8896', { p: [0, 0.8, 0.0], s: [0.338, 0.345, 0.356], r: [-0.66, 0, 0], bone: 2, rough: 0.03, metal: 0.2, top: '#4a5666', glow: 0.1 }); const b = new THREE.SphereGeometry(1, sg(20, 10), sg(6, 4), Math.PI * 0.14, Math.PI * 0.72, 1.02, 0.42); b.scale(-1, 1, 1); c.add(b, '#5a6675', { p: [0, 0.8, 0.0], s: [0.331, 0.338, 0.348], r: [-0.66, 0, 0], bone: 2, rough: 0.1 }); }
      cloth(c, '#2b2748', 0.1, 0.2, { lift: 0.004 }); cloth(c, J, 0.165, 0.5, { lift: 0.018, top: '#3d4a60' }); belt(c, O, 0.3, { t: 0.024, rough: 0.4 }); belt(c, '#ffffff', 0.27, { t: 0.02, rough: 0.2 }); limbs(c, S, { sleeve: J, sl: 0.98, roll: '#20283a' }); c.add(ring(0.082, 0.032, 20, TAU, 7), J, { p: [0, 0.462, 0.012], r: [Z + 0.15, 0, 0], bone: 1 }); c.add(cap(0.0085, 0.2, 5), '#fff6dc', { p: [0, 0.325, 0.2], r: [0.12, 0, 0], bone: 1 }); legs(c, S, { pant: '#2b2748', len: 1, shoe: sneaker('#30333c', '#e9e9ea', '#8f95a3') });
      c.add(tube([[0.16, 0.655, -0.18], [0.27, 0.67, -0.17], [0.37, 0.58, -0.1], [0.36, 0.43, -0.03], [0.4, 0.33, 0.02]], [0.035, 0.062, 0.078, 0.064, 0.01], 16, 9), H, { bone: 11, rough: 0.3, top: '#45302c' }); c.add(ring(0.045, 0.02, 14, TAU, 6), O, { p: [0.215, 0.668, -0.178], r: [0, Z - 0.1, 0], bone: 11 });
      c.add(roundBox(0.085, 0.055, 0.075, 0.018, 1), '#1d1436', { p: [0.215, 0.245, 0.02], bone: 4, rough: 0.2 }); c.add(roundBox(0.012, 0.042, 0.058, 0.005, 1), '#8dffd6', { p: [0.258, 0.245, 0.02], bone: 4, glow: 1.4 });
      straps(c, '#2b2748', 0.026, 0.108); const o = { bone: 9, rough: 0.45 }; c.add(roundBox(0.5, 0.48, 0.36, 0.035, 2), '#e8692a', { p: [0, 0.38, -0.385], ...o, top: '#f07a38' }); c.add(roundBox(0.515, 0.08, 0.375, 0.025, 1), '#2a2d36', { p: [0, 0.6, -0.385], ...o }); c.add(roundBox(0.51, 0.03, 0.37, 0.01, 1), '#dfe3e8', { p: [0, 0.2, -0.385], ...o }); c.add(tube([[-0.07, 0.635, -0.385], [-0.05, 0.69, -0.385], [0.05, 0.69, -0.385], [0.07, 0.635, -0.385]], 0.016, 8, 6), '#2b2748', o);
      for (const [p, r] of [[[0, 0.37, -0.568], Math.PI], [[0.263, 0.37, -0.385], Z], [[-0.263, 0.37, -0.385], -Z]]) c.in({ p, r: [0, r, 0] }, () => { const b = []; for (let i = 0; i <= 8; i++) { const a = Z + (i / 8) * Math.PI; b.push([Math.sin(a) * 0.1, Math.cos(a) * 0.09]); } c.add(slab(b.concat([[-0.1, 0]]).reverse(), 0.012, 0, false), '#fff1dc', { bone: 9 }); for (const q of [-0.045, 0, 0.045]) c.add(tube([[q, 0.025, 0], [q + 0.012, 0.05, 0], [q - 0.008, 0.075, 0], [q + 0.006, 0.1, 0]], 0.007, 6, 4), '#fff1dc', { bone: 9 }); });
    }, drive(B, x) { const s = x.sit; B[9].rotation.set(wob(x.vsq, 0.01) + (x.anim === 'run' ? Math.sin(x.t * 26) * 0.04 : 0), 0, wob(x.vroll, 0.02)); B[9].scale.set(1, 1, 1 - 0.6 * s); B[11].rotation.set(x.anim === 'run' ? 0.9 + Math.sin(x.t * 26) * 0.15 : wob(x.vhy, 0.03), 0, Math.sin(x.t * 1.8) * 0.06 + clamp(-x.vy * 0.1 + wob(x.vsq, 0.04), -0.3, 0.9) + wob(x.vroll, 0.06)); },
    sig: { every: 5, dur: 2.2, fn(o, k) { const a = arcK(k); o.aLf = lerp(o.aLf, 1.5, a); o.aLo = lerp(o.aLo, -0.42, a); o.fL = lerp(o.fL, 0.65, a); o.sL = 0.45 * a; o.hp += 0.2 * a; o.hy = lerp(o.hy, 0.16, a); o.lR = Math.max(0, Math.sin(k * 2.2 * 16)) * 0.35 * a; o.aRo += 0.7 * a; o.fR += 1.0 * a; }, face: (k) => (k > 0.55 && k < 0.9 ? 'shock' : null) } },

  // ---- giant school bag, two low ponytails, white blouse, navy pinafore, name tag, water bottle, one sock down
  student: { skin: '#f6cba6', puff: 0.12, head: [0.292, 0.262, 0.258], eye: { x: 0.114, y: -0.02, r: 0.074, iris: '#4a2a16' }, lid: 0.08, tilt: -0.06, brow: '#2a1a22', blush: '#ff9488', mouth: { y: -0.135, w: 0.044, gap: 1 }, height: 1.02,
    bones: { 9: [0, 0.4, -0.12, 1], 10: [-0.2, 0.26, 0.05, 1], 11: [0, 0.82, -0.06, 2] },
    build(c, S) {
      const B0 = '#24407a', H = '#1f1619', R = '#c9363f'; skull(c, S, { nose: 0.82, ny: -0.062 }); shell(c, S, H, { ang: 1.72, tip: -0.72, k: 1.055, seg: 24 }); for (let i = -3; i <= 3; i++) c.add(ball(10), i % 2 ? H : '#2c2024', { p: [i * 0.062, 0.838 - Math.abs(i) * 0.012, 0.222 - i * i * 0.0085], r: [0.3, i * 0.22, i * -0.05], s: [0.042, 0.075, 0.034], bone: 2, rough: 0.4 });
      both((s) => { c.add(tube([[s * 0.27, 0.64, -0.1], [s * 0.34, 0.6, -0.08], [s * 0.36, 0.5, -0.05], [s * 0.33, 0.41, -0.03]], [0.035, 0.056, 0.05, 0.01], 10, 8), H, { bone: 11, rough: 0.4, top: '#33262b' }); c.add(ring(0.036, 0.018, 14, TAU, 6), '#24407a', { p: [s * 0.29, 0.632, -0.095], r: [0, Z, s * 0.3], bone: 2, rough: 0.4 }); });
      cloth(c, '#ffffff', 0.2, 0.5, { lift: 0.008, rough: 0.5 }); limbs(c, S, { sleeve: '#ffffff', sl: 0.36 }); c.add(lathe([[0.262, 0.1], [0.27, 0.112], [0.205, 0.215], [0.194, 0.26], [0.001, 0.262]], 24), B0, { bone: 1, rough: 0.45, top: '#2c4c8f' }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.add(cap(0.007, 0.11, 4), '#1a3060', { p: [Math.sin(a) * 0.24, 0.16, Math.cos(a) * 0.24], r: [-0.54, a, 0], order: 'YXZ', bone: 1 }); } cloth(c, B0, 0.24, 0.375, { arc: [-0.62, 1.24], lift: 0.016 }); cloth(c, B0, 0.24, 0.375, { arc: [Math.PI - 0.62, 1.24], lift: 0.016 }); both((s) => { c.add(tube([[s * 0.092, 0.36, 0.142], [s * 0.095, 0.432, 0.095], [s * 0.093, 0.462, 0], [s * 0.095, 0.42, -0.1], [s * 0.09, 0.35, -0.14]], 0.028, 10, 6, 0.4), B0, { bone: 1, rough: 0.45 }); c.add(slab([[-0.045, 0.02], [0.045, 0.03], [0.04, -0.035], [-0.01, -0.04]], 0.012, 0.008, false), '#ffffff', { p: [s * 0.045, 0.44, 0.13], r: [-0.55, s * 0.2, s * 0.25], s: [s, 1, 1], bone: 1 }); }); belt(c, '#1a3060', 0.255, { t: 0.016 });
      legs(c, S, { pant: B0, len: 0.1, shoe: sneaker('#ffffff', '#dfe6f4', '#c9d2ea'), sock: (c2, s, bone, x) => { if (s > 0) c2.add(cyl(0.057, 0.056, 0.07, 12), '#ffffff', { p: [x, 0.088, 0], bone, rough: 0.7 }); else for (const y of [0.066, 0.08]) c2.add(ring(0.05, 0.014, 12, TAU, 5), '#ffffff', { p: [x, y, 0], r: [Z, 0, 0], bone, rough: 0.7 }); } }); c.add(roundBox(0.05, 0.024, 0.014, 0.006, 1), '#ffb088', { p: [-0.086, 0.115, 0.05], r: [0, 0, 0.4], bone: 8 });
      c.add(roundBox(0.07, 0.024, 0.01, 0.004, 1), '#ffffff', { ...onTor(0.345, 0.34, 0.026), bone: 1, rough: 0.3 });
      // the bag
      straps(c, '#b3222f', 0.028); const o = { bone: 9, rough: 0.45 }; c.add(roundBox(0.56, 0.6, 0.3, 0.11, 3), R, { p: [0, 0.47, -0.335], ...o, dark: 0.18, top: '#d64a50' }); c.add(roundBox(0.42, 0.27, 0.12, 0.055), '#a82a33', { p: [0, 0.34, -0.49], ...o }); c.add(cap(0.011, 0.32, 5), '#b3222f', { p: [0, 0.44, -0.556], r: [0, 0, Z], ...o }); c.add(tube([[-0.24, 0.5, -0.45], [-0.2, 0.71, -0.45], [0, 0.755, -0.44], [0.2, 0.71, -0.45], [0.24, 0.5, -0.45]], 0.012, 18, 5), '#ffe9c4', o); c.add(tube([[-0.06, 0.75, -0.3], [-0.05, 0.83, -0.3], [0.05, 0.83, -0.3], [0.06, 0.75, -0.3]], 0.018, 8, 6), '#b3222f', o); for (const [x, k] of [[-0.11, '#5cc8ff'], [0.0, '#ffe14a'], [0.11, '#58d45a']]) c.add(ball(8), k, { p: [x, 0.33, -0.553], s: [0.032, 0.032, 0.01], ...o }); both((s) => c.add(roundBox(0.09, 0.2, 0.17, 0.035), '#d9303f', { p: [s * 0.3, 0.34, -0.33], ...o })); c.add(cyl(0.012, 0.012, 0.46, 6), '#ffd23f', { p: [0.21, 0.75, -0.36], r: [0.05, 0, -0.18], ...o }); c.add(cyl(0.013, 0.003, 0.05, 6), '#ffe9c4', { p: [0.256, 1.0, -0.348], r: [0.05, 0, Math.PI - 0.18], ...o });
      // water bottle on a strap
      c.add(tube([[0.11, 0.45, 0.02], [0.05, 0.4, 0.15], [-0.06, 0.32, 0.2], [-0.17, 0.25, 0.12]], 0.012, 12, 5), '#ffe14a', { bone: 1 }); c.in({ p: [-0.215, 0.2, 0.09], r: [0, 0, -0.08] }, () => { const q = { bone: 10, rough: 0.2 }; c.add(cyl(0.05, 0.05, 0.13, 14), '#2fd0c0', { p: [0, 0, 0], ...q }); c.add(cyl(0.052, 0.052, 0.03, 14), '#ffe14a', { p: [0, -0.01, 0], ...q }); c.add(cyl(0.036, 0.046, 0.04, 12), '#ff7a2f', { p: [0, 0.082, 0], ...q }); c.add(cap(0.011, 0.02, 6), '#ffffff', { p: [0, 0.115, 0], ...q }); });
    }, drive(B, x) { const s = x.sit; B[9].rotation.set(wob(x.vsq, 0.018) + wob(x.vy, 0.05) + (x.anim === 'run' ? Math.sin(x.t * 26) * 0.07 : 0), 0, wob(x.vroll, 0.04)); B[9].scale.set(1, 1, 1 - 0.55 * s); B[10].rotation.set(wob(x.vy, 0.08) + Math.sin(x.t * 2.2) * 0.05, 0, wob(x.vroll, 0.08)); const f = wob(x.vsq, 0.03) - wob(x.vy, 0.06); B[11].rotation.set(f, 0, wob(x.vroll, 0.05)); B[11].scale.set(1 + Math.abs(f) * 0.1, 1 + f * 0.25, 1); },
    sig: { every: 4.5, dur: 2.0, fn(o, k) { const p = (k * 4) % 1, h = k < 0.98 ? 4 * p * (1 - p) : 0, n = Math.floor(k * 4) % 2 ? 1 : -1; o.y += h * 0.1; o.sq += (h - 0.5) * 0.12; o.pitch += 0.16; o.aLf = o.aRf = 0.75; o.fL = o.fR = 1.5; o.aLo = o.aRo = 0.1; o.roll += n * 0.09 * h; o.hr += n * 0.12 * h; o.hp -= 0.12; o.lL = n > 0 ? 0.4 * h : 0; o.lR = n < 0 ? 0.4 * h : 0; }, face: (k) => (k < 0.8 ? 'effort' : null) } },

  // ---- light blue shirt with rolled sleeves, staff pass on a lanyard, bubble tea, power bank
  office: { skin: '#9a623f', puff: 0.05, lip: '#f0a184', head: [0.274, 0.262, 0.252], eye: { x: 0.105, y: -0.002, r: 0.064, iris: '#2a160e' }, lid: 0.34, tilt: -0.14, brow: '#1a1216', browT: 0.019, blush: '#c8593f', bags: 1, mouth: { y: -0.13, w: 0.044 }, height: 1.06, rest: { aRf: 1.0, fR: 0.62, aRo: 0.02 }, up: { aRo: -0.7, sR: 0.3 },
    bones: { 9: [0.13, 0.2, -0.13, 1], 10: [-0.165, 0.2, 0.05, 6], 11: [0, 0.4, 0.16, 1] },
    build(c, S) {
      const V = '#2f6f8f', SH = '#a9c8e8', H = '#1c141c'; skull(c, S, { ny: -0.048 }); shell(c, S, H, { ang: 1.55, tip: -0.62, k: 1.045, seg: 24 }); c.add(tube([[0.19, 0.85, 0.15], [0.07, 0.9, 0.18], [-0.09, 0.905, 0.165], [-0.2, 0.845, 0.12]], [0.022, 0.045, 0.045, 0.022], 12, 9), H, { bone: 2, rough: 0.28, top: '#3a2a3c' }); c.add(tube([[0.19, 0.87, 0.06], [0.05, 0.93, 0.08], [-0.11, 0.93, 0.055], [-0.21, 0.86, 0.02]], [0.03, 0.055, 0.055, 0.03], 12, 8), H, { bone: 2, rough: 0.28, top: '#3a2a3c' }); both((s) => { c.add(roundBox(0.03, 0.1, 0.05, 0.012, 1), H, { p: [s * 0.262, 0.71, 0.055], bone: 2, rough: 0.6 });  });
      cloth(c, '#2c3566', 0.1, 0.22, { lift: 0.006 }); cloth(c, SH, 0.2, 0.5, { lift: 0.012, rough: 0.45, top: '#bcd6f0' }); belt(c, '#6b3f22', 0.212, { t: 0.015 }); c.add(roundBox(0.05, 0.036, 0.018, 0.008, 1), PAL.gold, { p: [0, 0.212, 0.205], bone: 1, metal: 0.7, rough: 0.2 }); limbs(c, S, { sleeve: SH, sl: 0.6, roll: '#bcd6f0' }); for (let i = 0; i < 3; i++) c.add(ball(6), '#ffffff', { p: [0.0, 0.4 - i * 0.058, 0.158 + i * 0.024], s: 0.0095, bone: 1 }); both((s) => { c.add(slab([[-0.055, 0.035], [0.045, 0.05], [0.05, -0.03], [0, -0.055]], 0.012, 0.008, false), '#ffffff', { p: [s * 0.05, 0.444, 0.115], r: [-0.55, s * 0.25, s * 0.2], s: [s, 1, 1], bone: 1, rough: 0.45 }); c.add(tube([[s * 0.085, 0.452, 0.06], [s * 0.07, 0.4, 0.158], [s * 0.012, 0.31, 0.202]], 0.0135, 8, 6, 0.6), V, { bone: 1, rough: 0.5 }); }); legs(c, S, { pant: '#2c3566', len: 1, shoe: sneaker('#7a4424', '#2a1a16', '#b98a5a') });
      c.add(roundBox(0.096, 0.125, 0.016, 0.012, 1), '#ffffff', { p: [0, 0.248, 0.222], r: [-0.06, 0, 0], bone: 11, rough: 0.2 }); c.add(roundBox(0.098, 0.03, 0.019, 0.006, 1), V, { p: [0, 0.294, 0.22], r: [-0.06, 0, 0], bone: 11 }); c.add(ball(8), S.skin, { p: [0, 0.258, 0.232], s: [0.022, 0.024, 0.006], bone: 11 }); for (const y of [0.219, 0.204]) c.add(boxG(0.055, 0.007, 0.004), '#8f9ac0', { p: [0, y, 0.234], bone: 11 });
      // power bank in the back pocket
      c.add(roundBox(0.095, 0.15, 0.04, 0.016, 1), '#38d6a8', { p: [0.125, 0.215, -0.168], r: [0.12, -0.6, 0.1], bone: 1 }); for (let i = 0; i < 3; i++) c.add(ball(6), i ? '#ffffff' : '#ff4a4a', { p: [0.118 + i * 0.016, 0.262, -0.192 + i * 0.007], s: 0.007, bone: 1, glow: 1.6 });
      // bubble tea
      c.in({ p: [-0.165, 0.2, 0.05] }, () => { const o = { bone: 10 }; c.add(cyl(0.076, 0.058, 0.17, 18), '#c98a55', { p: [0, 0.03, 0], ...o, rough: 0.1, top: '#f3cf9e', glow: 0.06 }); c.add(cyl(0.0775, 0.075, 0.03, 18), '#fff2da', { p: [0, 0.115, 0], ...o, rough: 0.12 }); c.add(cyl(0.08, 0.08, 0.012, 18), V, { p: [0, 0.134, 0], ...o, rough: 0.2 }); for (let i = 0; i < 13; i++) { const a = i * 2.4, y = -0.045 + (i % 3) * 0.021; c.add(ball(6), '#2a1410', { p: [Math.sin(a) * (0.058 + (y + 0.05) * 0.1), y, Math.cos(a) * (0.058 + (y + 0.05) * 0.1)], s: 0.0145, ...o, rough: 0.1 }); } c.add(cap(0.0135, 0.2, 7), '#2f6f8f', { p: [0.018, 0.17, 0.0], r: [0.06, 0, -0.16], ...o, rough: 0.25 }); });
    }, drive(B, x) { hang(B, 10, 5, 6, x.sig * -0.12 + wob(x.vy, 0.02), wob(x.vroll, 0.03)); const s = x.sit; B[9].rotation.set(clamp(-x.rootY * 0.5, -0.4, 0.2) * 0, Math.sin(x.t * 1.2) * 0.1 + (x.anim === 'run' ? Math.sin(x.t * 13) * 0.4 : 0) + wob(x.vroll, 0.1), 0); B[9].scale.setScalar(1 - 0.6 * s); B[11].rotation.set(clamp(x.pitch * -0.8 - wob(x.vy, 0.05), -0.5, 0.4), 0, Math.sin(x.t * 2) * 0.05 + wob(x.vroll, 0.1)); },
    sig: { every: 5, dur: 2.8, fn(o, k) { const a = arcK(k, 0.16, 0.84); o.aRf = lerp(o.aRf, 1.12, a); o.aRo = lerp(o.aRo, -0.5, a); o.fR = lerp(o.fR, 0.45, a); o.sR = 0.75 * a; o.hp += 0.1 * a + (k > 0.3 && k < 0.7 ? Math.sin(k * 60) * 0.02 : 0); o.hy = lerp(o.hy, -0.1, a); o.sq += k > 0.7 && k < 0.9 ? 0.06 : 0; }, move: (k) => arcK(k, 0.16, 0.84), face: (k) => (k > 0.22 && k < 0.72 ? 'blink' : k > 0.75 && k < 0.95 ? 'joy' : null) } },

  // ---- dusty teal tudung, batik baju kurung, tray of kueh. She has decided you are hungry.
  makcik: { skin: '#c98c5e', puff: 0.11, head: [0.278, 0.258, 0.25], eye: { x: 0.102, y: 0.0, r: 0.06, iris: '#3a1e12' }, lid: 0.22, tilt: -0.1, brow: '#4a2a1e', lash: 1, blush: '#f08468', mouth: { y: -0.118, w: 0.062 }, height: 1.06, rest: { aLf: 1.05, fL: 0.5, aLo: -0.2, sL: 0.1 }, up: { aLo: -0.95, sL: 0.5 },
    bones: { 9: [0.165, 0.19, 0.05, 4], 10: [0, 0.42, 0, 1], 11: [0, 0.86, 0, 2] },
    build(c, S) {
      const T = '#2f7f7a', T2 = '#43968f', T3 = '#256762', D = '#7a3350'; skull(c, S, { ears: false, ny: -0.04 }); const an = 0.98, k = [1.115, 1.13, 1.1]; const hood = new THREE.SphereGeometry(1, sg(30, 12), sg(16, 8), 0, TAU, an, Math.PI - an).rotateX(Z); c.add(hood, T, { p: [0, HC[1] - 0.006, HC[2] - 0.006], s: S.head.map((v, i) => v * k[i]), bone: 2, rough: 0.5, top: T2 }); { const R0 = Math.sin(an), P0 = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU; P0.push([Math.sin(a) * R0 * S.head[0] * 1.105, HC[1] - 0.006 + Math.cos(a) * R0 * S.head[1] * 1.12, HC[2] + Math.cos(an) * S.head[2] * 1.1 - 0.006 + 0.012 * Math.cos(a)]); } c.add(tube(P0, 0.026, 30, 7), T2, { bone: 2, rough: 0.45 }); }
      // drape over the shoulders, with folds and a gold pin
      c.add(lathe([[0.265, 0.268], [0.272, 0.285], [0.235, 0.36], [0.19, 0.44], [0.17, 0.5], [0.15, 0.54]], 26), T, { bone: 1, rough: 0.5, top: T2, s: [1, 1, 0.92] }); for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; c.add(tube([[Math.sin(a) * 0.17, 0.5, Math.cos(a) * 0.16], [Math.sin(a * 1.15) * 0.225, 0.4, Math.cos(a * 1.15) * 0.205], [Math.sin(a * 1.3) * 0.27, 0.285, Math.cos(a * 1.3) * 0.25]], [0.007, 0.0095, 0.006], 6, 5), i % 2 ? T3 : T2, { bone: 1, rough: 0.5 }); } for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; c.add(ball(6), i % 2 ? '#d9b36a' : '#43968f', { p: [Math.sin(a) * 0.27, 0.292, Math.cos(a) * 0.248], s: 0.012, bone: 1 }); } for (const a of [Math.PI - 0.5, Math.PI, Math.PI + 0.5]) c.add(tube([[Math.sin(a) * 0.17, 0.5, Math.cos(a) * 0.16], [Math.sin(a) * 0.24, 0.4, Math.cos(a) * 0.218], [Math.sin(a) * 0.272, 0.285, Math.cos(a) * 0.25]], [0.007, 0.0095, 0.006], 6, 5), T3, { bone: 1, rough: 0.5 }); c.add(flower(), PAL.gold, { p: [0.055, 0.44, 0.182], r: [-0.45, 0.3, 0], s: 0.034, bone: 1, metal: 0.6, rough: 0.2 }); c.add(ball(8), '#ff5a7a', { p: [0.057, 0.445, 0.193], s: 0.014, bone: 1, glow: 0.3 });
      c.add(lathe([[0.001, 0.062], [0.235, 0.062], [0.245, 0.078], [0.215, 0.17], [0.196, 0.26], [0.16, 0.38], [0.001, 0.42]], 24), D, { bone: 1, rough: 0.5, dark: 0.14 }); for (let i = 0; i < 16; i++) { const a = (i % 8) * 0.785 + (i < 8 ? 0 : 0.39), y = i < 8 ? 0.128 : 0.2; c.add(flower(), i % 2 ? '#e8c98a' : '#d98a9a', { p: [Math.sin(a) * (i < 8 ? 0.236 : 0.214), y, Math.cos(a) * (i < 8 ? 0.236 : 0.214)], r: [-0.25, a, 0], order: 'YXZ', s: [0.027, 0.027, 0.03], bone: 1 }); }
      for (const [y, q] of [[0.074, 0.25], [0.094, 0.244]]) c.add(ring(q, 0.0075, 30, TAU, 5), '#d9b36a', { p: [0, y, 0], r: [Z, 0, 0], bone: 1, metal: 0.35, rough: 0.35 });
      limbs(c, S, { sleeve: D, sl: 0.95 }); legs(c, S, { pant: D, len: 0.9, shoe: slipper('#5a3a2c', '#d9b36a', S.skin) });
      // tray of kueh: lapis, ondeh ondeh, ang ku, dadar, pulut tai tai
      c.in({ p: [0.12, 0.235, 0.17] }, () => { const o = { bone: 9 }; c.add(cyl(0.185, 0.165, 0.02, 26), '#c9ccd2', { ...o, rough: 0.16, metal: 0.5 }); c.add(ring(0.186, 0.013, 26, TAU, 6), '#e6e8ec', { ...o, p: [0, 0.012, 0], r: [Z, 0, 0], rough: 0.16 }); c.add(cyl(0.155, 0.155, 0.012, 20), '#2e9e4a', { ...o, p: [0, 0.012, 0], rough: 0.4 });
        for (const [x, z, r0] of [[-0.08, 0.065, 0.3], [-0.02, 0.095, -0.1]]) c.in({ p: [x, 0.02, z], r: [0, r0, 0] }, () => { ['#ff5a8a', '#fff1dc', '#ff8fb8', '#fff1dc', '#ff3f6a'].forEach((q, i) => c.add(boxG(0.058, 0.0135, 0.045), q, { ...o, p: [0, 0.007 + i * 0.0135, 0], rough: 0.2 })); }); for (const [x, z] of [[0.065, 0.085], [0.11, 0.045], [0.075, 0.025], [0.09, 0.06]]) c.add(ball(10), '#58c23a', { ...o, p: [x, x === 0.09 ? 0.078 : 0.045, z], s: 0.031, rough: 0.7, top: '#c8f0a0' }); for (const [x, z] of [[-0.105, -0.01], [-0.045, 0.012]]) { c.add(ball(12), '#ff5a1f', { ...o, p: [x, 0.036, z], s: [0.036, 0.026, 0.036], rough: 0.14 }); c.add(ring(0.019, 0.004, 8, TAU, 4), '#ffb06a', { ...o, p: [x, 0.058, z], r: [Z, 0, 0] }); } for (let i = 0; i < 3; i++) c.add(cap(0.02, 0.055, 8), i === 1 ? '#a8dc6a' : '#8fce4a', { ...o, p: [-0.055 + i * 0.043, 0.04, -0.075 - (i === 1 ? 0.012 : 0)], r: [Z, 0, 0.25], rough: 0.4 }); for (const [x, z] of [[0.09, -0.055], [0.045, -0.02]]) { c.add(roundBox(0.05, 0.034, 0.05, 0.01, 1), '#4f7dff', { ...o, p: [x, 0.037, z], r: [0, 0.4, 0], rough: 0.3 }); c.add(ball(8), '#ffc23f', { ...o, p: [x, 0.06, z], s: [0.018, 0.01, 0.018] }); } });
    }, drive(B, x) { hang(B, 9, 3, 4, wob(x.vy, 0.02), wob(x.vroll, 0.03)); },
    sig: { every: 5, dur: 2.6, fn(o, k) { const a = arcK(k), w = Math.sin(k * 2.6 * 7); o.aLf = lerp(o.aLf, 1.42, a); o.fL = lerp(o.fL, 0.1, a); o.aLo = lerp(o.aLo, -0.1 + w * 0.06, a); o.sL = lerp(o.sL, 0.8, a); o.aRf = lerp(o.aRf, 1.1, a); o.aRo = lerp(o.aRo, 0.35, a); o.fR = 0.5 * a; o.pitch += 0.13 * a; o.hr += 0.16 * a + w * 0.03 * a; o.hp -= 0.12 * a; o.y += Math.abs(w) * 0.02 * a; }, face: (k) => (k > 0.12 && k < 0.9 ? 'joy' : null) } },

  // ---- aero helmet, wrap-around shades, very bright lycra, banana in the back pocket
  cyclist: { skin: '#c47f4e', puff: 0.02, head: [0.262, 0.262, 0.25], slim: 0.86, shades: 1, eye: { x: 0.1, y: -0.004, r: 0.062, iris: '#4a2c18' }, lid: 0.2, tilt: 0.06, brow: '#d8d4de', browT: 0.021, blush: '#e07048', mouth: { y: -0.138, w: 0.052, smirk: 1 }, height: 1.08,
    bones: { 9: [0, 0.24, -0.16, 1], 10: [0, 0.2, 0, 1], 11: [0, 0.86, -0.1, 2] },
    build(c, S) {
      const N = '#f2f4f5', R = '#c8313a', K = '#1b1730', G = '#dcd8e4', sl = [0.9, 1, 0.88]; skull(c, S, { nose: 1.15, ny: -0.066, ear: 1.0 }); both((s) => c.add(ball(10), G, { p: [s * 0.25, 0.665, 0.035], s: [0.026, 0.068, 0.04], bone: 2, rough: 0.7 })); c.add(ball(12), G, { p: [0, 0.505, 0.215], s: [0.045, 0.04, 0.035], bone: 2, rough: 0.7 }); both((s) => c.add(tube([[s * 0.008, 0.598, 0.272], [s * 0.045, 0.592, 0.262], [s * 0.078, 0.572, 0.238]], [0.017, 0.016, 0.006], 6, 6), G, { bone: 2, rough: 0.6 }));
      // teardrop helmet
      const hm = new THREE.SphereGeometry(1, sg(30, 12), sg(14, 7), 0, TAU, 0, 1.72); { const p = hm.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); if (z < 0) { const q = -z; p.setZ(i, z * (1 + 0.85 * q * q)); p.setX(i, p.getX(i) * (1 - 0.5 * q * q)); p.setY(i, y * (1 - 0.12 * q) + 0.16 * q * q); } } hm.computeVertexNormals(); } c.add(hm, '#f2f4f5', { p: [0, 0.8, 0.0], s: [0.298, 0.25, 0.295], r: [-0.3, 0, 0], bone: 2, rough: 0.12 }); c.add(ring(0.297, 0.014, 26, Math.PI, 6), '#ffffff', { p: [0, 0.795, 0.0], r: [Z - 0.3, 0, 0], bone: 2, rough: 0.3 });
      for (const x of [-1, 0, 1]) c.add(tube([[x * 0.12, 0.985 - Math.abs(x) * 0.03, 0.21], [x * 0.125, 1.058 - Math.abs(x) * 0.035, 0.02], [x * 0.085, 1.005 - Math.abs(x) * 0.02, -0.2], [x * 0.02, 0.9, -0.44]], [0.014, 0.034, 0.03, 0.01], 12, 7, 0.55), x ? K : R, { bone: 2, rough: 0.2 }); both((s) => c.add(tube([[s * 0.27, 0.76, 0.02], [s * 0.235, 0.6, 0.06], [s * 0.11, 0.462, 0.1], [0, 0.44, 0.11]], 0.0095, 10, 5), K, { bone: 2 }));
      c.add(lathe(smoothPts(TOR, 10), 18), S.skin, { bone: 1, s: [0.8, 1, 0.8] }); cloth(c, N, 0.185, 0.5, { lift: 0.008, s: sl, rough: 0.3 }); cloth(c, R, 0.4, 0.5, { lift: 0.014, s: sl, rough: 0.3 }); belt(c, R, 0.285, { t: 0.024, s: sl }); belt(c, '#ffffff', 0.248, { t: 0.011, s: sl }); c.add(ring(0.066, 0.02, 18, TAU, 6), K, { p: [0, 0.465, 0.01], r: [Z + 0.15, 0, 0], bone: 1 }); c.add(cap(0.008, 0.11, 5), K, { p: [0, 0.395, 0.152], r: [0.35, 0, 0], bone: 1 }); limbs(c, S, { sleeve: N, sl: 0.46, roll: R, slim: 0.86, hand: K }); both((s) => { for (let i = -1; i <= 1; i++) c.add(ball(6), S.skin, { p: [s * 0.165 + i * 0.024, 0.158, 0.028], s: 0.019, bone: s > 0 ? 4 : 6 }); });
      cloth(c, K, 0.1, 0.215, { lift: 0.006, s: sl, rough: 0.22 }); legs(c, S, { pant: K, len: 0.62, shoe: sneaker(N, K, R), sock: (c2, s, bone, x) => c2.add(cyl(0.056, 0.056, 0.036, 12), '#ffffff', { p: [x, 0.078, 0], bone }) }); both((s) => c.add(ring(0.077, 0.0095, 16, TAU, 5), N, { p: [s * 0.084, 0.098, 0.002], r: [Z, 0, 0], bone: s > 0 ? 7 : 8 }));
      // back pocket: banana, bottle
      c.add(roundBox(0.24, 0.1, 0.05, 0.022, 1), R, { p: [0, 0.255, -0.165], bone: 1, rough: 0.35 }); for (const x of [-0.045, -0.015]) c.add(tube([[x, 0.27, -0.19], [x - 0.02, 0.35, -0.215], [x - 0.06, 0.42, -0.2], [x - 0.085, 0.45, -0.185]], [0.022, 0.027, 0.02, 0.008], 8, 7), '#ffdf2e', { bone: 9, rough: 0.4 }); c.add(cyl(0.036, 0.036, 0.13, 12), '#35c7ff', { p: [0.068, 0.32, -0.19], bone: 9, rough: 0.2 }); c.add(cyl(0.024, 0.034, 0.035, 10), '#ffffff', { p: [0.068, 0.4, -0.19], bone: 9 });
    }, drive(B, x) { B[9].rotation.set(wob(x.vsq, 0.015), 0, wob(x.vroll, 0.03)); },
    sig: { every: 5, dur: 2.8, fn(o, k) { const a = arcK(k), b = Math.sin(k * 2.8 * 6) * 0.05 * a; o.lL = 0.72 * a; o.lR = -0.85 * a; o.pitch += 0.3 * a + b; o.y -= 0.05 * a; o.aLf = lerp(o.aLf, 1.2, a); o.aRf = lerp(o.aRf, 1.2, a); o.aLo = lerp(o.aLo, 0.1, a); o.aRo = lerp(o.aRo, 0.1, a); o.fL = o.fR = 0.25 * a; o.hp -= 0.3 * a; o.sq += b * 0.6; }, face: (k) => (k > 0.15 && k < 0.8 ? 'effort' : k >= 0.8 && k < 0.97 ? 'joy' : null) } },
};
const SPECS = { ...CRITTER_SPECS, ...PEOPLE }, isP = (id) => !!PEOPLE[id];
// Eyes, brows and mouth of a person, one merged mesh per face
function buildFaceP(S, F) {
  const c = new Clay(), E = S.eye, ink = '#1a0f1c', sk = S.skin, lid = shade(sk, -0.045), big = F === 'shock' ? 1.24 : 1; both((s) => {
    const e = onHead(S, s * E.x, E.y, -E.r * 0.2), r = E.r * big, hide = S.shades && (F === 'normal' || F === 'joy' || F === 'blink' || F === 'effort');
    if (!hide) {
      if (F === 'joy' || F === 'blink') c.in({ p: onHead(S, s * E.x, E.y, 0.01).p, q: e.q }, () => c.add(ring(E.r * 0.82, E.r * (F === 'joy' ? 0.22 : 0.15), 16, Math.PI * 0.84, 8), ink, { r: [0, 0, F === 'joy' ? Math.PI * 0.08 : Math.PI * 1.08], s: [1, F === 'joy' ? 1.0 : 0.42, 1], p: [0, F === 'joy' ? -E.r * 0.35 : E.r * 0.1, 0], bone: 2, rough: 0.2 }));
      else c.in({ p: e.p, q: e.q, s: [r * 0.94, r * 1.16, r * 0.6] }, () => {
        const cone = (dx, dy) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-dy, dx, 0)), sm = F === 'shock' ? 0.55 : 1, L = cone(F === 'shock' ? 0 : -s * 0.08, F === 'sulk' ? -0.2 : F === 'effort' ? 0.04 : -0.02);
        c.add(ball(20), '#fffdf8', { bone: 2, rough: 0.1, glow: 0.12 }); c.add(dome(1.02 * sm, 20), E.iris, { q: L, s: 1.02, bone: 2, rough: 0.1, glow: 0.12, top: shade(E.iris, -0.05) }); c.add(dome(0.68 * sm, 18), '#0d0710', { q: L, s: 1.045, bone: 2, rough: 0.06 });
        c.add(dome(0.28, 12, 3), '#ffffff', { q: cone(0.3 - s * 0.08, 0.4), s: 1.075, bone: 2, glow: 1.2, rough: 0.2 }); c.add(dome(0.13, 10, 3), '#ffffff', { q: cone(-0.34 - s * 0.05, -0.38), s: 1.075, bone: 2, glow: 0.9, rough: 0.2 });
        const cover = F === 'shock' ? 0 : F === 'sulk' ? 0.6 : F === 'effort' ? 0.5 : S.lid; if (cover > 0.03) { const a = Math.acos(1 - cover), tl = F === 'sulk' ? -0.3 : F === 'effort' ? 0.24 : S.tilt || 0; c.add(new THREE.SphereGeometry(1, sg(22, 9), 6, 0, TAU, 0, a), lid, { r: [0.3, 0, s * tl], s: 1.09, bone: 2, rough: 0.4 }); } if (F === 'effort') c.add(new THREE.SphereGeometry(1, sg(20, 9), 5, 0, TAU, 0, 0.8), lid, { r: [Math.PI - 0.3, 0, 0], s: 1.08, bone: 2, rough: 0.4 });
      });
      if (S.lash && F !== 'joy' && F !== 'blink') c.in({ p: e.p, q: e.q }, () => { for (let i = 0; i < 2; i++) c.add(cap(0.006, 0.022, 5), ink, { p: [s * r * (0.92 - i * 0.12), r * (0.55 + i * 0.34), r * 0.42], r: [0, 0, s * (-1.05 + i * 0.35)], bone: 2 }); });
      if (S.bags && F !== 'joy') { const b = onHead(S, s * E.x, E.y - E.r * 1.35, 0.0); c.in({ p: b.p, q: b.q }, () => c.add(ring(E.r * 0.72, 0.0065, 12, Math.PI * 0.6, 5), shade(sk, -0.1), { r: [0, 0, Math.PI * 1.2], s: [1, 0.55, 1], p: [0, E.r * 0.55, 0], bone: 2 })); }
    }
    const bl = onHead(S, s * (E.x + 0.072), E.y - (F === 'joy' ? 0.074 : 0.084), -0.005), bk = F === 'joy' ? 1.25 : F === 'effort' ? 1.35 : 1; c.add(ball(12), F === 'effort' ? mix(S.blush, '#ff3a3a', 0.35) : S.blush, { p: bl.p, q: bl.q, s: [0.04 * bk, 0.026 * bk, 0.011], bone: 2, rough: 0.5 });
    const up = { shock: 0.052, sulk: -0.006, joy: 0.03, effort: -0.03 }[F] || 0.012, tl = { sulk: 0.46, shock: 0.26, effort: -0.36, joy: 0.12 }[F], b = onHead(S, s * E.x * 1.04, Math.min(S.head[1] * 0.84, E.y + E.r * 1.36 + up + (S.shades ? 0.018 : 0)), 0.01), bt = S.browT || 0.0145, bw = E.r * 1.05; c.in({ p: b.p, q: b.q }, () => c.add(tube([[-bw * 0.75, 0, 0], [0, bw * 0.16, 0.006], [bw * 0.75, 0, 0]], [bt * 0.75, bt, bt * 0.75], 6, 7), S.brow, { r: [0, 0, -s * (tl == null ? (S.tilt || 0) * -1.5 + 0.04 : tl)], bone: 2, rough: 0.55 }));
  });
  if (S.shades) { // wrap-around lens: on for business, up for a shock, down the nose for a sulk
    const put = F === 'shock' ? [0.62, 0.86] : F === 'sulk' ? [1.66, 1.92] : [1.31, 1.75], G = new THREE.SphereGeometry(1, sg(26, 12), 6, -Math.PI / 2 - 1.2 + Math.PI, 2.4, put[0], put[1] - put[0]); { const gp = G.attributes.position; for (let i = 0; i < gp.count; i++) { const e = Math.abs(gp.getX(i)); gp.setY(i, gp.getY(i) * 1 + (gp.getY(i) > Math.cos((put[0] + put[1]) / 2) ? -1 : 1) * 0.07 * e * e * e); } G.computeVertexNormals(); c.add(G, '#1b2233', { p: HC, s: S.head.map((q) => q * 1.12), bone: 2, rough: 0.03, metal: 0.15, top: '#56708f', glow: 0.1 }); const rim = (a) => { const P0 = []; for (let i = 0; i <= 14; i++) { const p = -1.2 + (i / 14) * 2.4; const e = Math.abs(Math.sin(p) * Math.sin(a)); P0.push([Math.sin(p) * Math.sin(a) * S.head[0] * 1.125, HC[1] + (Math.cos(a) + (a === put[0] ? -1 : 1) * 0.07 * e * e * e) * S.head[1] * 1.12, HC[2] + Math.cos(p) * Math.sin(a) * S.head[2] * 1.125]); } c.add(tube(P0, 0.016, 18, 6), '#15112a', { bone: 2, rough: 0.2 }); }; rim(put[0]); rim(put[1]); if (F !== 'shock' && F !== 'sulk') both((s) => { const g = onHead(S, s * 0.098 + 0.035, 0.03, 0.046); c.add(roundBox(0.022, 0.062, 0.006, 0.003, 1), '#ffffff', { p: g.p, q: g.q, bone: 2, glow: 1.1 }); }); }
  }
  const M = S.mouth, w = M.w, m = onHead(S, 0, M.y, 0.004), red = '#7a1024', tongue = '#ff7a86', lip = S.lip || shade(sk, -0.26); c.in({ p: m.p, q: m.q, s: F === 'joy' ? 1.42 : F === 'effort' ? 1.36 : F === 'shock' ? 1.3 : 1.22 }, () => {
    if (F === 'joy') { const g = new THREE.SphereGeometry(1, sg(18, 9), 8, 0, TAU, Math.PI * 0.46, Math.PI * 0.54); c.add(g, red, { p: [0, 0.018, -0.004], s: [w * 1.3, w * 1.42, w * 0.42], bone: 2, rough: 0.3 }); c.add(ball(12), tongue, { p: [0, -w * 0.78, w * 0.12], s: [w * 0.75, w * 0.48, w * 0.34], bone: 2 }); if (M.gap) both((s) => c.add(roundBox(w * 0.62, w * 0.36, w * 0.28, w * 0.1, 1), '#ffffff', { p: [s * w * 0.52, 0.004, w * 0.24], bone: 2 })); else c.add(roundBox(w * 1.85, w * 0.36, w * 0.28, w * 0.1), '#ffffff', { p: [0, 0.004, w * 0.24], bone: 2 }); if (S.lash) c.add(tube([[-w * 1.3, 0.02, 0], [0, 0.02, w * 0.42], [w * 1.3, 0.02, 0]], 0.008, 8, 5), lip, { bone: 2 }); }
    else if (F === 'shock') { c.add(ball(16), red, { p: [0, -0.012, 0], s: [w * 0.66, w * 0.95, w * 0.35], bone: 2, rough: 0.3 }); c.add(ring(w * 0.7, w * 0.13, 18, TAU, 6), lip, { p: [0, -0.012, w * 0.08], s: [1, 1.42, 1], bone: 2 }); c.add(ball(8), tongue, { p: [0, -w * 0.75, w * 0.16], s: [w * 0.4, w * 0.25, w * 0.2], bone: 2 }); }
    else if (F === 'effort') { c.add(roundBox(w * 1.95, w * 0.92, w * 0.4, w * 0.3), red, { bone: 2 }); c.add(roundBox(w * 1.75, w * 0.68, w * 0.44, w * 0.2), '#ffffff', { p: [0, 0, 0.003], bone: 2, rough: 0.2 }); for (let i = -1; i <= 1; i++) c.add(boxG(0.0045, w * 0.66, 0.004), '#a8909a', { p: [i * w * 0.42, 0, w * 0.225 + 0.003], bone: 2 }); c.add(boxG(w * 1.7, 0.0045, 0.004), '#a8909a', { p: [0, 0, w * 0.225 + 0.003], bone: 2 }); }
    else if (F === 'sulk') { c.add(ring(w * 0.92, 0.0105, 16, Math.PI * 0.62, 6), lip, { p: [0, -w * 0.95, 0.004], r: [0, 0, Math.PI * 0.19], bone: 2 }); c.add(ball(8), shade(sk, -0.05), { p: [0, -w * 0.5, 0.0], s: [w * 0.5, w * 0.2, 0.012], bone: 2 }); }
    else { c.add(ring(w, 0.0105, 18, Math.PI * 0.62, 6), lip, { p: [0, w * 0.74, 0.005], r: [0, 0, Math.PI * 1.19 + (M.smirk ? 0.2 : 0)], bone: 2, rough: 0.35 }); both((s) => { if (M.smirk && s < 0) return; c.add(ball(6), shade(sk, -0.12), { p: [s * w * 0.86, w * (M.smirk ? 0.42 : 0.22), 0.0], s: [0.011, 0.013, 0.008], bone: 2 }); }); }
  }); return c.geometry(true);
}
// Eyes, brows and mouth, one merged mesh per face
function buildFace(id, face) {
  if (isP(id)) return buildFaceP(SPECS[id], face); if (face === 'effort') face = 'sulk';
  const S = SPECS[id], c = new Clay(), E = S.eye, F = { normal: {}, joy: {}, shock: {}, sulk: {}, blink: {} }[face] ? face : 'normal', ink = '#160c1e', big = F === 'shock' ? 1.22 : F === 'normal' ? 1.04 : 1;
  for (const s of [1, -1]) {
    const e = onHead(S, s * E.x, E.y, -E.r * 0.12), r = E.r * big, base = { p: e.p, q: e.q, s: [r, r * 1.14, r * 0.62] };
    if (F === 'joy' || F === 'blink') { c.in({ p: onHead(S, s * E.x, E.y, 0.012).p, q: e.q }, () => c.add(ring(E.r * 0.8, E.r * (F === 'joy' ? 0.23 : 0.17), 16, Math.PI * 0.86, 8), ink, { r: [0, 0, F === 'joy' ? Math.PI * 0.07 : Math.PI * 1.07], s: [1, F === 'joy' ? 1.05 : 0.45, 1], p: [0, F === 'joy' ? -E.r * 0.35 : E.r * 0.05, 0], bone: 2, rough: 0.2 })); if (F === 'joy') { const b = onHead(S, s * (E.x + 0.06), E.y - 0.095, -0.006); c.add(ball(12), '#ff8f8f', { p: b.p, q: b.q, s: [0.036, 0.022, 0.012], bone: 2 }); } continue; }
    c.in(base, () => {
      const cone = (dx, dy) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-dy, dx, 0)), sm = F === 'shock' ? 0.52 : 1, L = cone(F === 'shock' ? 0 : -s * 0.07, F === 'sulk' ? -0.16 : 0.0);
      c.add(ball(20), '#ffffff', { bone: 2, rough: 0.12, glow: 0.1 }); c.add(dome(0.86 * sm, 20), E.iris, { q: L, s: 1.02, bone: 2, rough: 0.12, glow: 0.12 }); c.add(dome(0.62 * sm, 20), ink, { q: L, s: E.slit ? [1.035 * E.slit + 0.12, 1.045, 1.045] : 1.045, bone: 2, rough: 0.08 });
      c.add(dome(0.23, 12, 3), '#ffffff', { q: cone(0.3 - s * 0.07, 0.36), s: 1.075, bone: 2, glow: 1.2, rough: 0.2 }); c.add(dome(0.11, 10, 3), '#ffffff', { q: cone(-0.32 - s * 0.05, -0.34), s: 1.075, bone: 2, glow: 0.9, rough: 0.2 });
      const cover = F === 'shock' ? 0 : F === 'sulk' ? 0.62 : S.lid || 0.15; if (cover > 0.03) { const a = Math.acos(1 - cover * 1.0), tilt = F === 'sulk' ? -0.34 : (S.tilt || 0) * -1; c.add(new THREE.SphereGeometry(1, 22, 6, 0, TAU, 0, a), S.lidCol || shade(S.body, -0.07), { r: [0.3, 0, s * tilt], s: 1.09, bone: 2 }); }
    });
    if (S.brow) { const up = F === 'shock' ? 0.05 : F === 'sulk' ? -0.012 : 0.02, b = onHead(S, s * E.x * 1.02, Math.min(S.head[1] * 0.86, E.y + E.r * 1.18 + up), 0.012), tl = F === 'sulk' ? 0.42 : F === 'shock' ? -0.28 : (S.tilt || 0) * 1.3 + 0.06; if (id !== 'macaque' && id !== 'otter' || F !== 'normal') c.in({ p: b.p, q: b.q }, () => c.add(cap(0.0155, E.r * 0.95, 8, 2), S.brow, { r: [0, 0, Math.PI / 2 + s * tl], bone: 2, rough: 0.5 })); }
  }
  const red = '#7a1024', tongue = '#ff7a86';
  if (S.beak) { // lower half of the beak opens
    const B = S.beak, open = { normal: 0.08, joy: 0.62, shock: 0.8, sulk: 0.02, blink: 0.08 }[F];
    c.in({ p: [0, B.y - 0.012, B.z - 0.03], r: [open, 0, 0] }, () => { c.add(ball(16), shade(B.col, -0.07), { p: [0, -0.012, B.l * 0.5], s: [B.w * 0.86, B.h * 0.72, B.l * 0.62], bone: 2, rough: 0.25 }); if (open > 0.3) c.add(ball(12), tongue, { p: [0, B.h * 0.34, B.l * 0.5], s: [B.w * 0.55, B.h * 0.4, B.l * 0.45], bone: 2 }); }); if (open > 0.3) c.add(ball(12), red, { p: [0, B.y - 0.012, B.z + 0.0], r: [open * 0.5, 0, 0], s: [B.w * 0.8, B.h * 1.1, B.l * 0.4], bone: 2 });
  } else {
    const M = S.mouth, w = M.w; c.in({ p: [0, M.y, M.z], r: [M.wide ? 0.35 : 0.22, 0, 0] }, () => {
      if (F === 'joy') { const g = new THREE.SphereGeometry(1, 18, 8, 0, TAU, Math.PI * 0.46, Math.PI * 0.54); c.add(g, red, { p: [0, 0.012, 0], s: [w * 1.25, w * 1.5, w * 0.55], bone: 2, rough: 0.3 }); c.add(ball(12), tongue, { p: [0, -w * 0.82, w * 0.2], s: [w * 0.72, w * 0.52, w * 0.42], bone: 2 }); c.add(roundBox(w * 1.7, w * 0.26, w * 0.3, w * 0.1), '#ffffff', { p: [0, 0.0, w * 0.38], bone: 2 }); }
      else if (F === 'shock') { c.add(ball(16), red, { p: [0, -0.02, 0], s: [w * 0.72, w * 1.05, w * 0.5], bone: 2, rough: 0.3 }); c.add(ring(w * 0.74, w * 0.15, 18), shade(red, -0.08), { p: [0, -0.02, w * 0.1], s: [1, 1.45, 1], bone: 2 }); }
      else { const sad = F === 'sulk'; if (M.wide || sad) c.add(ring(w, 0.0095, 16, Math.PI * 0.62, 6), ink, { p: [0, sad ? -w * 1.15 : w * 0.72, 0.006], r: [0, 0, sad ? Math.PI * 0.19 : Math.PI * 1.19], bone: 2 }); else for (const s of [1, -1]) c.add(ring(w * 0.52, 0.0095, 12, Math.PI * 0.86, 6), ink, { p: [s * w * 0.5, 0.012, 0.004], r: [0, s * 0.3, Math.PI * 1.07], bone: 2 }); }
    });
  }
  if (S.extra) S.extra(c, F); return c.geometry(true);
}
const detail = (d, fn, id) => { const o = DET; DET = isP(id) ? d * 0.84 : d; try { return fn(); } finally { DET = o; } };
const bodyGeo = (id, d = 1) => cached(`body-${id}-${d}`, () => detail(d, () => {
  const c = new Clay({ cast: false }), S = SPECS[id]; S.build(c, S); const x = { shadowOnly: true };
  c.add(ball(12), '#000', { ...x, p: HC, s: S.head, bone: 2 }); c.add(ball(10), '#000', { ...x, p: [0, 0.27, 0], s: [0.19, 0.2, 0.19], bone: 1 }); for (const s of [1, -1]) { c.add(cap(0.06, 0.17, 6, 3), '#000', { ...x, p: [s * 0.165, 0.3, 0.01], bone: s > 0 ? armW(3, 4) : armW(5, 6) }); c.add(ball(6), '#000', { ...x, p: [s * 0.09, 0.07, 0.03], s: [0.075, 0.09, 0.09], bone: s > 0 ? 7 : 8 }); }
  if (S.beak || S.mouth.wide) c.add(ball(8), '#000', { ...x, p: [0, 0.65, 0.33], s: [0.1, 0.08, 0.2], bone: 2 }); if (id === 'cat') for (const s of [1, -1]) c.add(cyl(0.01, 0.1, 0.24, 5), '#000', { ...x, p: [s * 0.2, 0.96, 0.02], r: [0, 0, -s * 0.36], bone: 2 }); if (id === 'chicken' || id === 'mynah') c.add(ball(8), '#000', { ...x, p: [0, 0.98, 0], s: [0.04, 0.1, 0.16], bone: 11 }); if (!isP(id)) c.add(tube([[0, 0.2, -0.12], [0, 0.12, -0.3], [0, 0.2, -0.5]], [0.08, 0.06, 0.02], 5, 5), '#000', { ...x, bone: tailW }); else if (id === 'nsboy' || id === 'rider' || id === 'student') c.add(boxG(0.54, 0.56, 0.28), '#000', { ...x, p: [0, 0.45, -0.34], bone: 9 }); else if (id === 'auntie') { c.add(boxG(0.25, 0.4, 0.2), '#000', { ...x, p: [0.29, 0.28, -0.25], bone: 9 }); c.add(ball(8), '#000', { ...x, p: [0, 0.76, -0.02], s: [0.38, 0.34, 0.34], bone: 2 }); } else if (id === 'cyclist') c.add(ball(7), '#000', { ...x, p: [0, 0.83, -0.18], s: [0.22, 0.18, 0.34], bone: 2 }); return c.geometry(true);
}, id));
const faceGeo = (id, f, d = 1) => cached(`face-${id}-${f}-${d}`, () => detail(d, () => buildFace(id, f), id));
export const DETAIL = { value: 1 }; // default detail of new toys: scene.js lowers it when many are on screen
export const FACES = ['normal', 'joy', 'shock', 'sulk', 'effort'];

// ---- animation: every anim writes a target pose, springs chase it, so changes always overshoot a little
const CH = ['y', 'sq', 'pitch', 'roll', 'yaw', 'x', 'z', 'hp', 'hy', 'hr', 'hs', 'aLf', 'aLo', 'fL', 'aRf', 'aRo', 'fR', 'lL', 'lR', 'lo', 'ty', 'tp', 'fl', 'sL', 'sR'];
const N = CH.length, I = Object.fromEntries(CH.map((k, i) => [k, i]));
const S01 = (t, w, ph = 0) => Math.sin(t * w + ph);
const ANIM = {
  idle(o, t, k) { const b = S01(t, 2.3); o.sq = 1 + b * 0.022; o.hp = b * 0.025; o.hr = S01(t, 0.9) * 0.05; o.hy = Math.sin(t * 0.55 + Math.sin(t * 0.31) * 2) * 0.22; o.aLo = o.aRo = 0.42 + b * 0.05; o.roll = S01(t, 1.1) * 0.022; o.ty = S01(t, 1.8) * 0.3; },
  happy(o, t) { const p = Math.abs(S01(t, 6)), v = Math.cos(t * 6) * Math.sign(S01(t, 6)); o.y = p * 0.13; o.sq = 1 + v * 0.1 - (p < 0.2 ? 0.12 * (1 - p / 0.2) : 0); o.aLo = 2.1 + S01(t, 12) * 0.4; o.aRo = 2.1 - S01(t, 12) * 0.4; o.hr = S01(t, 6) * 0.1; o.hp = -0.1; o.ty = S01(t, 12) * 0.5; o.fl = v * 0.3; },
  sad(o, t) { o.sq = 0.93 + S01(t, 1.6) * 0.012; o.pitch = 0.12; o.hp = 0.36 + S01(t, 1.6) * 0.03; o.hr = S01(t, 0.8) * 0.06; o.aLo = o.aRo = 0.06; o.aLf = o.aRf = 0.22; o.tp = -0.3; o.fl = 0.5; },
  run(o, t) { const w = 13; o.y = Math.abs(S01(t, w)) * 0.06; o.sq = 1 + Math.cos(t * w * 2) * -0.04; o.pitch = 0.26; o.hp = -0.16; o.lL = S01(t, w) * 1.15; o.lR = -S01(t, w) * 1.15; o.aLf = -S01(t, w) * 1.25; o.aRf = S01(t, w) * 1.25; o.fL = o.fR = 0.8; o.aLo = o.aRo = 0.35; o.roll = S01(t, w) * 0.07; o.tp = 0.4; o.ty = S01(t, w) * 0.3; o.fl = -0.4 + S01(t, w * 2) * 0.15; },
  kick(o, t) { const k = t / 0.5, u = clamp(k / 0.22), h = clamp((k - 0.22) / 0.2), r = clamp((k - 0.5) / 0.5); if (k < 0.22) { o.lR = -0.7 * u; o.sq = 1 - 0.1 * u; o.pitch = 0.12 * u; o.aLf = 0.7 * u; } else { const a = h * (1 - r); o.lR = 1.95 * a; o.pitch = -0.3 * a; o.sq = 1 + 0.1 * a; o.y = 0.07 * a; o.aLo = 0.4 + 1.3 * a; o.aRo = 0.4 + 1.1 * a; o.aRf = -0.5 * a; o.hp = 0.2 * a; o.yaw = 0.2 * a; } },
  grab(o, t) { const k = t / 0.62, w = clamp(k / 0.22), h = clamp((k - 0.22) / 0.14), r = clamp((k - 0.7) / 0.3); const a = h * (1 - r); o.pitch = -0.18 * w * (1 - h) + 0.5 * a; o.z = 0.14 * a; o.sq = 1 - 0.12 * w * (1 - h) + 0.1 * a; o.aLf = -0.5 * w * (1 - h) + 1.75 * a; o.aRf = -0.5 * w * (1 - h) + 1.75 * a; o.aLo = o.aRo = 0.1; o.hp = -0.3 * a; },
  polite(o, t) { const b = 0.5 + 0.5 * S01(t, 3.2); o.pitch = 0.1 + b * 0.16; o.hp = 0.1 + b * 0.16; o.hr = S01(t, 1.6) * 0.13; o.aLf = 1.05 + S01(t, 9) * 0.1; o.aRf = 1.05 - S01(t, 9) * 0.1; o.aLo = -0.1 + S01(t, 9) * 0.24; o.aRo = -0.1 + S01(t, 9, 3.1) * 0.24; o.fL = o.fR = 0.7; o.sq = 0.98; },
  throw(o, t) { const k = t / 0.6, w = clamp(k / 0.35), h = clamp((k - 0.35) / 0.13), r = clamp((k - 0.62) / 0.38); if (k < 0.35) { o.aRf = -1.5 * w; o.aRo = 0.8 * w; o.fR = 0.8 * w; o.yaw = -0.5 * w; o.pitch = -0.16 * w; o.aLf = 0.9 * w; o.sq = 1 - 0.06 * w; } else { const a = h * (1 - r); o.aRf = 2.3 * a; o.aRo = 0.2; o.yaw = 0.45 * a; o.pitch = 0.36 * a; o.aLf = -0.7 * a; o.lR = -0.5 * a; o.sq = 1 + 0.07 * a; } },
  shake(o, t) { o.x = Math.sin(t * 47) * 0.022; o.roll = Math.sin(t * 39) * 0.05; o.sq = 0.95 + Math.sin(t * 31) * 0.02; o.hr = Math.sin(t * 43) * 0.07; o.aLo = o.aRo = 0.14; o.aLf = 0.9 + Math.sin(t * 40) * 0.1; o.aRf = 0.9 - Math.sin(t * 40) * 0.1; o.fL = o.fR = 1.1; o.fl = Math.sin(t * 41) * 0.2; },
  cheer(o, t) { const T = 0.74, k = (t % T) / T, n = Math.floor(t / T); if (k < 0.2) { const a = Math.sin((k / 0.2) * Math.PI); o.sq = 1 - 0.24 * a; o.aLo = o.aRo = 1.0; o.pitch = 0.12 * a; } else { const j = (k - 0.2) / 0.8, h = 4 * j * (1 - j); o.y = h * 0.42; o.sq = 1 + 0.16 * (1 - h); o.aLo = o.aRo = 2.75; o.lL = 0.35 * h; o.lR = -0.35 * h; o.lo = 0.3 * h; o.hp = -0.2 * h; o.yaw = (n % 2 ? 1 : -1) * 0.3 * h; o.fl = (j - 0.5) * 0.9; o.tp = 0.4; } },
  squash(o, t) { o.sq = 0.5 + Math.sin(t * 9) * 0.02 * Math.exp(-t); o.aLo = o.aRo = 1.35; o.lo = 0.5; o.hp = -0.05; o.fl = 0.6; },
  dance(o, t) { const w = Math.PI * 2 * 1.0, b = Math.abs(Math.sin(t * w)), s = Math.sin(t * w); o.y = b * 0.05; o.sq = 0.95 + b * 0.09; o.roll = s * 0.16; o.x = s * 0.07; o.hr = -s * 0.2; o.hy = s * 0.2; const bar = Math.floor(t / 4) % 2; o.aLo = bar ? 1.2 + s * 1.2 : 2.2 + s * 0.6; o.aRo = bar ? 1.2 - s * 1.2 : 2.2 - s * 0.6; o.fL = o.fR = 0.4; o.lL = Math.max(0, s) * 0.5; o.lR = Math.max(0, -s) * 0.5; o.ty = -s * 0.6; const q = (t % 4) / 4; o.yaw = q > 0.84 ? ease.inOutQuad((q - 0.84) / 0.16) * TAU : 0; },
  wave(o, t) { ANIM.idle(o, t); o.aRo = 2.5 + S01(t, 11) * 0.32; o.fR = 0; o.hr = 0.1; o.roll = 0.05; },
  hold(o, t) { const j = Math.sin(t * 33) * 0.012; o.aLo = o.aRo = 1.5 + j * 2; o.lo = 0.55; o.sq = 0.95 + S01(t, 5) * 0.015; o.hr = S01(t, 2.6) * 0.07 + j; o.hp = -0.08; o.x = j * 0.4; o.ty = S01(t, 5) * 0.4; },
  sit(o, t) { ANIM.idle(o, t); o.y = -0.1; o.lL = o.lR = 1.45; o.lo = 0.25; o.aLf = o.aRf = 0.35; },
  panic(o, t) { const s = Math.sin(t * 17); o.aLo = 2.5 + s * 0.5; o.aRo = 2.5 - s * 0.5; o.hy = Math.sin(t * 9) * 0.45; o.y = Math.abs(Math.sin(t * 12)) * 0.05; o.lL = s * 0.6; o.lR = -s * 0.6; o.sq = 1 + Math.sin(t * 24) * 0.03; o.fl = s * 0.3; },
  sig(o, t) { ANIM.idle(o, t); }, // the signature gesture, over and over: auntie fans, uncle wipes, NS boy nods off, rider checks the time, student hops, office sips, makcik offers, cyclist stretches
  lean(o, t) { ANIM.idle(o, t); o.pitch = 0.3; o.aLf = o.aRf = 1.0; o.aLo = o.aRo = 0.55; o.fL = o.fR = 0.7; o.hp = -0.28; },
};
const ONCE = { kick: 0.5, grab: 0.62, throw: 0.6 };
const FACE_P = { run: 'effort', kick: 'effort', throw: 'effort', hold: 'effort', grab: 'effort' }; // people show effort where the animals keep a straight face
const FACE_OF = { idle: 'normal', sig: 'normal', happy: 'joy', sad: 'sulk', run: 'normal', kick: 'normal', grab: 'joy', polite: 'normal', throw: 'normal', shake: 'shock', cheer: 'joy', squash: 'shock', dance: 'joy', wave: 'joy', hold: 'shock', sit: 'normal', panic: 'shock', lean: 'normal' };
const CARRY = { idle: 1, sig: 1, sad: 1, sit: 1, wave: 1, happy: 0.35, run: 0.75, dance: 0.4, polite: 0.2, lean: 0.4 }; // how much of the carrying pose (S.rest) stays in each anim
const HEIGHT = { otter: 1, cat: 1.1, mynah: 1.1, hornbill: 1.0, macaque: 1.02, chicken: 1.1, lizard: 0.95, pangolin: 1.02 };

export function makeCharacter(char, { shadow = true, seed = Math.random() * 100, cast = true, detail: det = DETAIL.value } = {}) {
  if (!Object.prototype.hasOwnProperty.call(SPECS, char)) char = 'uncle';
  const S = SPECS[char], human = isP(char), BN = S.bones ? BONES.map((b, i) => S.bones[i] || b) : BONES, group = new THREE.Group(), bones = BN.map(() => new THREE.Bone()), inv = BN.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z));
  BN.forEach(([x, y, z, par], i) => { if (par < 0) { bones[i].position.set(x, y, z); return; } const q = BN[par]; bones[i].position.set(x - q[0], y - q[1], z - q[2]); bones[par].add(bones[i]); });
  const rest = bones.map((b) => b.position.clone()), skel = new THREE.Skeleton(bones, inv), body = new THREE.SkinnedMesh(bodyGeo(char, det), clayMat), face = new THREE.SkinnedMesh(faceGeo(char, 'normal', det), clayMat);
  body.add(bones[0]); const id = new THREE.Matrix4(); body.bind(skel, id); face.bind(skel, id); for (const m of [body, face]) { m.frustumCulled = false; m.receiveShadow = true; } body.castShadow = cast; lean(body); group.add(body, face);
  body.bindMode = face.bindMode = 'attached'; const sh = shadow ? blob(0.72, 0.55) : null; if (sh) group.add(sh);
  const cur = new Float32Array(N), vel = new Float32Array(N), tgt = new Float32Array(N), pose = {}; cur[I.sq] = 1; cur[I.hs] = 1;
  const px = { t: 0, sit: 0, sig: 0, anim: 'idle', r: rest, vsq: 0, vroll: 0, vy: 0, vhy: 0, valf: 0, pitch: 0, rootY: 0, hand(s) { const a = s ? 5 : 3, b = a + 1; return hv.set(0, -0.095, 0.02).applyEuler(bones[b].rotation).add(bones[b].position).multiply(sv.set(1, bones[a].scale.y, 1)).applyEuler(bones[a].rotation).add(bones[a].position); } }, hv = new THREE.Vector3(), sv = new THREE.Vector3(); let stretched = false;
  let anim = 'idle', at = seed, fixed = null, auto = 'normal', shown = 'normal', blinkAt = 1 + Math.random() * 3, clock = seed, lx = 0, ly = 0, dead = false;
  const T = {
    group, char, body, bones, height: S.height || HEIGHT[char] || 1, shadow: sh, get anim() { return anim; },
    set(a, opt = {}) { if (!ANIM[a]) a = 'idle'; if (a === anim && !opt.restart && !ONCE[a]) return T; anim = a; at = ONCE[a] ? 0 : opt.sync ? 0 : (a === 'idle' ? clock : Math.random() * 0.3); if (a === 'squash' || a === 'cheer' && opt.sync) at = 0; if (a === 'sig') at = 0; auto = (human && FACE_P[a]) || FACE_OF[a] || 'normal'; fixed = null; return T; },
    face(f) { fixed = f && FACES.includes(f) ? f : null; return T; },
    look(x = 0, y = 0) { lx = clamp(x, -1.2, 1.2); ly = clamp(y, -0.6, 0.6); return T; }, // turns the head
    bump(v = -4) { vel[I.sq] += v; return T; }, // kick the squash spring: negative squashes, positive stretches
    pose(p) { T.over = p || null; return T; }, // extra pose offsets, e.g. {aLf:1}
    tick(dt = 0.016, t) {
      if (dead) return; dt = clamp(dt || 0, 0, 0.1); at += dt; clock += dt; if (ONCE[anim] && at > ONCE[anim]) { anim = 'idle'; at = clock; auto = 'normal'; }
      for (const k of CH) pose[k] = 0; pose.sq = 1; pose.hs = 1; pose.aLo = pose.aRo = 0.4; ANIM[anim](pose, at); let gf = null; px.sig = 0;
      if (S.rest) { const q = T.over ? 0 : CARRY[anim] || 0; if (q) for (const k in S.rest) pose[k] = lerp(pose[k], (k === 'aLo' || k === 'aRo') ? 0.42 + S.rest[k] : pose[k] * 0.35 + S.rest[k], q); }
      if (S.up && !T.over && (anim === 'cheer' || anim === 'happy' || anim === 'dance')) for (const k in S.up) pose[k] += S.up[k]; // keep the tray or the cup out of the face
      if (S.sig && !T.over && (anim === 'sig' || anim === 'idle')) { const G = S.sig, P0 = anim === 'sig' ? G.dur + 0.25 : G.every + G.dur, u = (anim === 'sig' ? at : at - G.every) % P0, k = u / G.dur; if (u >= 0 && k < 1) { G.fn(pose, k, u); gf = G.face ? G.face(k) : null; px.sig = G.move ? G.move(k) : 0; } }
      if (T.over) for (const k in T.over) if (k in pose) pose[k] += T.over[k]; pose.hy += lx; pose.hp += ly;
      for (let i = 0; i < N; i++) tgt[i] = pose[CH[i]];
      if (Math.abs(cur[I.yaw] - tgt[I.yaw]) > 4) { cur[I.yaw] += Math.sign(tgt[I.yaw] - cur[I.yaw]) * TAU; } // a finished spin does not unwind
      let left = dt; while (left > 0) { const h = Math.min(left, 1 / 90); left -= h; for (let i = 0; i < N; i++) { const k = i === 0 ? 1500 : i === I.sq ? 480 : 520, d = i === 0 ? 70 : i === I.sq ? 17 : 27; vel[i] += ((tgt[i] - cur[i]) * k - vel[i] * d) * h; cur[i] += vel[i] * h; } }
      const g = (k) => cur[I[k]], B = bones, sq = clamp(g('sq'), 0.3, 1.7), wide = 1 / Math.sqrt(sq);
      B[0].position.set(rest[0].x + g('x'), Math.max(-0.15, g('y')), g('z')); B[0].rotation.set(g('pitch'), g('yaw'), g('roll')); B[0].scale.set(wide, sq, wide);
      B[2].rotation.set(g('hp'), g('hy'), g('hr')); B[2].scale.setScalar(g('hs'));
      B[3].rotation.set(-g('aLf'), 0, g('aLo')); B[4].rotation.set(-g('fL'), 0, 0); B[5].rotation.set(-g('aRf'), 0, -g('aRo')); B[6].rotation.set(-g('fR'), 0, 0);
      B[7].rotation.set(-g('lL'), 0, g('lo')); B[8].rotation.set(-g('lR'), 0, -g('lo')); B[9].rotation.set(g('tp') * 0.6, g('ty') * 0.6, 0); B[10].rotation.set(g('tp') * 0.6, g('ty') * 0.9, 0); B[11].rotation.set(g('fl') + vel[I.sq] * 0.02, 0, vel[I.roll] * 0.03);
      const sl = g('sL'), sr = g('sR'); if (stretched || Math.abs(sl) > 0.004 || Math.abs(sr) > 0.004) { stretched = Math.abs(sl) > 0.004 || Math.abs(sr) > 0.004; const a = stretched ? Math.max(0.4, 1 + sl) : 1, b = stretched ? Math.max(0.4, 1 + sr) : 1; B[3].scale.y = a; B[4].scale.y = 1 / a; B[5].scale.y = b; B[6].scale.y = 1 / b; }
      if (S.drive) { const V = (k) => vel[I[k]]; px.t = clock; px.anim = anim; px.sit = damp(px.sit, anim === 'sit' ? 1 : 0, 12, dt); px.vsq = V('sq'); px.vroll = V('roll'); px.vy = V('y'); px.vhy = V('hy'); px.valf = V('aLf'); px.pitch = g('pitch'); px.rootY = g('y'); S.drive(B, px); }
      if (sh) { const k = clamp(1 - Math.max(0, g('y')) * 0.9, 0.35, 1); sh.scale.set(0.74 * wide * k, 1, 0.7 * wide * k); sh.position.x = g('x'); sh.position.z = g('z'); }
      let f = fixed || gf || auto; if (f === 'normal') { blinkAt -= dt; if (blinkAt < 0) { f = 'blink'; if (blinkAt < -0.13) blinkAt = 1.6 + Math.random() * 3.6; } } if (f !== shown) { shown = f; face.geometry = faceGeo(char, f, det); }
    },
    dispose() { if (dead) return; dead = true; skel.dispose(); if (group.parent) group.parent.remove(group); },
  };
  group.userData.toy = T; T.tick(0.001); return T;
}
