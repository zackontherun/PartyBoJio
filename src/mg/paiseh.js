// Paiseh Piece: secretly grab or act polite, three plates. All hands shoot out together.
// The bar in ui.js shows who has picked and the clock; this file owns the choice, the reveal and the pieces eaten.
import { rng } from '../engine.js';
import { hash, esc, COL } from './core.js';
import { ICON } from './icons.js';
import { W } from './words.js';
const REVEAL = { ate: 1020, clash: 450, none: 520 }; // ms from hands-out to the verdict, in step with the 3D hands

export function paiseh(c) {
  const w = W.paiseh, all = c.V.players.map((p) => p.id), G = () => c.V.game, eaten = {}; let step = -1, shownOpen = -1, dock = null, card = null, verdict = false, autoAt = 0, autoPick = 'polite', everyone = false;
  all.forEach((id) => { eaten[id] = G().eaten[id] || 0; });
  const badge = c.add('', 'mg-pill mg-plate', c.hud);
  const wash = () => { if (dock) dock.remove(); if (card) card.remove(); dock = card = null; };
  const pretty = (d, base) => c.anim(d, [{ transform: base + ' translateY(60px) scale(.6)', opacity: 0 }, { transform: base + ' translateY(-8px) scale(1.06)', opacity: 1, offset: 0.6 }, { transform: base, opacity: 1 }], { duration: 320 });

  function choose(pick) {
    const g = G(); if (g.open || g.picks[c.me] != null || !dock || dock.sent) return; dock.sent = pick;
    c.play(pick === 'grab' ? 'grab' : 'politeSigh', { v: 0.7 }); c.buzz(18); c.shake(0.4); c.ctx.client.send({ t: 'submit', step: g.step, pick }); locked(pick);
  }
  function ask() {
    wash(); dock = c.add(`<button type="button" class="mg-btn mg-choice" style="--b1:#ff9a86;--b2:#f04a34;--b3:#a92a1c" data-k="grab">${ICON.grab}${c.txt(w.grab, '', '--sw:.2em')}</button><button type="button" class="mg-btn mg-choice" style="--b1:#6ff2c4;--b2:#1fb386;--b3:#0f7355" data-k="polite">${ICON.polite}${c.txt(w.polite, '', '--sw:.2em').replace('mg-t', 'mg-t s')}</button>`, 'mg-dock', c.top); dock.style.pointerEvents = 'auto';
    [...dock.children].forEach((b, i) => { c.press(b, () => choose(b.dataset.k)); c.anim(b, [{ transform: `translateY(220px) rotate(${i ? 8 : -8}deg)` }, { transform: 'translateY(-16px)', offset: 0.65 }, { transform: 'none' }], { duration: 420, delay: 60 * i, fill: 'backwards' }); });
  }
  function locked(pick) { // your choice, on your own phone only
    wash(); const g = pick === 'grab'; card = c.add(`<span class="ico">${g ? ICON.grab : ICON.polite}</span><div class="ttl">${c.txt(g ? w.youGrab : w.youPolite, g ? '#ff8a78' : COL.mint)}</div><div class="sub">${esc(w.secret)}</div>`, 'mg-lock', c.top); card.style.setProperty('--edge', g ? COL.coral : COL.mint); pretty(card, 'translateX(-50%)');
  }
  function newStep() {
    const g = G(), worth = g.pot[g.step] + g.carry; step = g.step; shownOpen = -1; verdict = everyone = false; wash(); c.hud.style.visibility = '';
    badge.innerHTML = `${esc(w.plate)} ${step + 1}/3<span class="mg-tag">${esc(w.worth)} ${worth}</span><small class="mg-rule">${esc(w.rule)}</small>`; c.squash(badge, 1.2);
    if (step === 0) c.go(); else { c.word(w.last, { size: 54, color: COL.gold, hold: 420 }); c.play('reveal'); }
    const mine = g.picks[c.me]; if (mine != null) locked(mine); else if (!g.open) ask();
    const r = rng((g.seed ^ hash(c.me)) + step * 41); autoAt = c.t + 900 + r() * 2200; autoPick = r() < 0.16 + 1.1 / all.length ? 'grab' : 'polite';
  }
  function opened(o, late) { // hands shoot out, then the verdict
    shownOpen = o.step; wash(); c.fx('open', { grab: o.grab, ate: o.ate, worth: o.worth, carry: o.carry });
    if (!late) { c.play('drumroll', { v: 0.5 }); c.play('grab'); c.word(w.now, { size: 56, color: '#fff', hold: 260 }); c.shake(1.2); c.flash('#fff', 0.3); }
    c.after(late ? 60 : o.ate ? REVEAL.ate : o.grab.length ? REVEAL.clash : REVEAL.none, () => tell(o));
  }
  function tell(o) {
    if (verdict || c.V.game.step !== o.step) return; verdict = true; const n = o.grab.length, mid = c.h * 0.33, me = o.ate === c.me, inIt = o.grab.includes(c.me); let t;
    if (o.ate) {
      t = c.say('paisehEat', { n: me ? W.you : c.name(o.ate) }).replace(/^You eats\b/, 'You eat'); c.word(me ? w.eat : c.name(o.ate) + ' +' + o.worth, { size: me ? 92 : 56, color: me ? COL.gold : c.accent(o.ate), hold: 1100 }); c.play('eat');
      if (me) { c.play('crowdCheer'); c.shake(1.5); c.flash(COL.gold, 0.4); c.burst(c.w / 2, mid, { n: 20, kind: 'star', v: 560, size: 10, big: true }); } else c.play(inIt ? 'crowdOoh' : 'crowdLaugh', { v: 0.6 });
    } else if (n) { t = c.say('paisehClash', { k: n }); c.word(w.clash, { size: 74, color: COL.coral, hold: 1100, sub: all.some((id) => (c.V.game.eaten[id] || 0) < eaten[id]) ? w.lose : '' }); c.play('paiseh'); c.play('crowdLaugh'); c.shake(1.8); if (inIt) { c.flash(COL.red, 0.4); c.buzz([40, 40, 60]); } }
    else { t = c.say('paisehNobody'); c.word(w.none, { size: 58, color: COL.mint, hold: 1100 }); c.play('politeSigh'); c.play('crowdOoh', { v: 0.5 }); }
    // verdict card with everyone's pieces so far
    wash(); card = c.add(`<div class="ttl" style="font-size:18px;line-height:1.2">${esc(t)}</div><div class="mg-faces">${all.map((id) => c.face(id, o.grab.includes(id) ? 'hot' : '', `<span class="ct">${eaten[id]}</span>${o.grab.includes(id) ? `<span class="hd">${ICON.grab}</span>` : ''}`)).join('')}</div>`, 'mg-lock low mg-tally', c.top); pretty(card, 'translateX(-50%)');
    all.forEach((id) => { const was = eaten[id], is = c.V.game.eaten[id] || 0, e = card.querySelector(`[data-p="${id}"]`); eaten[id] = is; if (was === is || !e) return; c.after(420, () => { const k = e.querySelector('.ct'); k.textContent = is; c.squash(e, 1.35); const r = e.getBoundingClientRect(), b = c.el.getBoundingClientRect(), x = r.left - b.left + r.width / 2, y = r.top - b.top - 22, d = c.add(c.txt((is > was ? '+' : '') + (is - was), is > was ? COL.gold : '#ff8a78', 'font-size:36px'), 'mg-w', c.top); c.anim(d, [{ transform: `translate(${x}px,${y + 40}px) scale(.3)` }, { transform: `translate(${x}px,${y}px) scale(1.2)`, offset: 0.3 }, { transform: `translate(${x}px,${y}px)`, opacity: 1, offset: 0.8 }, { transform: `translate(${x}px,${y - 40}px)`, opacity: 0 }], { duration: 1500 }, () => d.remove()); }); });
  }
  function sync(first) {
    const g = G(); if (g.step !== step) newStep();
    if (g.open) { if (shownOpen !== g.open.step) opened(g.open, first && c.V.deadline - c.ctx.client.now() < 3000); return; }
    const mine = g.picks[c.me]; if (mine != null && dock) locked(mine);
    if (!everyone && (g.picked || []).length >= all.length) { everyone = true; c.play('drumroll', { v: 0.7 }); c.word(W.everyoneIn, { size: 40, hold: 260 }); }
  }
  return {
    frame(t) {
      if (step < 0) sync(true); const g = G(); if (!g.open && c.auto != null && t > autoAt) choose(autoPick);
      c.update({ worth: g.open ? g.open.worth : g.pot[g.step] + g.carry, step: g.step, picked: g.open ? all : (g.picked || []), phase: g.open ? 'open' : 'think' });
    },
    state() { sync(false); },
  };
}
