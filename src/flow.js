// Host driver: runs the engine, the clock and the bots.
// No timers of its own: call host.tick(now) often (the client does this every 100 ms).
import * as E from './engine.js';

export const TIME = { // ms per phase
  opening: 21000, intro: 13500, introTwist: 4000, grace: 1800, step: 10000, stepOne: 15000, stepFart: 26000, open: 3800, openCracker: 4800, openFart: 5600,
  results: 4000, prank: 7000, prankDone: 1900, lift: 8000, liftTeach: 6000, reveal: 5600, finaleIntro: 6500, finale: 45000, finaleTail: 9000,
};

export function createHost({ players, seed, edition, rounds, only, now, emit, live, pace = 1 }) {
  // emit(events): called after every change; read host.S and send view(S, pid) to each player.
  // live(map): progress bars during skill games and the dash, { pid: 0..1 }, about 5 times a second.
  const S = E.createMatch({ players, seed, edition, rounds, only });
  const r = E.rng((seed ^ 0x9E3779B9) >>> 0);
  const T = Object.fromEntries(Object.entries(TIME).map(([k, v]) => [k, v * pace]));
  let t = now, due = [], prog = {}, lastLive = 0, dead = false, startedAt = 0;
  const H = { S, act, tick, setLive, setBot, stop() { dead = true; }, get deadline() { return S.deadline; } };
  const bots = () => S.players.filter((p) => p.bot);
  const humans = () => S.players.filter((p) => !p.bot);
  const skill = (p) => E.BOT_SKILL[p.bot] || 0.5;
  const at = (ms, fn, pn = S.pn) => due.push({ t: t + ms, fn, pn });
  const wait = (ms) => { S.deadline = Math.round(t + ms); };

  function act(a) { // from players and from this driver
    if (dead) return false;
    const pn = S.pn, ev = E.act(S, a);
    if (!ev) return false;
    if (S.pn !== pn) enter();
    else if (a.t === 'step') stepIn();
    check();
    if (S.pn === pn || ev.length) emit(ev);
    return true;
  }
  const lag = (a, b) => (a + r() * (b - a)) * pace;

  function enter() {
    due = []; prog = {}; startedAt = t;
    const ph = S.phase;
    if (ph === 'opening' || ph === 'intro' || ph === 'finaleIntro') { wait(T[ph] + (ph === 'intro' && S.game.twist ? T.introTwist : 0)); bots().forEach((p) => at(lag(700, 2600), () => act({ t: 'ready', pid: p.id }))); }
    if (ph === 'play') {
      const G = S.game;
      if (G.kind === 'skill') {
        wait(G.dur * pace + T.grace);
        bots().forEach((p) => { const sc = E.botScore(G.type, skill(p), r); p._goal = sc / 1000; at(G.dur * pace * (0.94 + r() * 0.06), () => act({ t: 'submit', pid: p.id, score: sc })); });
      } else stepIn();
    }
    if (ph === 'results') wait(T.results);
    if (ph === 'prank') { wait(T.prank); const b = E.P(S, S.prank.by); if (b.bot) at(lag(1500, 2800), () => act({ t: 'jam', pid: b.id, target: E.botJam(S, b.id, r) })); }
    if (ph === 'lift') { const teach = S.round === 1 ? T.liftTeach : 0; wait(T.lift + teach); S.lift.who.map((id) => E.P(S, id)).filter((p) => p.bot).forEach((p) => at(teach * 0.6 + lag(1200, 3200), () => act({ t: 'choose', pid: p.id, pick: E.botLift(S, p.id, r) }))); }
    if (ph === 'reveal') wait(T.reveal);
    if (ph === 'finale') { wait(T.finale); bots().forEach((p) => { const ms = E.botDash(S.finale.need[p.id], skill(p), r); p._ms = ms * pace; at(ms * pace, () => act({ t: 'submit', pid: p.id, ms, steps: S.finale.need[p.id] })); }); }
    if (ph === 'podium') wait(0);
  }
  function stepIn() {
    const G = S.game; due = [];
    if (G.type === 'fart') {
      wait(T.stepFart);
      bots().forEach((p) => { if (r() < 0.9) at(lag(5200, 11000), () => act({ t: 'claim', pid: p.id, pick: E.botClaim(S, p.id, r) })); at(lag(12000, 19000), () => act({ t: 'submit', pid: p.id, step: G.step, pick: E.botPick(S, p.id, r) })); });
      return;
    }
    wait(G.type === 'cracker' ? T.stepOne : T.step);
    if (G.type === 'cracker' && E.P(S, G.one).bot) at(lag(1600, 3200), () => act({ t: 'claim', pid: G.one, pick: Math.floor(r() * E.PACKETS) }));
    bots().forEach((p) => at(p.id === G.one ? lag(900, 1500) : lag(3600, 7200), () => act({ t: 'submit', pid: p.id, step: G.step, pick: E.botPick(S, p.id, r) })));
  }
  // Moves on early when everybody has answered.
  function check() {
    const G = S.game, all = S.players.map((p) => p.id);
    if ((S.phase === 'opening' || S.phase === 'intro' || S.phase === 'finaleIntro') && all.every((id) => S.ready[id])) soon(500);
    if (S.phase === 'play' && G.kind === 'skill' && all.every((id) => G.scores[id] != null)) soon(400);
    else if (S.phase === 'play' && G.kind === 'skill' && humans().length && humans().every((p) => G.scores[p.id] != null)) due.forEach((d) => { d.t = Math.min(d.t, t + 500 + r() * 900); }); // nobody waits for bots
    if (S.phase === 'play' && G.kind === 'steps' && !G.open && all.every((id) => G.picks[id] != null)) soon(700);
    if (S.phase === 'prank' && S.prank.target) soon(T.prankDone);
    if (S.phase === 'lift' && S.lift.who.every((id) => S.lift.choices[id])) soon(700);
    if (S.phase === 'finale') { const d = Object.values(S.finale.done); if (d.length === all.length) soon(900); else if (d.some((x) => x.top)) soon(T.finaleTail); }
  }
  const soon = (ms) => { S.deadline = Math.min(S.deadline, Math.round(t + ms)); };

  function timeUp() {
    const G = S.game;
    switch (S.phase) {
      case 'opening': case 'intro': case 'finaleIntro': return act({ t: 'go' });
      case 'play':
        if (G.kind === 'skill') return act({ t: 'score' });
        if (!G.open) { act({ t: 'open' }); wait(G.type === 'cracker' ? T.openCracker : G.type === 'fart' ? T.openFart : T.open); emit([]); return true; }
        return act({ t: 'step' });
      case 'results': return act({ t: 'toPrank' });
      case 'prank':
        if (!S.prank.target) { act({ t: 'jam', pid: S.prank.by, target: E.botJam(S, S.prank.by, r) }); return true; }
        return act({ t: 'toLift' });
      case 'lift': return act({ t: 'doors' });
      case 'reveal': return act({ t: 'next' });
      case 'finale': return act({ t: 'end' });
      default: return false;
    }
  }
  function setLive(pid, v) { prog[pid] = Math.max(0, Math.min(1, +v || 0)); }
  function setBot(pid, lvl = 'normal') { // someone dropped out: a bot takes the seat; setBot(pid, null) gives it back
    const p = E.P(S, pid); if (!p || p.bot === lvl) return; p.bot = lvl;
    if (!lvl) { emit([{ e: 'back', pid }]); return; }
    const G = S.game; // finish whatever they still owe in this phase
    if (S.phase === 'opening' || S.phase === 'intro' || S.phase === 'finaleIntro') at(300, () => act({ t: 'ready', pid }));
    if (S.phase === 'play' && G.kind === 'skill') at(600, () => act({ t: 'submit', pid, score: E.botScore(G.type, skill(p), r) }));
    if (S.phase === 'play' && G.kind === 'steps' && !G.open) at(600, () => act({ t: 'submit', pid, step: G.step, pick: E.botPick(S, pid, r) }));
    if (S.phase === 'lift' && S.lift.who.includes(pid)) at(600, () => act({ t: 'choose', pid, pick: E.botLift(S, pid, r) }));
    if (S.phase === 'finale') at(E.botDash(S.finale.need[pid], skill(p), r) * pace, () => act({ t: 'submit', pid, ms: 30000, steps: S.finale.need[pid] }));
    emit([{ e: 'left', pid }]);
  }
  function tick(n) {
    if (dead || S.phase === 'podium') return;
    t = n;
    for (let guard = 0; guard < 50; guard++) { // run bot moves that are due
      const i = due.findIndex((d) => d.t <= t); if (i < 0) break;
      const d = due.splice(i, 1)[0]; if (d.pn === S.pn) d.fn();
    }
    if (t >= S.deadline && S.phase !== 'lobby') timeUp();
    if ((S.phase === 'play' && S.game.kind === 'skill') || S.phase === 'finale') {
      if (t - lastLive >= 200) {
        lastLive = t; const el = t - startedAt;
        bots().forEach((p) => { prog[p.id] = S.phase === 'finale' ? Math.min(1, el / (p._ms || 20000)) : Math.min(1, el / (S.game.dur * pace)) * (p._goal || 0.5); });
        live({ ...prog });
      }
    }
  }
  H.start = () => act({ t: 'start' });
  S.deadline = 0;
  return H;
}
export { humansOf };
const humansOf = (S) => S.players.filter((p) => !p.bot);
