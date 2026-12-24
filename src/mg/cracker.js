// Pocket Rocket: one hides a firecracker and may claim anything. Everyone else picks a packet.
import { rng } from '../engine.js';
import { hash, esc, clamp, COL } from './core.js';
import { W, fillIn } from './words.js';
const BANG = 1150; // ms from open to the bang

export function cracker(c) {
  const w = W.cracker, all = c.V.players.map((p) => p.id), one = c.V.game.one, isOne = one === c.me, others = all.filter((id) => id !== one), G = () => c.V.game;
  let begun = false, opened = false, hidAt = null, full = 1, claimShown = null, sentPick = false, asked = '';
  const r = rng(G().seed ^ hash(c.me)), auto = { at: 0, pick: 0, claimAt: 0, claim: 0 };
  const boss = c.add('<div><div class="mg-say" style="display:none"></div></div>', 'mg-boss', c.top), sayEl = boss.firstChild.firstChild, foot = c.add('<div class="ttl"></div>', 'mg-lock', c.top), ttl = foot.firstChild;
  const labs = [0, 1, 2].map((i) => c.add(`<div>${c.txt(w.spots[i], '#fff', 'font-size:22px')}<div class="mg-faces" style="max-width:116px"></div></div>`, 'mg-lab', c.top));
  const where = (id) => c.project('packet', id) || { x: c.w * (0.19 + id * 0.31), y: c.h * 0.5 };
  const title = (s, color = '#fff') => { if (asked === s) return; asked = s; ttl.innerHTML = `<span style="font-size:22px;line-height:1.25;color:${color}">${esc(s)}</span>`; c.anim(ttl, [{ transform: 'scale(.7)' }, { transform: 'scale(1.08)', offset: 0.6 }, { transform: 'none' }], { duration: 260 }); };
  const bubble = (i) => { const b = sayEl; b.style.display = ''; b.innerHTML = `${esc(w.bluff)}<em>${esc(w.spots[i])}</em>${esc(w.bluffEnd)}`; c.anim(b, [{ transform: 'scale(.2) rotate(-8deg)' }, { transform: 'scale(1.14) rotate(3deg)', offset: 0.6 }, { transform: 'rotate(-1.5deg)' }], { duration: 340 }); };
  const hidden = () => (G().picked || []).includes(one);
  const canPick = (t) => !isOne && !G().open && (G().claim != null || (hidAt != null && t - hidAt > 3300) || t > 6500 || c.V.deadline - c.ctx.client.now() < full * 0.55);

  function packetAt(e) { const h = c.hit(e); if (h && h.kind === 'packet') return +h.id; if (e.gy < c.h * 0.24 || e.gy > c.h * 0.86) return -1; let b = 0, bd = 1e9; for (let i = 0; i < 3; i++) { const d = Math.abs(where(i).x - e.gx); if (d < bd) { bd = d; b = i; } } return b; }
  function choose(i) { // hide, claim or pick, whichever is mine to do now
    const g = G(); if (g.open) return; const p = where(i), mine = g.picks[c.me], y = p.y + 60;
    if (isOne && mine != null) { if (g.claim === i) return; c.play('pop'); c.buzz(12); c.ring(p.x, y, COL.gold, 1.4); c.ctx.client.send({ t: 'claim', pick: i }); return; }
    if (mine != null || sentPick) return; if (!isOne && !canPick(c.t)) { c.squash(ttl, 1.15); c.play('error', { v: 0.4 }); return; }
    sentPick = true; c.play('packet'); c.buzz(20); c.shake(0.5); c.burst(p.x, y, { n: 14 }); c.ring(p.x, y, '#fff', 1.6); c.ctx.client.send({ t: 'submit', step: 0, pick: i });
  }
  c.onTap((e) => { const i = packetAt(e); if (i >= 0) choose(i); }, 180);

  function sync(first) {
    const g = G(), mine = g.picks[c.me];
    if (g.claim != null && g.claim !== claimShown) { claimShown = g.claim; bubble(g.claim); c.play('type'); if (!isOne) c.play('crowdOoh', { v: 0.4 }); }
    if (hidden() && hidAt == null) { hidAt = c.t; if (!first) c.play('packet', { v: 0.6 }); if (!g.open) c.loop('fuse', true, { v: 0.35 }); }
    labs.forEach((d, i) => { const x = d.querySelector('.mg-t'), on = mine === i; x.style.setProperty('--c', on ? (isOne ? '#ff8a78' : COL.gold) : '#fff'); });
    if (g.open && !opened) { opened = true; reveal(g.open, first && c.V.deadline - c.ctx.client.now() < 3800); }
  }
  function reveal(o, late) {
    c.fx('open', { at: o.at, boom: o.boom, picks: o.picks }); foot.style.display = 'none'; sayEl.style.display = 'none'; if (!late) { c.loop('fuse', true, { v: 1 }); c.play('drumroll'); }
    labs.forEach((d, i) => { const f = d.querySelector('.mg-faces'); f.innerHTML = others.filter((id) => o.picks[id] === i).map((id) => c.face(id)).join(''); [...f.children].forEach((x, k) => c.anim(x, [{ transform: 'translateY(60px) scale(.2)' }, { transform: 'translateY(-6px) scale(1.15)', offset: 0.7 }, { transform: 'none' }], { duration: 380, delay: 90 * k, fill: 'backwards' })); });
    c.after(late ? 60 : BANG, () => {
      c.loop('fuse', false); const p = where(o.at), hit = o.boom.includes(c.me), n = o.boom.length;
      if (n) { c.play('boom'); c.play('crowdLaugh'); c.shake(2.6); c.flash('#fff', 0.85, 420); c.buzz([80, 40, 120]); c.burst(p.x, p.y + 50, { n: 46, v: 760, colors: ['#ff4a3d', COL.gold, '#ffd9b0', COL.mango], size: 12, big: true }); c.ring(p.x, p.y + 50, COL.gold, 3); } else { c.play('safe'); c.play('crowdCheer'); c.shake(0.8); c.burst(c.w / 2, c.h * 0.3, { n: 26 }); }
      const big = isOne ? (n ? w.gotcha : '') : hit ? w.boom : w.safe; if (big) c.word(big, { size: 80, color: isOne ? COL.gold : hit ? '#ff6b57' : COL.mint, hold: 850 }); // then it clears off, so everybody sees the culprit laughing
      const v = { n: c.name(one), k: n, m: n === 1 ? (hit ? W.you.toLowerCase() : c.name(o.boom[0])) : '' }, who = fillIn(isOne ? (n > 1 ? w.youGot : n ? w.youGot1 : w.youNone) : n > 1 ? w.fooled : n ? w.fooled1 : w.nobody, v);
      foot.className = 'mg-lock mg-got'; foot.style.display = ''; foot.innerHTML = `${c.face(one)}<span><b style="color:${n ? c.accent(one) : '#b6ffdf'}">${esc(who)}</b><small>${esc(n ? c.say('crackerBoom', { k: n }) : c.say('crackerSafe'))}</small></span>`; c.anim(foot, [{ transform: 'translateX(-50%) translateY(160px)' }, { transform: 'translateX(-50%) translateY(-10px)', offset: 0.7 }, { transform: 'translateX(-50%)' }], { duration: 340 });
      labs[o.at].querySelectorAll('.mg-face').forEach((f, i) => { f.classList.add('soot'); c.anim(f, [{ transform: 'none' }, { transform: 'translateY(-46px) rotate(200deg) scale(1.3)', offset: 0.45 }, { transform: 'rotate(372deg)' }], { duration: 620, delay: i * 60 }); }); labs.forEach((d, i) => { d.classList.toggle('dim', i !== o.at); });
    });
  }
  return {
    frame(t) {
      const g = G();
      if (!begun) { begun = true; full = Math.max(2000, c.V.deadline - c.ctx.client.now()); auto.at = t + (isOne ? 900 : 1500) + r() * 1500; auto.pick = Math.floor(r() * 3); auto.claimAt = auto.at + 900; auto.claim = Math.floor(r() * 3); if (!g.open) c.go(isOne ? { goal: W.goal.crackerOne } : {}); sync(true); }
      if (!g.open) {
        const mine = g.picks[c.me], can = canPick(t);
        if (isOne) title(mine == null ? c.sayOnce('crackerHide') : g.claim == null ? c.sayOnce('crackerClaim') : w.change); else title(mine != null || sentPick ? W.locked : can ? (g.claim != null ? w.trust : w.pickOne) : c.sayOnce('crackerWait', { n: c.name(one) }), mine != null ? '#b6ffdf' : '#fff');
        if (c.auto != null) { if (mine == null && !sentPick && t > auto.at && (isOne || can)) choose(auto.pick); else if (isOne && mine != null && g.claim == null && t > auto.claimAt) choose(auto.claim); }
      }
      let head = c.project('player', one); if (!head || head.y > c.h * 0.42) head = { x: c.w / 2, y: c.h * 0.32 }; boss.style.transform = `translate(${clamp(head.x, 110, c.w - 110).toFixed(1)}px,${Math.max(head.y - 14, c.h * 0.27).toFixed(1)}px)`;
      const pull = !g.open && ((!isOne && canPick(t) && g.picks[c.me] == null) || (isOne && (g.picks[c.me] == null || g.claim == null)));
      labs.forEach((d, i) => { const p = where(i); d.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y - 26 + (pull ? Math.sin(t / 170 + i * 0.9) * 5 : 0)).toFixed(1)}px)`; });
      c.update({ one, claim: g.claim, mine: g.picks[c.me] == null ? null : g.picks[c.me], picked: g.open ? all : (g.picked || []), phase: g.open ? 'open' : hidden() ? 'pick' : 'hide' });
    },
    state() { sync(false); },
  };
}
