// Party Bo Jio - rules engine.
// Pure state machine: no DOM, no timers, no Date, no Math.random. The host runs it and sends views.

export const VERSION = 1;
export const ROOF = 20;          // the rooftop. Storeys are 1 (void deck) to 19.
export const MIN_SEATS = 4;
export const MAX_SEATS = 8;
export const ROUNDS = 7;

// mode: 'ffa' everyone for themselves, 'teams' two teams, 'one' all against one
// kind: 'skill' each phone plays and submits a score, 'steps' secret picks revealed together
export const GAMES = {
  chope:   { mode: 'ffa',   kind: 'skill', dur: 20000 },
  chapteh: { mode: 'ffa',   kind: 'skill', dur: 20000 },
  eraser:  { mode: 'ffa',   kind: 'skill', dur: 24000 },
  mrt:     { mode: 'ffa',   kind: 'skill', dur: 21000 },
  teh:     { mode: 'teams', kind: 'skill', dur: 18000 },
  seat:    { mode: 'teams', kind: 'skill', dur: 18000 },
  yusheng: { mode: 'teams', kind: 'skill', dur: 14000 },
  paiseh:  { mode: 'ffa',   kind: 'steps', steps: 3 },
  cracker: { mode: 'one',   kind: 'steps', steps: 1 },
  fart:    { mode: 'one',   kind: 'steps', steps: 1 }, // someone farted in the lift: G.one is secret, everyone else knows one innocent person
};
export const GAME_IDS = Object.keys(GAMES);
export const PAYBACK = 2;        // last place slows somebody down after every 2nd mini-game
export const PACKETS = 3;        // firecracker game: packets on the table
export const PLATES = [1, 2, 3]; // paiseh game: value of each plate

// ---------- seeded random (state lives in S.r) ----------
export function rng(seed) { // standalone generator for clients: rng(S.game.seed)
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function rand(S) { S.r = (S.r + 0x6D2B79F5) >>> 0; let t = S.r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (S, n) => Math.floor(rand(S) * n);
function shuffle(S, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(S, i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export const P = (S, id) => S.players.find((p) => p.id === id);
const ids = (S) => S.players.map((p) => p.id);
const byFloor = (S) => S.players.slice().sort((a, b) => b.floor - a.floor || a.luck - b.luck);
export const leader = (S) => byFloor(S)[0].id;

// Lift B's twists, announced before the game card. V.game.twist
//   express: winners climb 2 extra floors   double: every climb this round counts double
export const TWISTS = ['express', 'double'];

// ---------- match ----------
export function createMatch({ players, seed = 1, edition = 'cny', rounds = ROUNDS, only = null }) {
  if (players.length < MIN_SEATS || players.length > MAX_SEATS) throw new Error('seats');
  const S = {
    v: VERSION, r: seed >>> 0, edition, rounds, round: 0, phase: 'lobby', pn: 0,
    players: players.map((p, i) => ({ id: p.id, name: p.name, char: p.char, bot: p.bot || null, seat: i, floor: 1, jam: false,
      stats: { wins: 0, lasts: 0, rides: 0, breaks: 0, stairs: 0, jammed: 0, jams: 0, grabs: 0, booms: 0 } })),
    order: [], twists: {}, game: null, lift: null, prank: null, finale: null, ready: {},
  };
  shuffle(S, S.players).forEach((p, i) => { p.luck = i; }); // breaks ties, so no seat has an edge
  if (rounds >= 5) { S.twists[Math.floor(rounds / 2)] = 'express'; S.twists[rounds - 1] = 'double'; }
  S.order = only ? Array.from({ length: rounds }, (_, i) => only[i % only.length]) : pickOrder(S, rounds);
  return S;
}
function pickOrder(S, rounds) {
  const openers = ['chope', 'chapteh', 'mrt'];
  for (let tries = 0; tries < 200; tries++) {
    let o = [];
    while (o.length < rounds) o = o.concat(shuffle(S, GAME_IDS));
    o = o.slice(0, rounds);
    if (!openers.includes(o[0])) continue;
    let ok = true;
    for (let i = 1; i < o.length; i++) if (o[i] === o[i - 1] || (GAMES[o[i]].mode !== 'ffa' && GAMES[o[i]].mode === GAMES[o[i - 1]].mode) || (GAMES[o[i]].kind === 'steps' && GAMES[o[i - 1]].kind === 'steps')) ok = false;
    if (ok) return o;
  }
  return GAME_IDS.slice(0, rounds);
}
const setPhase = (S, ph) => { S.phase = ph; S.pn++; S.ready = {}; };

// Every action goes through act(). It changes S in place and returns the list of events that happened.
// Bad or late actions return null and change nothing.
export function act(S, a) {
  const ev = [];
  const f = ACTIONS[a.t];
  if (!f) return null;
  return f(S, a, ev) === false ? null : ev;
}

const ACTIONS = {
  // lobby -> the opening show (rooftop party, everyone at the void deck, the rules in three pictures)
  start(S, a, ev) { if (S.phase !== 'lobby') return false; setPhase(S, 'opening'); ev.push({ e: 'opening' }); },

  // a player taps "Ready" on a card
  ready(S, a, ev) { if (!P(S, a.pid) || S.ready[a.pid]) return false; S.ready[a.pid] = 1; ev.push({ e: 'ready', pid: a.pid }); },

  // card -> play
  go(S, a, ev) {
    if (S.phase === 'opening') { nextRound(S, ev); return; }
    if (S.phase === 'intro') { setPhase(S, 'play'); ev.push({ e: 'play', type: S.game.type }); return; }
    if (S.phase === 'finaleIntro') { setPhase(S, 'finale'); ev.push({ e: 'finale' }); return; }
    return false;
  },

  // skill game: score >= 0, higher is better. steps game: step + pick.
  submit(S, a, ev) {
    const p = P(S, a.pid); if (!p) return false;
    if (S.phase === 'finale') {
      const F = S.finale; if (F.done[a.pid]) return false;
      const steps = clamp(+a.steps || 0, 0, F.need[a.pid]);
      F.done[a.pid] = { ms: clamp(+a.ms || 0, 0, 600000), steps, top: steps >= F.need[a.pid] };
      ev.push({ e: 'finish', pid: a.pid, top: F.done[a.pid].top });
      return;
    }
    if (S.phase !== 'play') return false;
    const G = S.game;
    if (GAMES[G.type].kind === 'skill') {
      if (G.scores[a.pid] != null) return false;
      G.scores[a.pid] = clamp(Math.round(+a.score || 0), 0, 1e6);
      ev.push({ e: 'scored', pid: a.pid });
      return;
    }
    if (G.open || a.step !== G.step || G.picks[a.pid] != null) return false;
    if (G.type === 'fart') { if (a.pick === a.pid || !P(S, a.pick)) return false; }
    else if (G.type === 'paiseh') { if (a.pick !== 'grab' && a.pick !== 'polite') return false; }
    else if (!(Number.isInteger(a.pick) && a.pick >= 0 && a.pick < PACKETS)) return false;
    G.picks[a.pid] = a.pick;
    ev.push({ e: 'picked', pid: a.pid });
  },

  // cracker game: the One sends a claim ("it's in packet 2"), true or not
  // fart game: anyone may vouch for one other person, once, true or not
  claim(S, a, ev) { const G = S.game;
    if (S.phase === 'play' && G.type === 'fart') { if (G.open || G.says[a.pid] || !P(S, a.pid) || !P(S, a.pick) || a.pick === a.pid) return false; G.says[a.pid] = a.pick; ev.push({ e: 'claim', pid: a.pid, pick: a.pick }); return; }
    if (S.phase !== 'play' || G.type !== 'cracker' || a.pid !== G.one || G.open || !(a.pick >= 0 && a.pick < PACKETS)) return false; G.claim = a.pick; ev.push({ e: 'claim', pid: a.pid, pick: a.pick }); },

  // steps game: open the picks. Missing picks get a safe default.
  open(S, a, ev) {
    const G = S.game; if (S.phase !== 'play' || GAMES[G.type].kind !== 'steps' || G.open) return false;
    for (const id of ids(S)) if (G.picks[id] == null) G.picks[id] = G.type === 'fart' ? '' : G.type === 'paiseh' ? 'polite' : ri(S, PACKETS);
    G.open = G.type === 'paiseh' ? openPlate(S, G) : G.type === 'fart' ? openFart(S, G) : openCracker(S, G);
    ev.push({ e: 'open', ...G.open });
  },
  // steps game: move to the next step, or to the results
  step(S, a, ev) {
    const G = S.game; if (S.phase !== 'play' || !G.open) return false;
    if (G.step + 1 < GAMES[G.type].steps) { G.step++; G.open = null; G.picks = {}; ev.push({ e: 'step', step: G.step }); return; }
    results(S, ev);
  },
  // skill game: everybody has submitted or time is up. Missing scores count as 0.
  score(S, a, ev) {
    if (S.phase !== 'play' || GAMES[S.game.type].kind !== 'skill') return false;
    for (const id of ids(S)) if (S.game.scores[id] == null) S.game.scores[id] = 0;
    results(S, ev);
  },

  // results -> prank card for last place, after every second mini-game (or straight to the lift)
  toPrank(S, a, ev) { if (S.phase !== 'results') return false; if (S.round % PAYBACK === 0 && S.game.last && prankTargets(S).length) { S.prank = { by: S.game.last, target: null }; setPhase(S, 'prank'); ev.push({ e: 'prank', by: S.prank.by }); } else toLift(S, ev); },
  // last place presses every button in someone's lift
  jam(S, a, ev) { if (S.phase !== 'prank' || a.pid !== S.prank.by || S.prank.target || !prankTargets(S).includes(a.target)) return false; const t = P(S, a.target); t.jam = true; t.stats.jammed++; P(S, a.pid).stats.jams++; S.prank.target = a.target; ev.push({ e: 'jam', by: a.pid, target: a.target }); },
  toLift(S, a, ev) { if (S.phase !== 'prank') return false; toLift(S, ev); },

  // stairs or lift, secret until the doors open
  choose(S, a, ev) { const L = S.lift; if (S.phase !== 'lift' || !L.who.includes(a.pid) || L.choices[a.pid] || (a.pick !== 'stairs' && a.pick !== 'lift')) return false; L.choices[a.pid] = a.pick; ev.push({ e: 'chose', pid: a.pid }); },
  doors(S, a, ev) {
    const L = S.lift; if (S.phase !== 'lift') return false;
    for (const id of L.who) if (!L.choices[id]) L.choices[id] = 'stairs';
    const riders = L.who.filter((id) => L.choices[id] === 'lift');
    const ok = riders.length <= L.spaces;
    const moves = [];
    for (const id of L.who) {
      const p = P(S, id);
      if (L.choices[id] === 'stairs') { p.stats.stairs++; moves.push(climb(S, p, 1, 'stairs')); }
      else if (ok) { p.stats.rides++; moves.push(climb(S, p, 3, 'lift')); }
      else { p.stats.breaks++; moves.push({ pid: id, from: p.floor, to: p.floor, by: 'stuck', jam: false }); }
    }
    L.out = { riders, ok, moves };
    setPhase(S, 'reveal'); ev.push({ e: 'doors', ...L.out });
  },

  // after the lift: next round, or the final dash
  next(S, a, ev) {
    if (S.phase !== 'reveal') return false;
    if (S.round < S.rounds) nextRound(S, ev); else toFinale(S, ev);
  },
  end(S, a, ev) {
    if (S.phase !== 'finale') return false;
    const F = S.finale;
    for (const id of ids(S)) if (!F.done[id]) F.done[id] = { ms: 600000, steps: 0, top: false };
    F.rank = ids(S).sort((x, y) => { const X = F.done[x], Y = F.done[y]; if (X.top !== Y.top) return X.top ? -1 : 1; if (X.top) return X.ms - Y.ms || P(S, y).floor - P(S, x).floor; return (F.need[x] - X.steps) - (F.need[y] - Y.steps) || P(S, y).floor - P(S, x).floor; });
    F.awards = awards(S);
    setPhase(S, 'podium'); ev.push({ e: 'podium', rank: F.rank });
  },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function climb(S, p, n, by) { // a jammed player's next climb of 2 or 3 floors stops at every floor, so it is only 1
  const from = p.floor; let jam = false;
  const tw = S.game && S.game.twist;
  if (n > 1 && p.jam) { n = 1; p.jam = false; jam = true; } else if (tw === 'express' && by === 'win') n += 2;
  if (tw === 'double') n *= 2;
  p.floor = Math.min(ROOF - 1, p.floor + n);
  return { pid: p.id, from, to: p.floor, by, jam };
}

function nextRound(S, ev) {
  S.round++;
  const type = S.order[S.round - 1], G = GAMES[type];
  S.lift = null; S.prank = null;
  S.game = { type, mode: G.mode, kind: G.kind, seed: ri(S, 2 ** 31), dur: G.dur || 0, teams: null, one: null, scores: {}, step: 0, picks: {}, open: null, out: null, last: null };
  if (G.mode === 'teams') { // snake by floor so both teams get strong and weak players
    const o = byFloor(S).map((p) => p.id), t = [[], []];
    o.forEach((id, i) => t[[0, 1, 1, 0][i % 4]].push(id));
    S.game.teams = rand(S) < 0.5 ? t : [t[1], t[0]];
  }
  if (type === 'paiseh') { S.game.pot = PLATES.slice(); S.game.eaten = Object.fromEntries(ids(S).map((id) => [id, 0])); S.game.carry = 0; }
  if (type === 'cracker') { S.game.one = leader(S); S.game.claim = null; }
  if (type === 'fart') { // says: what people told the room, { who: the person they vouch for }. clue: the innocent person each innocent player knows about
    const all = ids(S), one = all[ri(S, all.length)], ok = all.filter((id) => id !== one);
    S.game.one = one; S.game.says = {}; S.game.clue = Object.fromEntries(ok.map((id) => { const o = ok.filter((x) => x !== id); return [id, o[ri(S, o.length)]]; }));
  }
  const tw = S.game.twist = S.twists[S.round] || null;
  setPhase(S, 'intro'); ev.push({ e: 'round', round: S.round, type, twist: tw });
}

function openPlate(S, G) {
  const worth = G.pot[G.step] + G.carry;
  const grab = ids(S).filter((id) => G.picks[id] === 'grab');
  grab.forEach((id) => P(S, id).stats.grabs++);
  let ate = null;
  if (grab.length === 1) { ate = grab[0]; G.eaten[ate] += worth; G.carry = 0; }
  else if (grab.length === 0) G.carry = worth;                       // nobody dared: it is added to the next plate
  else { grab.forEach((id) => { G.eaten[id] = Math.max(0, G.eaten[id] - 1); }); G.carry = 0; }
  return { step: G.step, worth, grab, ate, carry: G.carry };
}
function openCracker(S, G) {
  const at = G.picks[G.one];
  const boom = ids(S).filter((id) => id !== G.one && G.picks[id] === at);
  boom.forEach((id) => P(S, id).stats.booms++);
  return { step: 0, at, boom, picks: { ...G.picks } };
}

function openFart(S, G) { // boom: everyone the culprit fooled (no vote counts as fooled)
  const boom = ids(S).filter((id) => id !== G.one && G.picks[id] !== G.one);
  return { step: 0, at: G.one, boom, picks: { ...G.picks } };
}

// Works out who won, moves the winners up, and finds last place.
function results(S, ev) {
  const G = S.game, all = ids(S), gains = {};
  const low = (list) => list.slice().sort((a, b) => P(S, a).floor - P(S, b).floor || P(S, b).luck - P(S, a).luck);
  let rank = [], last = null, winTeam = null;
  if (G.type === 'cracker' || G.type === 'fart') {
    const { boom } = G.open;
    if (boom.length) gains[G.one] = Math.min(3, boom.length);
    all.forEach((id) => { if (id !== G.one && !boom.includes(id)) gains[id] = 2; });
    rank = [all.filter((id) => gains[id]), all.filter((id) => !gains[id])].filter((x) => x.length);
    last = low(boom.length ? boom : [G.one])[0];
  } else {
    const sc = G.type === 'paiseh' ? G.eaten : G.scores; G.scores = { ...sc };
    if (G.mode === 'teams') {
      const avg = G.teams.map((t) => t.reduce((s, id) => s + sc[id], 0) / t.length);
      G.teamScores = avg.map((x) => Math.round(x));
      const fl = (t) => t.reduce((s, id) => s + P(S, id).floor, 0) / t.length;
      winTeam = avg[0] === avg[1] ? (fl(G.teams[0]) <= fl(G.teams[1]) ? 0 : 1) : (avg[0] > avg[1] ? 0 : 1);
      G.teams[winTeam].forEach((id) => { gains[id] = 2; });
      rank = [G.teams[winTeam].slice(), G.teams[1 - winTeam].slice()];
      const L = G.teams[1 - winTeam], m = Math.min(...L.map((id) => sc[id]));
      last = low(L.filter((id) => sc[id] === m))[0];
    } else {
      const vals = [...new Set(all.map((id) => sc[id]))].sort((a, b) => b - a);
      rank = vals.map((v) => all.filter((id) => sc[id] === v));
      // A tie at the top for more than half the table goes to whoever is lowest in the block.
      let win = rank[0]; if (win.length > Math.floor(all.length / 2)) win = [low(win)[0]];
      win.forEach((id) => { gains[id] = 3; });
      const pool = rank[rank.length - 1].filter((id) => !gains[id]);
      last = pool.length ? low(pool)[0] : null;
    }
  }
  const moves = [];
  for (const id of all) if (gains[id]) { const p = P(S, id); p.stats.wins++; moves.push(climb(S, p, gains[id], 'win')); }
  if (last) P(S, last).stats.lasts++;
  G.last = last;
  G.out = { rank, winners: all.filter((id) => gains[id]), winTeam, moves };
  setPhase(S, 'results'); ev.push({ e: 'results', ...G.out, last });
}

export function prankTargets(S) { const by = S.prank ? S.prank.by : S.game && S.game.last; return S.players.filter((p) => p.id !== by && !p.jam).map((p) => p.id); }

function toLift(S, ev) {
  const who = ids(S).filter((id) => !S.game.out.winners.includes(id));
  const n = who.length;
  // The lift already has neighbours inside, so there is always less space than people waiting.
  const spaces = n <= 1 ? 1 : 1 + ri(S, Math.max(1, Math.min(n - 1, Math.ceil(n * 0.6))));
  S.lift = { who, spaces, choices: {}, out: null };
  if (!n) { S.lift.out = { riders: [], ok: true, moves: [] }; setPhase(S, 'reveal'); ev.push({ e: 'doors', ...S.lift.out }); return; }
  setPhase(S, 'lift'); ev.push({ e: 'lift', who, spaces });
}

export const DASH = { base: 46, perFloor: 1.5, max: 14 }; // steps to climb in the final dash
function toFinale(S, ev) {
  const top = Math.max(...S.players.map((p) => p.floor));
  S.game = null; S.lift = null; S.prank = null;
  S.finale = { seed: ri(S, 2 ** 31), need: {}, done: {}, rank: null, awards: null };
  for (const p of S.players) { S.finale.need[p.id] = DASH.base + Math.min(DASH.max, Math.round((top - p.floor) * DASH.perFloor)); p.jam = false; }
  setPhase(S, 'finaleIntro'); ev.push({ e: 'finaleIntro' });
}
// Which side is blocked on each step of the dash. Same for everybody: 0 = clear, 1 = left blocked, 2 = right blocked.
export function dashPattern(seed, n = 80) {
  const r = rng(seed), out = [0, 0]; let side = r() < 0.5 ? 1 : 2, run = 0;
  while (out.length < n) { if (out.length % 2 === 1 && r() < 0.35) { out.push(0); continue; } if (run >= 3 || r() < 0.42) { side = 3 - side; run = 0; } run++; out.push(side); }
  return out;
}

// Everybody goes home with one funny title. Award ids are named in content.js.
export const AWARDS = ['champion', 'unlucky', 'kiasu', 'stairs', 'victim', 'bully', 'greedy', 'boom', 'dishes', 'steady'];
function awards(S) {
  const out = {}, left = new Set(ids(S)); const w = S.finale.rank[0]; out[w] = 'champion'; left.delete(w);
  const by = [['kiasu', 'breaks', 2], ['victim', 'jammed', 2], ['boom', 'booms', 1], ['bully', 'jams', 2], ['greedy', 'grabs', 2], ['stairs', 'stairs', 3], ['dishes', 'lasts', 2], ['unlucky', 'breaks', 1]];
  for (const [aw, st, min] of by) { const c = [...left].sort((a, b) => P(S, b).stats[st] - P(S, a).stats[st])[0]; if (c && P(S, c).stats[st] >= min) { out[c] = aw; left.delete(c); } }
  left.forEach((id) => { out[id] = 'steady'; });
  return out;
}

// What one player is allowed to see. Send this, never S.
export function view(S, pid) {
  const V = JSON.parse(JSON.stringify(S)); delete V.r;
  V.me = pid;
  V.order = V.order.slice(0, V.round); delete V.twists;
  if (V.game && V.game.picks && !V.game.open) { const mine = V.game.picks[pid]; V.game.picked = Object.keys(V.game.picks); V.game.picks = mine == null ? {} : { [pid]: mine }; }
  if (V.game && V.game.type === 'fart' && !V.game.open && V.phase !== 'results') { V.game.mine = V.game.one === pid; V.game.one = null; V.game.clue = V.game.clue[pid] ? { [pid]: V.game.clue[pid] } : {}; }
  if (V.lift && V.phase === 'lift') { const mine = V.lift.choices[pid]; V.lift.chosen = Object.keys(V.lift.choices); V.lift.choices = mine ? { [pid]: mine } : {}; }
  return V;
}

// ---------- bots (host only). r is any random function; skill 0..1 ----------
export const BOT_SKILL = { easy: 0.35, normal: 0.55, sharp: 0.78 };
const gauss = (r) => (r() + r() + r() + r() - 2) / 0.577;
export const SCORE_MAX = { chope: 1000, chapteh: 1000, eraser: 1000, mrt: 1000, teh: 1000, seat: 1000, yusheng: 1000 }; // all skill games score 0..1000
export function botScore(type, skill, r) { return Math.round(clamp(260 + skill * 560 + gauss(r) * 120, 40, 985)); }
export function botPick(S, pid, r) {
  const G = S.game, n = S.players.length;
  if (G.type === 'paiseh') return r() < 0.16 + 1.1 / n + G.step * 0.04 ? 'grab' : 'polite';
  if (G.type === 'fart') { // nobody votes for the person they know about; people nobody vouches for look guilty
    const o = S.players.map((p) => p.id).filter((id) => id !== pid && id !== G.clue[pid]), sus = (id) => 1 + (Object.entries(G.says).some(([w, x]) => x === id && w !== id) ? 0 : 1.1) + (G.says[id] ? 0 : 0.5);
    let x = r() * o.reduce((t, id) => t + sus(id), 0); for (const id of o) { x -= sus(id); if (x <= 0) return id; } return o[0];
  }
  if (pid === G.one || G.claim == null) return Math.floor(r() * PACKETS);
  return r() < 0.3 ? G.claim : (G.claim + 1 + Math.floor(r() * (PACKETS - 1))) % PACKETS;
}
export function botClaim(S, pid, r) { const G = S.game; if (G.type !== 'fart') return Math.floor(r() * PACKETS); if (G.clue[pid]) return G.clue[pid]; const o = S.players.map((p) => p.id).filter((id) => id !== pid); return o[Math.floor(r() * o.length)]; }
export function botLift(S, pid, r) { const L = S.lift, n = L.who.length; if (n <= 1) return 'lift'; const top = Math.max(...S.players.map((p) => p.floor)), gap = top - P(S, pid).floor; return r() < clamp(L.spaces / n * 0.95 + gap * 0.012, 0.12, 0.9) ? 'lift' : 'stairs'; }
export function botJam(S, pid, r) { const t = prankTargets(S).map((id) => P(S, id)).sort((a, b) => b.floor - a.floor || a.luck - b.luck); return (r() < 0.72 || t.length < 2 ? t[0] : t[1 + Math.floor(r() * (t.length - 1))]).id; }
export function botDash(need, skill, r) { const rate = 3.1 + skill * 2.0 + gauss(r) * 0.35, slips = Math.max(0, Math.round((1 - skill) * 6 + gauss(r) * 1.4)); return Math.round((need / Math.max(2, rate) + slips * 0.65) * 1000); }
