// One object for the whole app: solo games, hosting, joining. ui.js and minigames.js only talk to this.
import * as E from './engine.js';
import { createHost } from './flow.js';
import { netFor, NET_VER } from './net.js';
import { CHAR_IDS } from './content.js';

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ';
// Bots take a name that suits who they are playing. Every list has two, in case a guest already uses one.
const BOT_NAMES = { auntie: ['Mei', 'Doris'], uncle: ['Boon', 'Raju'], nsboy: ['Wei Jie', 'Hafiz'], rider: ['Priya', 'Suri'], student: ['Xin Yi', 'Hui Min'], office: ['Ravi', 'Arjun'], makcik: ['Siti', 'Nurul'], cyclist: ['Hakim', 'Desmond'] };
const clone = (x) => JSON.parse(JSON.stringify(x));
const clean = (s, d) => String(s || '').replace(/[<>&"']/g, '').trim().slice(0, 12) || d;

export function createClient(opts = {}) {
  const hs = {}; let tries = 0; // bumped by leave(): a host() or join() that finishes after the player moved on closes itself
  const gone = () => Object.assign(new Error('cancelled'), { type: 'cancelled' });
  let H = null, room = null, link = null, guests = [], timer = 0, offset = 0, want = null, retry = 0;
  const c = {
    mode: null,        // null | 'solo' | 'host' | 'guest'
    me: null,          // my player id
    V: null,           // engine view: what I'm allowed to see
    lobby: null,       // { code, edition, players:[{id,name,char,bot,host}], relays, full }
    live: {},          // { pid: 0..1 } progress during skill games and the dash
    on(ev, f) { (hs[ev] = hs[ev] || []).push(f); return () => { hs[ev] = hs[ev].filter((x) => x !== f); }; },
    now: () => Date.now() + offset,        // host clock, the clock V.deadline uses
    get isHost() { return c.mode === 'solo' || c.mode === 'host'; },
  };
  const fire = (ev, ...a) => (hs[ev] || []).slice().forEach((f) => { try { f(...a); } catch (e) { console.error(e); } });

  // ---- shared: run a match on this phone ----
  function run(players, edition, o = {}) {
    const seed = o.seed != null ? o.seed : Math.floor(Math.random() * 2 ** 31);
    H = createHost({ players, seed, edition, rounds: o.rounds || E.ROUNDS, only: o.only || null, pace: o.pace || 1, now: Date.now(), emit: push, live: (m) => { Object.assign(c.live, m); fire('live', c.live); if (room) cast({ t: 'live', m: c.live }); } });
    c.live = {}; clearInterval(timer); timer = setInterval(() => { if (H) H.tick(Date.now()); }, 100);
    H.start();
  }
  function cast(m) { if (room && guests.some((g) => g.c.cast)) room.cast(m); guests.forEach((g) => { if (!g.c.cast) g.c.fast(m); }); }
  function push(ev) { // after every engine change
    if (!H) return; const S = H.S;
    if (ev.some((e) => e.e === 'play' || e.e === 'finale')) c.live = {};
    c.V = E.view(S, c.me); fire('state', c.V, ev);
    guests.forEach((g) => { if (g.pid) g.c.send({ t: 'st', V: E.view(S, g.pid), ev, now: Date.now() }); });
  }

  // ---- solo ----
  c.solo = ({ name, char, edition = 'cny', bots = 3, level = 'normal', ...o }) => {
    c.leave(); c.mode = 'solo'; c.me = 'p0';
    run(fill([{ id: 'p0', name: clean(name, 'You'), char }], 1 + bots, level), edition, o);
  };
  function fill(list, n, level) { // adds bots with characters and names nobody else has
    const out = list.slice(), chars = CHAR_IDS.filter((x) => !out.some((p) => p.char === x)), nameFor = (ch) => (BOT_NAMES[ch] || []).filter((x) => !out.some((p) => p.name.toLowerCase() === x.toLowerCase())).sort(() => Math.random() - 0.5)[0] || 'Bot';
    chars.sort(() => Math.random() - 0.5);
    while (out.length < Math.min(E.MAX_SEATS, Math.max(E.MIN_SEATS, n))) { const ch = chars.pop() || CHAR_IDS[0]; out.push({ id: 'b' + out.length, name: nameFor(ch), char: ch, bot: level }); }
    return out;
  }

  // ---- host a room ----
  c.host = async ({ name, char, edition = 'cny' }) => {
    c.leave(); const my = tries; let code = '', got = null;
    for (let n = 0; n < 4 && !got; n++) {
      code = opts.code || Array.from({ length: 4 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
      try { got = await netFor().host(code, (cn) => { if (my === tries) onConn(cn); else cn.close(); }); } catch (e) { if (my !== tries) throw gone(); if (e.type !== 'unavailable-id') throw e; }
      if (my !== tries) { if (got) got.close(); throw gone(); }
    }
    room = got; if (!room) throw Object.assign(new Error('busy'), { type: 'network' });
    c.mode = 'host'; c.me = 'p0';
    c.lobby = { code, edition, players: [{ id: 'p0', name: clean(name, 'Host'), char, host: true }], bots: 'normal', relays: room.relays };
    room.onChange = () => { if (c.lobby) { c.lobby.relays = room.relays; lobby(); } };
    lobby(); return code;
  };
  function lobby() { if (!c.lobby) return; fire('lobby', c.lobby); guests.forEach((g) => { if (g.pid) g.c.send({ t: 'lobby', L: open(), me: g.pid }); }); }
  const open = () => ({ ...c.lobby, players: c.lobby.players.map(({ key: _, ...p }) => p) }); // reconnect keys stay on the host
  function onConn(cn) {
    const g = { c: cn, pid: null }; guests.push(g);
    cn.on('data', (m) => { if (m && typeof m === 'object') fromGuest(g, m); });
    cn.on('close', () => { guests = guests.filter((x) => x !== g); if (!g.pid) return; if (H && H.S.phase !== 'podium') { H.setBot(g.pid); } else if (c.lobby) { c.lobby.players = c.lobby.players.filter((p) => p.id !== g.pid); lobby(); } });
  }
  function fromGuest(g, m) {
    if (m.t === 'hello') {
      if (g.pid || !c.lobby) return;
      let old = c.lobby.players.find((p) => p.key && p.key === m.key);   // same tab coming back
      if (!old && m.was) { // same phone, new tab: it gets its seat back once the old tab is closed or has gone quiet
        const p = c.lobby.players.find((x) => x.key && x.key === m.was), at = p && guests.find((x) => x !== g && x.pid === p.id);
        if (p && (!at || Date.now() - at.c.last > 7000)) { old = p; p.key = String(m.key || ''); }
      }
      if (old) { const stale = guests.find((x) => x !== g && x.pid === old.id); if (stale) { stale.pid = null; stale.c.close(); } }
      if (old && !guests.some((x) => x.pid === old.id)) { g.pid = old.id; if (H) { if (H.S.phase !== 'podium') H.setBot(old.id, null); g.c.send({ t: 'lobby', L: open(), me: g.pid }); g.c.send({ t: 'st', V: E.view(H.S, g.pid), ev: [], now: Date.now() }); } else lobby(); return; }
      const over = H && H.S.phase === 'podium'; if (over) here(); // newcomers may take a seat while everyone is at the party on the roof
      if (H && !over) { g.c.send({ t: 'no', why: 'started' }); return; }
      if (c.lobby.players.length >= E.MAX_SEATS) { g.c.send({ t: 'no', why: 'full' }); return; }
      let n = 1; while (c.lobby.players.some((p) => p.id === 'p' + n)) n++;
      g.pid = 'p' + n;
      const used = c.lobby.players.map((p) => p.char), char = CHAR_IDS.includes(m.char) && !used.includes(m.char) ? m.char : CHAR_IDS.find((x) => !used.includes(x)) || CHAR_IDS[0];
      let nm = clean(m.name, 'Player ' + (n + 1)); while (c.lobby.players.some((p) => p.name === nm)) nm = nm.slice(0, 10) + ' ' + (n + 1);
      c.lobby.players.push({ id: g.pid, name: nm, char, key: String(m.key || '') }); lobby(); return;
    }
    if (!g.pid) return;
    if (m.t === 'char' && c.lobby && !H) { setChar(g.pid, m.char); return; }
    if (m.t === 'live') { if (H) H.setLive(g.pid, m.v); return; }
    if (m.t === 'do' && H && m.a && typeof m.a === 'object' && ['ready', 'submit', 'claim', 'jam', 'choose'].includes(m.a.t)) H.act({ ...m.a, pid: g.pid });
    if (m.t === 'ping') g.c.fast({ t: 'pong', at: m.at, now: Date.now() });
  }
  function setChar(pid, char) { if (!CHAR_IDS.includes(char) || c.lobby.players.some((p) => p.char === char && p.id !== pid)) return; const p = c.lobby.players.find((x) => x.id === pid); if (p) { p.char = char; lobby(); } }
  c.setEdition = (e) => { if (c.mode === 'host' && c.lobby && !H) { c.lobby.edition = e; lobby(); } };
  c.setChar = (char) => { if (c.mode === 'host') setChar('p0', char); else if (c.mode === 'guest' && link) link.send({ t: 'char', char }); };
  c.start = (o = {}) => { // host only: bots fill the empty seats
    if (c.mode !== 'host' || !c.lobby) return; const P = c.lobby.players.map(({ id, name, char }) => ({ id, name, char }));
    run(fill(P, Math.max(P.length, o.seats || E.MIN_SEATS), c.lobby.bots), c.lobby.edition, o);
  };
  c.again = (o = {}) => { if (c.mode === 'solo') { const S = H.S; const me = E.P(S, 'p0'); run(S.players.map(({ id, name, char, bot }) => ({ id, name, char, bot })), S.edition, o); return me; } if (c.mode === 'host') { H = null; clearInterval(timer); here(); c.start(o); } };
  const here = () => { c.lobby.players = c.lobby.players.filter((p) => p.host || guests.some((g) => g.pid === p.id)); }; // people who left are not waited for
  c.toLobby = () => { if (c.mode !== 'host') return; H = null; clearInterval(timer); c.V = null; here(); lobby(); };

  // ---- join a room ----
  c.join = async ({ code, name, char }) => {
    c.leave(); const my = tries; want = { code: String(code || '').trim().toUpperCase(), name, char, key: key() }; want.was = seat(want.code);
    let got; try { got = await netFor().join(want.code); } catch (e) { throw my === tries ? e : gone(); }
    if (my !== tries) { got.close(); throw gone(); }
    link = got; c.mode = 'guest'; wire(); return want.code;
  };
  function key() { let k; try { k = sessionStorage.getItem('htl.key'); if (!k) { k = Math.random().toString(36).slice(2); sessionStorage.setItem('htl.key', k); } } catch (e) { k = Math.random().toString(36).slice(2); } return k; }
  // The seat this phone had, kept for a new tab: closing the page must not cost anyone their match.
  const SEAT = 'htl.seat', HOLD = 3 * 3600e3;
  function seat(code) { try { const s = JSON.parse(localStorage.getItem(SEAT) || 'null'); return s && s.code === code && Date.now() - s.at < HOLD ? s.key : ''; } catch (e) { return ''; } }
  function keepSeat() { if (want) try { localStorage.setItem(SEAT, JSON.stringify({ code: want.code, key: want.key, at: Date.now() })); } catch (e) { /* private mode */ } }
  // The page is closing for good: say so now, or the others wait half a minute for a phone that is gone. A mini-game sends its score first, then calls this itself.
  c.closing = () => { if (c.mode === 'host') guests.forEach((g) => { g.c.send({ t: 'bye' }); }); else if (link) { const l = link; link = null; l.close(); } };
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pagehide', (e) => { if (!e.persisted && !(c.V && /^(play|finale)$/.test(c.V.phase))) c.closing(); });
  function wire() {
    const L = link; L.on('data', (m) => { if (L === link) fromHost(m); });
    L.on('close', () => { if (L !== link) return; link = null; fire('net', 'lost'); again(); });
    L.send({ t: 'hello', name: want.name, char: want.char, key: want.key, was: want.was }); L.fast({ t: 'ping', at: Date.now() });
  }
  async function again() { // reconnect a few times before giving up
    const w = want; for (retry = 1; retry <= 5 && want === w && !link; retry++) { await new Promise((r) => setTimeout(r, 1500 * retry)); if (want !== w) return; try { link = await netFor().join(w.code); wire(); fire('net', 'back'); return; } catch (e) { /* try again */ } }
    if (want === w && !link) { fire('net', 'gone'); }
  }
  let best = 1e9;
  function fromHost(m) {
    if (m.t === 'lobby') { c.lobby = m.L; c.me = m.me; keepSeat(); if (c.V && c.V.phase === 'podium') c.V = null; fire('lobby', c.lobby); }
    if (m.t === 'st') { if (best > 1e8) offset = m.now - Date.now(); c.me = m.V.me; if (m.ev.some((e) => e.e === 'play' || e.e === 'finale')) c.live = {}; c.V = m.V; fire('state', c.V, m.ev); }
    if (m.t === 'live') { Object.assign(c.live, m.m); fire('live', c.live); }
    if (m.t === 'no') { const w = m.why; c.leave(); fire('net', w); }
    if (m.t === 'bye') { c.leave(); fire('net', 'closed'); }
    if (m.t === 'pong') { const rtt = Date.now() - m.at; if (rtt < best) { best = rtt; offset = Math.round(m.now + rtt / 2 - Date.now()); } }
  }

  // ---- playing ----
  c.send = (a) => { // ready, submit, claim, jam, choose
    if (c.isHost) return H ? H.act({ ...a, pid: c.me }) : false;
    if (link) { link.send({ t: 'do', a }); return true; } return false;
  };
  let lastLive = 0;
  c.sendLive = (v) => { const n = Date.now(); c.live[c.me] = v; if (n - lastLive < 330) return; lastLive = n; if (c.isHost) { if (H) H.setLive(c.me, v); } else if (link) link.fast({ t: 'live', v: Math.round(v * 1000) / 1000 }); };
  c.leave = () => {
    tries++;
    clearInterval(timer); timer = 0; if (H) H.stop(); H = null; want = null; best = 1e9; offset = 0;
    guests.forEach((g) => g.c.send({ t: 'bye' })); const r = room, l = link; guests = []; room = null; link = null;
    setTimeout(() => { if (r) r.close(); if (l) l.close(); }, 250);
    c.mode = null; c.me = null; c.V = null; c.lobby = null; c.live = {};
  };
  c.errText = (e) => ({ 'peer-unavailable': 'No room with that code. Check it with your friend.', version: 'Your phones have different versions. Everyone close the game and open it again.', connect: 'Found the room but the phones could not link. Check your internet and try again.', timeout: 'The room did not answer. Ask the host to keep the game open.' }[e && e.type] || 'Could not reach the online service. Check your internet and try again.');
  c._host = () => H; // tests
  return c;
}
