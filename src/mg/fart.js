// Not Me: someone farted in a stuck lift. Read your secret, talk out loud, vouch for one person (it may be a lie), then vote in secret.
import { rng } from '../engine.js';
import { hash, esc, clamp, COL } from './core.js';
import { ICON } from './icons.js';
import { W, fillIn, pickOf } from './words.js';
const SECRET = 3500, DRUM = 1350, CARD = 3250; // ms: the secret card is up; open to "it was Siti"; open to the result card. In step with the 3D lift: lights out, spotlight, then the culprit at 1.35 s
const SAY = 1900, SAY_FAST = 1000; // how long one speech bubble stays, and when more people are waiting to speak

export function fart(c) {
  const w = W.fart, G = () => c.V.game, all = c.V.players.map((p) => p.id), others = all.filter((id) => id !== c.me), mine = !!G().mine, clue = (G().clue || {})[c.me];
  let begun = false, sel = null, sentVouch = false, sentVote = false, seen = false, card = null, drawn = '', opened = null, spot = null, spotTo = 0, talking = null, heads = {}, everyone = false, sayT = 0;
  const shown = {}, queue = [], r = rng(G().seed ^ hash(c.me)), auto = { sayAt: 4300 + r() * 3500, voteAt: 9500 + r() * 4500, say: r() < 0.85 };
  const said = () => sentVouch || !!(G().says || {})[c.me], voted = () => sentVote || G().picks[c.me] != null, left = () => c.V.deadline - c.ctx.client.now();
  c.keep = () => Object.values(heads).map((h) => ({ x: h.x, y: h.y - 40, w: 80 }));

  // ---------- over each head: name, a tick once they have voted, and who vouched for them ----------
  const rings = c.add('<svg class="mg-rings"><circle fill="none" stroke="#1a1038" stroke-width="12" r="0"/><circle fill="none" stroke="#fff" stroke-width="6" r="0"/></svg>', 'mg-tags', c.lay).firstChild, [ringB, ring] = rings.children;
  const layer = c.add('', 'mg-tags', c.lay), tags = Object.fromEntries(all.map((id) => { const d = c.add(`<div><div class="vc"></div><div class="nm">${id === c.me ? '' : `<span>${esc(c.name(id))}</span>`}</div></div>`, 'mg-tg' + (id === c.me ? ' me' : ''), layer); d.style.setProperty('--pc', c.accent(id)); return [id, d]; }));
  const bubble = c.add('', 'mg-talk', c.top);
  function vouchTick(by, pick, pop) { const v = tags[pick] && tags[pick].querySelector('.vc'); if (!v) return; const more = v.querySelector('.mo'); if (more) more.textContent = 1 + +more.textContent; else v.innerHTML = `<i class="ck">${ICON.tick}</i><b class="mo">1</b>`; if (pop) c.squash(v, 1.5); }
  function place() { // names sit over the heads and never on top of each other
    const n = all.length, tw = clamp((c.w - 16) / Math.min(4, n) - 6, 62, 118), land = c.w > c.h; layer.style.setProperty('--tw', tw + 'px');
    const pts = all.map((id, i) => { const p = c.project('player', id) || { x: c.w * ((i % 4) + 0.5) / 4, y: c.h * (i < 4 ? 0.36 : 0.52) }, d = tags[id].firstChild; heads[id] = { x: p.x, y: p.y }; const bw = d.offsetWidth || 70, bh = d.offsetHeight || 26; return { id, x: clamp(p.x, bw / 2 + 4, c.w - bw / 2 - 4), y: p.y - 2, bw, bh }; }).sort((a, b) => a.y - b.y);
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = pts[i], b = pts[j], ox = (a.bw + b.bw) / 2 + 3 - Math.abs(a.x - b.x), oy = b.y - b.bh < a.y + 2 && a.y - a.bh < b.y ? a.y + 2 - (b.y - b.bh) : 0; if (ox <= 0 || oy <= 0) continue; if (ox < 34 && !land) { const s = a.x <= b.x ? 1 : -1; a.x = clamp(a.x - (s * ox) / 2, a.bw / 2 + 4, c.w - a.bw / 2 - 4); b.x = clamp(b.x + (s * ox) / 2, b.bw / 2 + 4, c.w - b.bw / 2 - 4); } else a.y -= Math.min(oy, 34); }
    pts.forEach((p, i) => { heads[p.id].top = p.y - p.bh; const t = tags[p.id]; t.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; t.style.zIndex = i; });
    let md = 1e9; for (const a of all) for (const b of all) if (a < b) md = Math.min(md, Math.hypot(heads[a].x - heads[b].x, heads[a].y - heads[b].y)); heads.r = clamp(md * 0.46, 26, 54);
  }
  const mid = (id) => { const h = heads[id] || { x: c.w / 2, y: c.h / 2 }; return { x: h.x, y: h.y + (heads.r || 40) * 0.92 }; };
  function circle(id, t, color = '#fff') { const on = id && heads[id], m = on && mid(id), R = on ? (heads.r || 40) * (1.12 + Math.sin(t / 130) * 0.05) : 0; [ringB, ring].forEach((q) => { q.setAttribute('r', R.toFixed(1)); if (on) { q.setAttribute('cx', m.x.toFixed(1)); q.setAttribute('cy', m.y.toFixed(1)); } }); if (on) ring.setAttribute('stroke', color); ringB.style.opacity = ring.style.opacity = on ? 1 : 0; }

  // ---------- one person speaks at a time: the bubble hangs above everybody, its tail and the white name show who is talking, the green ring who they mean ----------
  function speak(t) {
    if (talking && (t > talking.end || opened)) { bubble.innerHTML = ''; tags[talking.by].classList.remove('sel'); vouchTick(talking.by, talking.pick, true); talking = null; }
    if (!talking && queue.length && !opened && t > SECRET) {
      const q = queue.shift(); talking = { ...q, end: t + (queue.length > 1 ? SAY_FAST : SAY) }; tags[q.by].classList.add('sel');
      bubble.innerHTML = `<div>${c.face(q.by)}<span><small>${esc(q.by === c.me ? W.you : c.name(q.by))}</small>${esc(fillIn(w.say, { n: q.pick === c.me ? W.you.toLowerCase() : c.name(q.pick) }))}</span>${c.face(q.pick, 'ok')}<i class="tail"></i></div>`;
      c.play('pop'); c.play('type', { v: 0.6 }); c.fx('say', { by: q.by, pick: q.pick }); c.anim(bubble.firstChild, [{ transform: 'translate(-50%,-100%) scale(.2)' }, { transform: 'translate(-50%,-100%) scale(1.08)', offset: 0.6 }, { transform: 'translate(-50%,-100%)' }], { duration: 240 });
    }
    if (!talking) return; const h = heads[talking.by] || { x: c.w / 2, y: c.h / 2 }, box = bubble.firstChild, bw = box.offsetWidth / 2 + 6, bh = box.offsetHeight, roof = Math.min(...all.map((id) => heads[id].top)), y = Math.max(roof - 16, c.zoneTop() + bh), x = clamp(h.x, bw, c.w - bw);
    bubble.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; box.lastChild.style.left = clamp(h.x - x + bw - 6, 26, bw * 2 - 38).toFixed(1) + 'px'; circle(talking.pick, t, COL.mint);
  }

  // ---------- the secret: the same card, the same sound and the same colours for everyone, so a neighbour learns nothing from across the sofa ----------
  function secret(on, peek) {
    if (!on) { if (card) { card.remove(); card = null; } return; } if (card) return; seen = true;
    card = c.add(`<div class="k">${ICON.eye}<span>${esc(w.secret)}</span></div>${c.face(mine ? c.me : clue, mine ? '' : 'ok', mine ? `<span class="fart">${ICON.puff}</span>` : '')}<b>${esc(mine ? c.sayOnce('fartYou') : c.sayOnce('fartNot', { n: c.name(clue) }))}</b>`, 'mg-sec', c.top); if (!peek) { c.play('packet', { v: 0.7 }); c.anim(card, [{ transform: 'translateY(110%) rotate(4deg)' }, { transform: 'translateY(-12px) rotate(-1deg)', offset: 0.65 }, { transform: 'none' }], { duration: 380 }); }
  }
  const eye = c.add('<button type="button" class="mg-btn mg-peek"></button>', '', c.top).firstChild; eye.innerHTML = ICON.eye; eye.setAttribute('aria-label', w.peek); eye.style.display = 'none'; eye.style.pointerEvents = 'auto';
  c.press(eye, () => { if (!opened) secret(true, true); }); ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach((e) => c.on(eye, e, () => { if (c.t > SECRET) secret(false); }));

  // ---------- two things to do: 1 say it, 2 vote ----------
  const ask = c.add(`<div class="q"></div><div class="two"><button type="button" class="mg-btn mg-act" data-k="say" style="--b1:#6ff2c4;--b2:#1fb386;--b3:#0f7355"><span class="t"></span><span class="u"></span></button><button type="button" class="mg-btn mg-act" data-k="vote" style="--b1:#ff9a86;--b2:#f04a34;--b3:#a92a1c"><span class="t"></span><span class="u"></span></button></div>`, 'mg-ask', c.top), qEl = ask.firstChild, bSay = ask.querySelector('[data-k=say]'), bVote = ask.querySelector('[data-k=vote]'); ask.style.display = 'none'; ask.style.pointerEvents = 'auto';
  function nudge() { c.squash(qEl, 1.2); c.play('error', { v: 0.4 }); c.coach.show(); }
  function doSay() { if (opened || said()) return; if (!sel) return nudge(); sentVouch = true; const p = sel; sel = null; c.play('crowdOoh', { v: 0.4 }); c.buzz(18); c.good(); c.ctx.client.send({ t: 'claim', pick: p }); }
  function doVote() { if (opened || voted()) return; if (!sel) return nudge(); sentVote = true; const p = sel; sel = null; c.play('packet'); c.buzz(18); c.coach.off(); c.ctx.client.send({ t: 'submit', step: 0, pick: p }); }
  c.press(bSay, doSay); c.press(bVote, doVote);
  function paint() {
    const n = sel ? c.name(sel) : '', S = said(), V = voted(), hot = !V && left() < 6500 && !opened, key = [n, S, V, hot].join('|'); if (key === drawn) return; drawn = key;
    const set = (b, t, u, cls) => { b.children[0].textContent = t; b.children[1].textContent = u; b.className = 'mg-btn mg-act ' + cls; };
    qEl.textContent = V ? (everyone ? w.later : w.votedU) : sel ? n + '?' : hot ? w.hurry : S ? w.tapVote : w.tap2;
    set(bSay, S ? w.vouched : sel ? fillIn(w.vouch, { n }) : w.vouch0, S ? '' : w.vouchU, S ? 'done' : sel ? '' : 'wait'); set(bVote, V ? w.voted : sel ? fillIn(w.vote, { n }) : w.vote0, V ? '' : w.voteU, V ? 'done' : sel ? (hot ? 'hot' : '') : 'wait'); ask.querySelector('.two').style.display = (V && S) || !sel ? 'none' : ''; bSay.style.display = S ? 'none' : ''; bVote.style.display = V ? 'none' : ''; // one thing at a time: a person first, then what to say about them
  }
  function personAt(e) { let b = null, bd = 1e9; for (const id of all) { const m = mid(id), d = Math.hypot(m.x - e.gx, m.y - e.gy); if (d < bd) { bd = d; b = id; } } if (bd < (heads.r || 40)) return b; const h = c.hit(e); if (h && h.kind === 'player' && all.includes(String(h.id))) return String(h.id); return bd < 105 ? b : null; }
  function choose(id) { if (opened || (said() && voted())) return; if (id === c.me) { c.word(w.self, { size: 40, hold: 300 }); c.play('error', { v: 0.4 }); return; } sel = sel === id ? null : id; if (sel) { c.good(); c.play('tap'); c.buzz(8); c.squash(tags[id].querySelector('.nm'), 1.2); c.squash(ask.querySelector('.two'), 1.04); } }
  c.onTap((e) => { if (c.t < SECRET || opened) return; const id = personAt(e); if (id) choose(id); else if (e.gy < c.h * 0.8) sel = null; }, 120);

  // ---------- what the room knows ----------
  function sync(first) {
    const g = G(); for (const [by, pick] of Object.entries(g.says || {})) if (!shown[by]) { shown[by] = 1; if (first) vouchTick(by, pick); else queue.push({ by, pick }); }
    (g.open ? all : g.picked || []).forEach((id) => { if (tags[id] && !tags[id].classList.contains('voted')) { tags[id].classList.add('voted'); if (!first && !g.open) c.squash(tags[id].firstChild, 1.2); } });
    if (!g.open && !everyone && (g.picked || []).length >= all.length) { everyone = true; drawn = ''; c.play('drumroll', { v: 0.6 }); }
    if (g.open && !opened) reveal(g.open, first && left() < 3600);
  }
  const climb = (n) => { const tw = G().twist; if (tw === 'express') n += 2; return tw === 'double' ? n * 2 : n; }, floors = (n) => (n === 1 ? w.floor1 : fillIn(w.floors, { k: n }));
  function reveal(o, late) {
    opened = o; sel = null; ask.style.display = eye.style.display = 'none'; secret(false); c.coach.off(); while (queue.length) { const q = queue.shift(); vouchTick(q.by, q.pick); } c.fx('open', { at: o.at, boom: o.boom, picks: o.picks, ms: late ? 0 : DRUM });
    if (!late) { c.play('drumroll'); c.word(w.drum, { size: 46, hold: DRUM - 500 }); }
    c.after(late ? 60 : DRUM, () => { // there they are
      spot = o.at; spotTo = c.t + 420; const m = mid(o.at), nm = c.name(o.at); c.play('bagStuck'); c.play('crowdLaugh'); c.shake(1.6); c.buzz([60, 40, 90]); c.word(nm, { size: 84, color: c.accent(o.at), hold: 3600, pri: 3, sub: w.did, subSize: 28 }); c.burst(m.x, m.y, { n: 18, kind: 'drop', colors: ['#b6e05a', '#8fc63a', '#e4ffb0'], v: 460, size: 15, up: 60, big: true }); layer.style.opacity = 0;
    });
    c.after(late ? 200 : CARD, () => {
      const k = o.boom.length, ok = others.concat(c.me).filter((id) => id !== o.at && !o.boom.includes(id)), one = o.at === c.me, fooled = o.boom.includes(c.me), faces = (l) => (l.length ? l.map((id) => c.face(id)).join('') : `<span style="font-size:18px">${esc(w.none)}</span>`);
      const title = one ? fillIn(pickOf(w.meGot, Math.min(2, k)), { k }) : fooled ? fillIn(w.meFooled, { n: c.name(o.at) }) : w.meRight, win = one ? k > 0 : !fooled, tight = Math.max(k, ok.length) > 4 ? ' tight' : '';
      card = c.add(`<div class="ttl" style="color:${win ? '#ffe14d' : '#ffb3a6'}">${esc(title)}</div><div class="rw"><span class="l">${esc(w.fooled)}</span><div class="mg-faces">${faces(o.boom)}</div><span class="g">${k ? esc(floors(climb(Math.min(3, k)))) + `<small>${esc(c.name(o.at))}</small>` : `<small>${esc(c.name(o.at))}<br>${esc(w.stay)}</small>`}</span></div>${ok.length ? `<div class="rw"><span class="l">${esc(w.right)}</span><div class="mg-faces">${faces(ok)}</div><span class="g">${esc(floors(climb(2)))}</span></div>` : ''}`, 'mg-lock low mg-out' + tight, c.top);
      c.anim(card, [{ opacity: 0, translate: '0 60px' }, { opacity: 1, translate: '0 0' }], { duration: 260 }); c.play(win ? 'crowdCheer' : 'crowdOoh', { v: 0.7 }); [...card.querySelectorAll('.mg-face')].forEach((f, i) => c.anim(f, [{ transform: 'scale(0)' }, { transform: 'scale(1.2)', offset: 0.7 }, { transform: 'none' }], { duration: 260, delay: 120 + i * 70, fill: 'backwards' })); if (win) c.burst(c.w / 2, c.h * 0.6, { n: 20, v: 560, big: true });
    });
  }

  return {
    frame(t) {
      if (!begun) { begun = true; place(); if (!G().open) { c.go(); secret(true); } sync(true); c.coach('tap', () => { const id = sel || said() ? null : mine ? others[Math.floor(hash(c.me) % others.length)] : clue; if (!id || t < 0 || !heads[id]) return null; const m = mid(id); return { x: m.x + 10, y: m.y + 8 }; }, null, ''); c.good(); }
      const g = G(), talk = !opened && t >= SECRET; place(); circle(null, t);
      if (talk && ask.style.display === 'none') { secret(false); ask.style.display = eye.style.display = ''; c.anim(ask, [{ transform: 'translateY(240px)' }, { transform: 'translateY(-10px)', offset: 0.7 }, { transform: 'none' }], { duration: 360 }); c.play('ding', { v: 0.6 }); if (c.auto == null) c.coach.show(); }
      if (talk) { paint(); eye.style.bottom = c.h > 520 ? ask.offsetHeight + 34 + 'px' : 'auto'; eye.style.top = c.h > 520 ? 'auto' : c.zoneTop() + 'px'; if (sel) circle(sel, t, c.accent(sel)); speak(t); }
      if (opened) { speak(t); if (spot && t < spotTo) circle(spot, t, COL.gold); }
      if (talk && c.auto != null) { // the tester says what they know, then votes for somebody nobody vouched for
        const pool = (l) => l[Math.floor(r() * l.length)]; if (auto.say && t > auto.sayAt && !said()) { sel = mine ? pool(others) : clue; doSay(); }
        if (t > auto.voteAt && !voted()) { const ok = Object.values(g.says || {}), sus = others.filter((id) => id !== clue && !ok.includes(id)); sel = pool(sus.length ? sus : others.filter((id) => id !== clue)); doVote(); }
      }
      c.update({ phase: opened ? 'open' : talk ? 'talk' : 'secret', says: g.says || {}, voted: opened ? all : g.picked || [], mine, sel });
    },
    state() { if (begun) sync(false); },
    get sel() { return sel; },
  };
}
