// Every screen, the HUD and the flow between phases.
// Order of this file: button labels, lettering, icons and art, small helpers, createUI (title, room, match phases).
import { TITLE, TAGLINE, CHARS, CHAR_IDS, TEAMS, AWARDS, STEADY, LINES, gameText, say, hostSay, fill } from './content.js';
import * as MG from './minigames.js'; import { floorAt } from './mg/dash.js';
import { prankTargets, ROOF } from './engine.js';
import { TIME } from './flow.js';

// ---------- every label the UI adds itself. Longer jokes live in content.js. No em dashes. ----------
const TXT = {
  play: 'Play now', noStart: 'Could not start. Tap Play again', host: 'Host a room', join: 'Join a room', xmas: 'Christmas', cny: 'CNY', help: 'How to play', sound: 'Sound',
  who: 'Who are you?', name: 'Your name', okMe: "That's me", change: 'Change character', taken: 'Taken', done: 'Done',
  code: 'Room code', share: 'Share link', copied: 'Link copied', shareMsg: `Come play ${TITLE} with me!`, start: 'Start', startBots: 'Start with bots', 
  waitHost: 'Waiting for {n} to start', opening: 'Opening a room', finding: 'Finding room {c}', typeCode: 'Type the room code',
  cancel: 'Cancel', back: 'Back', retry: 'Try again', stay: 'Stay', leave: 'Leave', leaveQ: 'Leave the game?', leaveBot: 'A bot will take your place.', leaveHost: 'You are the host. The room will close for everyone.', leaveSolo: 'This game will be lost.', leaveRoom: 'You can join again with the code.',
  mini: 'Mini-game', of: 'of', finale: 'Last race', level: 'Floor', ready: 'Ready', readyOn: 'Ready', wait: 'Waiting for {n}', waitYou: 'Waiting for you', allIn: 'Everyone is in', you: 'You', and: 'and', more: 'more',
  vs: 'vs', 
  boom: 'Boom', safe: 'Safe', hid: 'Hid it', didIt: 'Did it', fool: 'Wrong', right: 'Right', upFor: 'Up {k} floors', upOne: 'Up 1 floor', jamHit: 'Up {k} only',
  whyWon: 'You won', whyTeam: 'Your team won', whyDodge: 'You dodged it', whyHid: 'They picked yours', whyCaught: 'You knew who it was', whyFooled: 'You fooled them', whyLift: 'The lift fit', whyStairs: 'You took the stairs', whyJam: 'Slow lift', whyFull: 'Lift was full', noneUp: 'Nobody moved', iStay: 'You did not move',
  otherTeam: 'The other team', theyWon: '{n} won', theyLift: '{n} took the lift', theyStairs: '{n} took the stairs', theyUp: '{n} went up', gained: '{n} +{k} floors', gained1: '{n} +1 floor', gainedN: 'They go up {k}', behindAll: '{k} behind the leaders', teamWins: 'Your team wins!', teamLoses: 'They won', prankBy: 'From {n}', noGain: 'Nobody gained on you', nowOnly: 'Floor {f}',
  lead: 'You lead by {k}', leadTie: 'Tied for first', behind: '{k} behind {n}', wins: '{n} wins!', win2: '{n} win!', youWin: 'You win!', caught: '{n} got {k}', nobodyHit: 'Everyone is safe', fooled: '{n} fooled {k}', gotOut: '{n} got caught',
  passYou: 'You passed {n}', passMe: '{n} passed you', passUs: 'Your team is ahead', passThem: 'They are ahead', us: 'Us', them: 'Them', go: 'Go',
  // what winning is worth, from the engine's real numbers
  stake: 'Win: up {k} floors', stakeTeam: 'Winning team: up {k} floors', stakeSafe: 'Stay safe: up {k} floors', stakeOne: 'Catch people: up {a} each', stakeOneX: 'Catch people: up {a} to {b} floors', stakeFart: 'Fool people: up {a} each. Catch them: up {k} floors', stakeFartX: 'Fool people: up {a} to {b}. Catch them: up {k} floors', stakeJam: 'Slow lift: your next win or lift ride is up {k} only', stakeHead: 'Higher floor = head start',
  // the opening and the host
  roof: ['Rooftop', 'party.', 'Tonight.'], here: 'You are here', whoSolo: 'You against {n} neighbours', whoRoom: 'Everyone on their own phone', hostName: 'Lift B', hostJob: 'Your host', cap1: 'Win a mini-game, go up 3 floors', cap2: 'Higher floor = head start', cap3: 'First to the roof wins', skip: 'Skip', skipped: 'Skipping',
  tw: { express: 'Express', double: 'Double' }, twSub: { express: 'Winners go up 2 extra floors', double: 'Every climb counts double' },
  prankAsk: 'Who goes up only 1 floor next?', prankWait: '{n} came last and is choosing who gets the slow lift.', prankTime: 'Slow lift', prankHit: 'Slow lift for {n}', prankMe: 'Slow lift for you', youLow: 'you', prankDoes: 'Next win or lift ride: up {k} only',
  // one line under the winner: why, and how close
  vsYou: '{n}\u00a0{a}, you\u00a0{b}.', youVs: 'You\u00a0{a}, {n}\u00a0{b}.', close: 'So close.', teamWon: 'Your team won by {k}', teamLost: 'Your team lost by {k}', teamHair: 'Tie. The lower team goes up', teamHairL: 'Tie. The lower team goes up', mineOf: '{n} (you)',
  bangHid: '{k} of {t} picked yours', bangIn: 'It was in number {a}. You picked {b}.', bangAt: 'It was in number {a}. So did you.', fartOne: '{k} of {t} blamed the wrong person', fartNo: 'It was {n}. You blamed {m}.', fartNone: 'It was {n}. You blamed nobody.', fartYes: 'It was {n}. You knew.',
  stairs: 'Stairs', lift: 'Lift', stairsSub: 'Always works', liftSub: 'If {s} or fewer get in', liftSub1: 'Only if you go alone', room: 'Room for {s}', jamYou: 'Slow lift: a ride takes you up {k} only', watchLift: 'You already went up. Watch the others.', betQ: 'Will they fit?', betSub: 'You already went up. Just for fun.', betFit: 'Fits', betBeep: 'Beeps', betOn: "Locked in. Just for fun.", betYes: 'You called it', betNo: 'You guessed wrong', betVoid: 'Nobody got in. No score', betRow: '{k} in a row',
  teachQ: 'Stairs or lift?', teachUp: 'Up {k} floors', teachUp1: 'Up {k} floor', teachSt: 'Always', teachLf: 'Only if all fit', teachRisk: 'Too many squeeze in? Nobody goes up.', fit1: 'Fits 1', fullUp: 'Too full', 
  wentIn: 'In the lift', tookStairs: 'Took the stairs', nobody: 'Nobody', 
  caged: 'Friends can join on the website version',
  again: 'Play again', waitAgain: 'Waiting for {n} to start another game', theHost: 'the host', topFloor: 'Top floor', topBadge: 'Top', topSub: 'Only the roof is higher', tie: 'Tie. Lowest floor goes up', tieNone: 'Nobody ate. Lowest floor goes up', tieTeam: 'Tie. The lower team goes up',
  lost: 'Connection lost. Getting you back in', found: 'You are back', isBack: '{n} is back',
  goneT: 'Lost the room', gone: 'Could not get back in. Ask the host if the game is still open.', fullT: 'Room is full', full: 'All 8 places are taken. Ask for the next game.', startedT: 'Game in progress', started: 'They started without you. Stay here and you will join the next one.', fullStay: 'All 8 places are taken. Stay here in case somebody leaves.', closedT: 'Room closed', closed: 'The host closed the room.', oops: 'Something went wrong',
  boot: 'Loading', no3: 'No. {k}', of8: 'of 8', series: 'Neighbours', prev: 'Previous', next: 'Next',
  help1: 'Win a mini-game, go up 3 floors.', help2: 'Did not win? Stairs: up 1. Lift: up 3, but too many inside and nobody goes up.', help3: 'After {t} mini-games, race to the roof. Higher floor = head start.', gotIt: 'Got it',
};
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

// ---------- LETTERING ----------
// Our own chunky rounded typeface, drawn in code so every phone shows the same letters and nothing is downloaded.
// Each glyph is a skeleton of lines and arcs on a 0..1 grid; makeFont() inflates it to a real TrueType font in memory.
// 'M x y' move, 'L x y' line, 'E cx cy rx ry a0 a1' arc in degrees, 'D x y' dot. y goes up. Lowercase: 1 = x-height, 2 = top, -1 = tail.
const CAPS = {
  A: [700, 'M0 0L.42 1L.58 1L1 0M.17 .33L.83 .33'], B: [620, 'M0 0L0 1L.52 1E.52 .755 .4 .245 90 -90L0 .51M.52 .51E.56 .255 .44 .255 90 -90L0 0L0 1'],
  C: [640, 'E.54 .5 .54 .5 44 316'], D: [650, 'M0 0L0 1L.4 1E.4 .5 .6 .5 90 -90L0 0L0 1'], E: [540, 'M1 1L0 1L0 0L1 0M0 .5L.86 .5'], F: [530, 'M1 1L0 1L0 0M0 .47L.84 .47'],
  G: [690, 'E.52 .5 .52 .5 46 330M.6 .45L1 .45L1 .2'], H: [670, 'M0 0L0 1M1 0L1 1M0 .5L1 .5'], I: [0, 'M0 0L0 1'], J: [540, 'M1 1L1 .32E.5 .32 .5 .32 0 -165'],
  K: [650, 'M0 0L0 1M.95 1L.05 .42M.36 .6L1 0'], L: [520, 'M0 1L0 0L1 0'], M: [820, 'M0 0L.06 1L.5 .32L.94 1L1 0'], N: [690, 'M0 0L0 1L1 0L1 1'], O: [720, 'E.5 .5 .5 .5 0 360'],
  P: [610, 'M0 0L0 1L.52 1E.52 .69 .48 .31 90 -90L0 .38'], Q: [730, 'E.5 .5 .5 .5 0 360M.62 .26L1 -.04'], R: [640, 'M0 0L0 1L.52 1E.52 .7 .46 .3 90 -90L0 .4M.5 .4L1 0'],
  S: [600, 'E.5 .75 .48 .25 28 270E.5 .25 .5 .25 90 -152'], T: [600, 'M0 1L1 1M.5 1L.5 0'], U: [670, 'M0 1L0 .4E.5 .4 .5 .4 180 360L1 1'], V: [680, 'M0 1L.5 0L1 1'],
  W: [940, 'M0 1L.24 0L.5 .74L.76 0L1 1'], X: [650, 'M0 0L1 1M0 1L1 0'], Y: [650, 'M0 1L.5 .44L1 1M.5 .44L.5 0'], Z: [600, 'M0 1L1 1L0 0L1 0'],
  0: [650, 'E.5 .5 .5 .5 0 360'], 1: [400, 'M0 .74L.95 1L.95 0'], 2: [580, 'E.48 .7 .48 .3 162 -32L0 0L1 0'], 3: [590, 'E.46 .755 .46 .245 148 -90E.48 .255 .52 .255 90 -152'],
  4: [650, 'M.72 0L.72 1L0 .28L1 .28'], 5: [590, 'M.94 1L.16 1L.08 .52E.46 .32 .54 .32 128 -148'], 6: [610, 'E.5 .31 .5 .31 0 360M0 .31L.03 .48L.12 .66L.27 .82L.48 .94L.76 1'],
  7: [560, 'M0 1L1 1L.34 0'], 8: [620, 'E.5 .755 .43 .245 0 360E.5 .255 .5 .255 0 360'], 9: [610, 'E.5 .69 .5 .31 0 360M1 .69L.97 .52L.88 .34L.73 .18L.52 .06L.24 0'],
  '!': [-60, 'M0 1L0 .42D0 0'], '?': [540, 'E.46 .75 .46 .25 160 -62L.46 .4M.46 .5L.46 .36D.46 0'], '.': [-60, 'D0 0'], ',': [-60, 'D0 0M.0 0L-.1 -.16'], ':': [-60, 'D0 .08D0 .62'], ';': [-60, 'D0 .62M0 .08L-.1 -.1'],
  "'": [-10, 'M0 1L0 .82'], '"': [330, 'M0 1L0 .82M1 1L1 .82'], '-': [420, 'M0 .4L1 .4'], '+': [560, 'M0 .45L1 .45M.5 .15L.5 .75'], '/': [480, 'M0 -.05L1 1.05'], '(': [360, 'M1 1.08L.5 .9L.25 .7L.18 .5L.25 .3L.5 .1L1 -.08'], ')': [360, 'M0 1.08L.5 .9L.75 .7L.82 .5L.75 .3L.5 .1L0 -.08'],
  '%': [820, 'E.18 .78 .18 .22 0 360E.82 .22 .18 .22 0 360M.8 1L.2 0'], '&': [720, 'M1 0L.2 .72E.4 .8 .22 .2 200 -20L.12 .42E.4 .24 .4 .24 140 330L1 .46'], '#': [700, 'M.3 0L.4 1M.65 0L.75 1M.05 .68L1 .68M0 .3L.95 .3'], '=': [540, 'M0 .28L1 .28M0 .64L1 .64'],
  '*': [420, 'M.5 1L.5 .56M.08 .9L.92 .66M.92 .9L.08 .66'], '>': [500, 'M0 .8L1 .45L0 .1'], '<': [500, 'M1 .8L0 .45L1 .1'],
};
const SMALL = { // widths are tuned for the text weight
  a: [549, 'E.5 .5 .5 .5 0 360M1 1L1 0'], b: [549, 'E.5 .5 .5 .5 0 360M0 2L0 0'], c: [484, 'E.54 .5 .54 .5 46 314'], d: [549, 'E.5 .5 .5 .5 0 360M1 2L1 0'], e: [539, 'M.02 .5L1 .5E.5 .5 .5 .5 0 308'],
  f: [391, 'M1 1.96L.72 2L.5 1.86L.4 1.55L.4 0M0 1L.92 1'], g: [549, 'E.5 .5 .5 .5 0 360M1 1L1 -.4E.5 -.4 .5 .6 0 -145'], h: [530, 'M0 2L0 0M0 .5E.5 .5 .5 .5 180 0L1 0'], i: [0, 'M0 1L0 0D0 1.85'], j: [279, 'M.8 1L.8 -.4E.2 -.4 .6 .6 0 -110D.8 1.85'],
  k: [521, 'M0 2L0 0M.95 1L.05 .36M.4 .6L1 0'], l: [0, 'M0 2L0 0'], m: [800, 'M0 1L0 0M0 .52E.25 .52 .25 .48 180 0L.5 0M.5 .52E.75 .52 .25 .48 180 0L1 0'], n: [530, 'M0 1L0 0M0 .5E.5 .5 .5 .5 180 0L1 0'], o: [558, 'E.5 .5 .5 .5 0 360'],
  p: [549, 'E.5 .5 .5 .5 0 360M0 1L0 -1'], q: [549, 'E.5 .5 .5 .5 0 360M1 1L1 -1'], r: [381, 'M0 1L0 0M0 .4L.12 .72L.4 .93L1 1'], s: [474, 'E.5 .75 .47 .25 30 270E.5 .25 .5 .25 90 -150'], t: [400, 'M.36 1.62L.36 .34L.46 .1L.7 0L1 .02M0 1L.96 1'],
  u: [530, 'M0 1L0 .5E.5 .5 .5 .5 180 360M1 1L1 0'], v: [521, 'M0 1L.5 0L1 1'], w: [763, 'M0 1L.25 0L.5 .85L.75 0L1 1'], x: [521, 'M0 0L1 1M0 1L1 0'], y: [521, 'M0 1L.52 .02M1 1L.34 -.72L.02 -1'], z: [484, 'M0 1L1 1L0 0L1 0'],
};
const ALIAS = { '\u2019': "'", '\u2018': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2212': '-' };
function makeFont(family, sw, { caps = false, gap = 60, cap = 700, xh = 520, tail = 210 } = {}) {
  const K = 2, r = sw / 2, glyphs = [{ adv: 300, cs: [] }], map = {};
  const lerp = (a, b, t) => a + (b - a) * t;
  const yCap = (y) => lerp(r, cap - r, y);
  const yLow = (y) => (y > 1 ? lerp(xh - r, cap + 10 - r, y - 1) : y < 0 ? lerp(r, r - tail, -y) : lerp(r, xh - r, y));
  const area = (c) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const turn = (c, sign) => (area(c) * sign < 0 ? c.reverse() : c);
  const cap180 = (c, a) => Array.from({ length: 11 }, (_, i) => { const t = a + Math.PI * i / 10; return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]; });
  const pill = (p, q) => { const a = Math.atan2(q[1] - p[1], q[0] - p[0]); return turn([...cap180(q, a - Math.PI / 2), ...cap180(p, a + Math.PI / 2)], -1); };
  const dot = (p, k) => turn(Array.from({ length: 24 }, (_, i) => [p[0] + Math.cos(i * Math.PI / 12) * r * k, p[1] + Math.sin(i * Math.PI / 12) * r * k]), -1);
  function trace([w0, d], yOf) {
    const w = w0 <= 0 ? sw : Math.max(w0, sw * 2.05), sb = gap / 2, X = (x) => sb + r + x * (w0 <= 0 ? 300 : w - sw), at = (x, y) => [X(x), yOf(y)], cs = []; let cur = null;
    for (const m of d.matchAll(/([MLED])([^MLED]*)/g)) {
      const n = m[2].trim().split(/[\s]+/).map(Number);
      if (m[1] === 'M') cur = [n[0], n[1]];
      if (m[1] === 'L') { cs.push(pill(at(cur[0], cur[1]), at(n[0], n[1]))); cur = [n[0], n[1]]; }
      if (m[1] === 'D') cs.push(dot(at(n[0], n[1]), 1.12));
      if (m[1] === 'E') {
        const [cx, cy, rx, ry, a0, a1] = n, full = Math.abs(a1 - a0) >= 360, k = Math.ceil(Math.abs(a1 - a0) / 8), out = [], inn = [];
        const pt = (a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
        // offset in real units: find the ellipse radii after mapping
        const c = at(cx, cy), RX = X(cx + rx) - X(cx), RY = yOf(cy + ry) - yOf(cy);
        for (let i = 0; i <= (full ? k - 1 : k); i++) { const a = (a0 + (a1 - a0) * i / k) * Math.PI / 180, px = c[0] + RX * Math.cos(a), py = c[1] + RY * Math.sin(a); let nx = Math.cos(a) / RX, ny = Math.sin(a) / RY; const l = Math.hypot(nx, ny); nx /= l; ny /= l; out.push([px + nx * r, py + ny * r]); inn.push([px - nx * r, py - ny * r]); }
        if (full) { cs.push(turn(out, -1), turn(inn, 1)); } else {
          const p0 = [(out[0][0] + inn[0][0]) / 2, (out[0][1] + inn[0][1]) / 2], p1 = [(out[k][0] + inn[k][0]) / 2, (out[k][1] + inn[k][1]) / 2];
          cs.push(turn(out.concat(inn.slice().reverse()), -1), dot(p0, 1), dot(p1, 1));
        }
        const e = pt(a1 * Math.PI / 180); if (cur && !full) { const b = pt(a0 * Math.PI / 180); if (Math.hypot(b[0] - cur[0], b[1] - cur[1]) > .02) cs.push(pill(at(cur[0], cur[1]), at(b[0], b[1]))); } cur = e;
      }
    }
    let hi = 0; cs.forEach((c) => c.forEach((p) => { hi = Math.max(hi, p[0]); }));
    return { adv: Math.round((w0 <= 0 ? sw + gap : w + gap)), cs, hi };
  }
  const put = (ch, g) => { map[ch.codePointAt(0)] = glyphs.length; glyphs.push(g); };
  put(' ', { adv: caps ? 260 : 250, cs: [] }); map[160] = 1;
  for (const c of Object.keys(CAPS)) put(c, trace(CAPS[c], yCap));
  for (const c of Object.keys(SMALL)) { if (caps) map[c.charCodeAt(0)] = map[c.toUpperCase().charCodeAt(0)]; else put(c, trace(SMALL[c], yLow)); }
  for (const a of Object.keys(ALIAS)) map[a.charCodeAt(0)] = map[ALIAS[a].charCodeAt(0)];
  put('\u2026', { adv: sw * 3 + 160, cs: [0, 1, 2].map((i) => dot([gap / 2 + r + i * (sw + 40), r], 1.1)) });
  put('\u00d7', trace([460, 'M0 .16L1 .74M0 .74L1 .16'], yCap));

  // ---- write the TrueType tables ----
  const buf = () => { const a = []; return { a, u8: (v) => a.push(v & 255), u16(v) { a.push((v >> 8) & 255, v & 255); }, u32(v) { a.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); }, tag(s) { for (const c of s) a.push(c.charCodeAt(0)); } }; };
  const glyf = buf(), loca = buf(), hmtx = buf(); let maxP = 0, maxC = 0, advMax = 0; const box = [1e4, 1e4, -1e4, -1e4];
  for (const g of glyphs) {
    loca.u32(glyf.a.length); const cs = g.cs.map((c) => { const o = []; c.forEach((p) => { const q = [Math.round(p[0] * K), Math.round(p[1] * K)], l = o[o.length - 1]; if (!l || l[0] !== q[0] || l[1] !== q[1]) o.push(q); }); return o; }); const pts = [].concat(...cs), adv = Math.round(g.adv * K);
    let x0 = 0; if (pts.length) {
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; x0 = b[0];
      box[0] = Math.min(box[0], b[0]); box[1] = Math.min(box[1], b[1]); box[2] = Math.max(box[2], b[2]); box[3] = Math.max(box[3], b[3]);
      glyf.u16(cs.length); b.forEach((v) => glyf.u16(v)); let e = -1; cs.forEach((c) => { e += c.length; glyf.u16(e); }); glyf.u16(0);
      pts.forEach((p, i) => glyf.u8(i ? 1 : 0x41)); let l = 0; pts.forEach((p) => { glyf.u16(p[0] - l); l = p[0]; }); l = 0; pts.forEach((p) => { glyf.u16(p[1] - l); l = p[1]; });
      while (glyf.a.length % 4) glyf.u8(0); maxP = Math.max(maxP, pts.length); maxC = Math.max(maxC, cs.length);
    }
    hmtx.u16(adv); hmtx.u16(x0); advMax = Math.max(advMax, adv);
  }
  loca.u32(glyf.a.length);
  const N = glyphs.length, U = 1000 * K, asc = 950 * K, desc = -250 * K;
  const cmap = buf(), codes = Object.keys(map).map(Number).sort((a, b) => a - b), sc = codes.length + 1, p2 = 2 ** Math.floor(Math.log2(sc));
  cmap.u16(0); cmap.u16(1); cmap.u16(3); cmap.u16(1); cmap.u32(12); cmap.u16(4); cmap.u16(16 + sc * 8); cmap.u16(0); cmap.u16(sc * 2); cmap.u16(p2 * 2); cmap.u16(Math.log2(p2)); cmap.u16((sc - p2) * 2);
  codes.forEach((c) => cmap.u16(c)); cmap.u16(0xffff); cmap.u16(0); codes.forEach((c) => cmap.u16(c)); cmap.u16(0xffff); codes.forEach((c) => cmap.u16(map[c] - c)); cmap.u16(1); for (let i = 0; i < sc; i++) cmap.u16(0);
  const head = buf(); head.u32(0x10000); head.u32(0x10000); head.u32(0); head.u32(0x5F0F3CF5); head.u16(3); head.u16(U); for (let i = 0; i < 4; i++) head.u32(0); box.forEach((v) => head.u16(v)); head.u16(0); head.u16(8); head.u16(2); head.u16(1); head.u16(0);
  const hhea = buf(); hhea.u32(0x10000); hhea.u16(asc); hhea.u16(desc); hhea.u16(0); hhea.u16(advMax); hhea.u16(0); hhea.u16(0); hhea.u16(box[2]); hhea.u16(1); for (let i = 0; i < 7; i++) hhea.u16(0); hhea.u16(N);
  const maxp = buf(); maxp.u32(0x10000); [N, maxP, maxC, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0].forEach((v) => maxp.u16(v));
  const os2 = buf(); [4, 600, 700, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 100, 300, 0].forEach((v) => os2.u16(v)); for (let i = 0; i < 10; i++) os2.u8(0); [1, 0, 0, 0].forEach((v) => os2.u32(v)); os2.tag('HTL '); [0x40, codes[0], codes[codes.length - 1], asc, desc, 0, asc, -desc].forEach((v) => os2.u16(v)); os2.u32(1); os2.u32(0); [xh * K, cap * K, 0, 32, 0].forEach((v) => os2.u16(v));
  const name = buf(), recs = [[1, family], [2, 'Regular'], [3, family + ' 1'], [4, family], [5, 'Version 1.0'], [6, family.replace(/\s/g, '')]]; name.u16(0); name.u16(recs.length); name.u16(6 + recs.length * 12); let off = 0; recs.forEach(([id, s]) => { [3, 1, 0x409, id, s.length * 2, off].forEach((v) => name.u16(v)); off += s.length * 2; }); recs.forEach(([, s]) => { for (const c of s) name.u16(c.charCodeAt(0)); });
  const post = buf(); post.u32(0x30000); post.u32(0); post.u16(-150); post.u16(100); for (let i = 0; i < 5; i++) post.u32(0);
  const T = { 'OS/2': os2, cmap, glyf, head, hhea, hmtx, loca, maxp, name, post }, tags = Object.keys(T).sort((a, b) => (a < b ? -1 : 1)), out = buf(), n = tags.length;
  const sum = (a) => { let s = 0; for (let i = 0; i < a.length; i += 4) s = (s + (((a[i] || 0) << 24) | ((a[i + 1] || 0) << 16) | ((a[i + 2] || 0) << 8) | (a[i + 3] || 0))) >>> 0; return s; };
  out.u32(0x10000); out.u16(n); out.u16(128); out.u16(3); out.u16(n * 16 - 128); let o = 12 + n * 16, headAt = 0;
  tags.forEach((t) => { const a = T[t].a; out.tag(t); out.u32(sum(a)); out.u32(o); out.u32(a.length); if (t === 'head') headAt = o; o += (a.length + 3) & ~3; });
  tags.forEach((t) => { const a = T[t].a; for (let i = 0; i < a.length; i++) out.a.push(a[i]); while (out.a.length % 4) out.a.push(0); });
  const adj = (0xB1B0AFBA - sum(out.a)) >>> 0; [24, 16, 8, 0].forEach((s, i) => { out.a[headAt + 8 + i] = (adj >>> s) & 255; });
  return new Uint8Array(out.a);
}

// ---------- ICONS AND ART: all inline SVG ----------
const INK = '#1a0d38';
const svg = (w, h, body, cls = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${body}</svg>`;
const IC = { // 24 x 24, one colour, chunky
  up: '<path d="M12 3.5 20.5 13H15.5V20.5H8.5V13H3.5Z"/>', play: '<path d="M7 4.5 19.5 12 7 19.5Z"/>', tick: '<path class="ln" d="M5 12.8 10 17.6 19.4 6.8"/>',
  door: '<path class="ln" d="M13.5 4H6V20H13.5M10.5 12H20M16.4 8.2 20.2 12 16.4 15.8"/>', back: '<path class="ln" d="M14.8 5 7.8 12 14.8 19"/>', on: '<path d="M4 9.5H7.5L12.5 5V19L7.5 14.5H4Z"/><path class="ln thin" d="M16 9C17.4 10.7 17.4 13.3 16 15M18.8 6.6C21.6 9.8 21.6 14.2 18.8 17.4"/>',
  off: '<path d="M4 9.5H7.5L12.5 5V19L7.5 14.5H4Z"/><path class="ln thin" d="M16.4 9.6 21 14.4M21 9.6 16.4 14.4"/>', help: '<path class="ln" d="M8 8.6C8.2 3.6 16.4 3.8 16 8.8 15.8 11.4 12.2 11.4 12.1 14.4"/><circle cx="12.1" cy="19.3" r="1.2"/>', pen: '<path d="M4.5 19.5 5.6 14.8 15.4 5 19 8.6 9.2 18.4Z"/>',
  share: '<path class="ln thin" d="M12 14.5V4.2M7.6 8.2 12 3.8 16.4 8.2M6.6 11.6H4.6V20.2H19.4V11.6H17.4"/>', del: '<path d="M8.5 5H20.5V19H8.5L2.8 12Z"/><path class="cut" d="M11.8 9.4 17 14.6M17 9.4 11.8 14.6"/>', bot: '<path d="M4.5 9.5H19.5V19H4.5Z"/><path class="ln thin" d="M12 9V5"/><circle cx="12" cy="4.2" r="1.3"/><path class="cut" d="M9 13.2V14.6M15 13.2V14.6"/>',
  crown: '<path d="M3.5 18.5 3 7.5 8.3 11.6 12 4.8 15.7 11.6 21 7.5 20.5 18.5Z"/>', wifi: '<path class="ln" d="M3.6 10C8.4 5.4 15.6 5.4 20.4 10M7.2 14.2C10 11.6 14 11.6 16.8 14.2"/><circle cx="12" cy="18.4" r="1.6"/>',
  star: '<path d="M12 3 14.7 8.9 21 9.6 16.3 13.9 17.6 20.2 12 17 6.4 20.2 7.7 13.9 3 9.6 9.3 8.9Z"/>', lantern: '<path d="M12 5.5C18.8 5.5 18.8 16.5 12 16.5 5.2 16.5 5.2 5.5 12 5.5Z"/><path class="ln thin" d="M12 5V2.8M9.4 4.8H14.6M9.4 17.2H14.6M12 17.5V21.4"/>', tree: '<path d="M12 2.6 17 9H15L19 14.4H16.6L20.4 19H3.6L7.4 14.4H5L9 9H7Z"/><path class="ln thin" d="M12 19V21.6"/>',
  finger: '<path d="M8.6 21C6 18.6 4 15.8 3.2 13.8 2.6 12 4.6 11 5.8 12.4L8 14.8V5.2C8 2.6 11.6 2.6 11.6 5.2V10.6C12.2 9.4 14.8 9.8 14.8 11.4 15.6 10.4 18 11 17.8 12.6 19 12 20.8 12.8 20.6 14.4L20 18.4C19.8 19.6 19.4 20.4 18.8 21Z"/>', flag: '<path class="ln thin" d="M6 3.5V21"/><path d="M6.5 4C11 1.8 14 6.4 19.5 4V13C14 15.4 11 10.8 6.5 13Z"/>', group: '<circle cx="8" cy="8.4" r="3.6"/><circle cx="16.4" cy="8.4" r="3.6"/><path d="M1.8 19.6C2 13 13.8 13 14 19.6Z"/><path d="M15.6 19.6C15.6 17 14.8 15.4 13.6 14.4 17.4 12.8 22 14.6 22.2 19.6Z"/>',
};
const ic = (n, c = '') => svg(24, 24, IC[n] || '', 'ic ' + c);
const pen = (w = 6) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const HAND = (cls, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="${cls}"><path d="M19 60C8 50 1 38-1 31-3 23 6 19 11 25L18 33V7C18-3 32-3 32 7V26C35 21 45 23 45 29 49 25 58 28 57 34 62 32 69 35 68 42L65 58C64 64 62 68 59 72L56 86H22Z" fill="#fff" ${pen()}/><path d="M20 78H58L57 96H21Z" fill="#ff6b57" ${pen()}/></g></g>`;

// One looping picture per game: what the thing does and what your finger does. 220 x 150.
const PICT = {
  chope: `<g ${pen()}><ellipse cx="50" cy="66" rx="36" ry="17" fill="#ff9a6b"/><ellipse cx="170" cy="66" rx="36" ry="17" fill="#ff9a6b"/><ellipse class="a-free" cx="110" cy="100" rx="44" ry="21" fill="#38d6a8"/></g><g class="a-diner"><circle cx="50" cy="40" r="15" fill="#ffd9b0" ${pen()}/></g><circle cx="170" cy="40" r="15" fill="#ffd9b0" ${pen()}/><g class="a-go"><circle cx="110" cy="66" r="17" fill="#ffd9b0" ${pen()}/></g><g class="a-slam"><path d="M88 84H132V104H88Z" fill="#fff" ${pen()}/><path d="M100 84C102 72 116 72 120 84Z" fill="#8fe0ff" ${pen()}/></g>${HAND('a-tap', 122, 92, .62)}`,
  chapteh: `<ellipse cx="96" cy="112" rx="42" ry="17" fill="none" stroke="#ffb52e" stroke-width="9"/><g class="a-fall"><path d="M96 60 82 22M96 60 96 16M96 60 110 22" stroke="#38d6a8" stroke-width="13" stroke-linecap="round"/><path d="M96 60 82 22M96 60 110 22" stroke="#ff6b57" stroke-width="7" stroke-linecap="round"/><circle cx="96" cy="66" r="14" fill="#ffb52e" ${pen()}/></g>${HAND('a-tap2', 130, 62, .8)}`,
  eraser: `<path d="M18 128 46 30H174L202 128Z" fill="#c98a4f" ${pen()}/><path d="M110 40 115 51 127 52 118 60 121 72 110 66 99 72 102 60 93 52 105 51Z" fill="#ffd23f" ${pen(5)}/><g class="a-flick"><rect x="90" y="88" width="40" height="24" rx="6" fill="#fff" ${pen()}/><rect x="110" y="88" width="20" height="24" rx="4" fill="#5cc8ff" ${pen()}/></g>${HAND('a-pull', 104, 96, .6)}`,
  teh: `<path class="a-stream" d="M110 10C116 46 104 70 110 100" stroke="#e39a5b" stroke-width="15" stroke-linecap="round" fill="none"/><g class="a-cup"><path d="M84 88H136L130 138H90Z" fill="#fff4dc" ${pen()}/><path d="M86 100H134L132 116H88Z" fill="#c77a3e"/></g>${HAND('a-cup', 122, 100, .6)}`,
  yusheng: `<g class="a-shake"><rect x="78" y="22" width="64" height="106" rx="14" fill="#2a1a5e" ${pen()}/><rect x="88" y="36" width="44" height="72" rx="5" fill="#ffb52e"/><circle cx="110" cy="118" r="5" fill="#fff"/><path d="M96 84 110 52 124 84Z" fill="#fff"/></g><g class="a-lines" stroke="#ff6b57" stroke-width="9" stroke-linecap="round" fill="none"><path d="M56 46C48 62 48 88 56 104M36 56C30 68 30 82 36 94M164 46C172 62 172 88 164 104M184 56C190 68 190 82 184 94"/></g>`,
  paiseh: `<ellipse cx="110" cy="112" rx="78" ry="24" fill="#fff" ${pen()}/><ellipse cx="110" cy="108" rx="52" ry="13" fill="#d9ecff"/><path class="a-puff" d="M78 104C78 78 142 78 142 104 126 114 94 114 78 104Z" fill="#ffc45a" ${pen()}/>${HAND('a-grab', 14, 26, .7)}<g transform="translate(220 0) scale(-1 1)">${HAND('a-shy', 14, 26, .7)}</g>`,
  cracker: `<g ${pen()}><g><rect x="18" y="46" width="52" height="66" rx="8" fill="#ff5a4d"/><circle cx="44" cy="76" r="11" fill="#ffd23f"/></g><g class="a-mid"><rect x="84" y="46" width="52" height="66" rx="8" fill="#ff5a4d"/><circle cx="110" cy="76" r="11" fill="#ffd23f"/></g><g><rect x="150" y="46" width="52" height="66" rx="8" fill="#ff5a4d"/><circle cx="176" cy="76" r="11" fill="#ffd23f"/></g></g><g class="a-fuse"><path d="M176 40C176 28 190 30 190 16" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M190 2 194 11 203 12 196 18 198 27 190 22 182 27 184 18 177 12 186 11Z" fill="#ffd23f" ${pen(4)}/></g>${HAND('a-tap', 112, 78, .66)}`,
  mrt: `<rect x="26" y="6" width="168" height="124" rx="16" fill="#cfc8ec" ${pen()}/><path d="M26 104H194" stroke="#38d6a8" stroke-width="12"/><rect x="62" y="22" width="96" height="108" fill="#ffe9a8" ${pen()}/><g ${pen(5)}><circle cx="86" cy="52" r="15" fill="#c77dff"/><circle cx="134" cy="52" r="15" fill="#ff9f7a"/><circle cx="110" cy="66" r="16" fill="#5cc8ff"/></g><g class="a-push"><path d="M84 146C82 104 138 104 136 146Z" fill="#ffd23f" ${pen()}/><circle cx="110" cy="96" r="18" fill="#ffd23f" ${pen()}/></g><g class="a-dl"><rect x="58" y="22" width="17" height="108" fill="#9d93c9" ${pen(5)}/></g><g class="a-dr"><rect x="145" y="22" width="17" height="108" fill="#9d93c9" ${pen(5)}/></g>${HAND('a-fast', 142, 84, .62)}`,
  seat: `<path d="M10 122H210" ${pen(26)}/><path d="M10 122H210" stroke="#38d6a8" stroke-width="15" stroke-linecap="round"/><g class="a-bumpl"><path d="M42 112C38 66 106 66 102 112Z" fill="#ffd23f" ${pen()}/><circle cx="72" cy="52" r="18" fill="#ffd23f" ${pen()}/></g><g class="a-bumpr"><path d="M118 112C114 66 182 66 178 112Z" fill="#5cc8ff" ${pen()}/><circle cx="148" cy="52" r="18" fill="#5cc8ff" ${pen()}/></g><path class="a-pow" d="M110 46 116 62 133 60 121 73 131 87 114 83 107 98 102 82 86 84 97 72 87 59 103 62Z" fill="#fff" ${pen(5)}/>${HAND('a-holdy', 22, 84, .6)}`,
  fart: `<rect x="22" y="4" width="176" height="146" rx="12" fill="#8f86b8" ${pen()}/><rect x="36" y="18" width="148" height="132" fill="#fff1c9" ${pen(5)}/><g ${pen(5)}><path d="M44 150C42 108 88 108 86 150Z" fill="#c77dff"/><circle cx="65" cy="94" r="18" fill="#ffd9b0"/><path d="M134 150C132 108 178 108 176 150Z" fill="#5cc8ff"/><circle cx="155" cy="94" r="18" fill="#e8b387"/></g><g class="a-shifty"><path d="M86 150C84 100 136 100 134 150Z" fill="#ffd23f" ${pen(5)}/><circle cx="110" cy="84" r="21" fill="#ffd9b0" ${pen(5)}/><circle cx="103" cy="82" r="3.4" fill="${INK}"/><circle cx="119" cy="82" r="3.4" fill="${INK}"/><path d="M104 95Q110 91 116 95" fill="none" ${pen(3.5)}/></g><path d="M58 92 72 98M72 90 58 99M148 92 162 98M162 90 148 99" ${pen(3.6)}/><g class="a-pong"><path d="M136 140C120 140 118 124 131 121 128 108 146 102 152 112 164 104 178 114 171 125 184 130 178 144 166 142 158 150 144 149 136 140Z" fill="#8fdc4b" ${pen(5)}/><path d="M146 124C152 118 160 128 166 122" fill="none" ${pen(3.5)}/></g>`,
  dash: `<path d="M20 140V116H60V92H100V68H140V44H180V20H206V140Z" fill="#b9a5ff" ${pen()}/><g class="a-hop"><circle cx="40" cy="98" r="15" fill="#ffd23f" ${pen()}/></g><g class="a-l"><circle cx="54" cy="36" r="19" fill="#38d6a8" ${pen()}/><path d="M61 26 47 36 61 46" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g><g class="a-r"><circle cx="104" cy="36" r="19" fill="#5cc8ff" ${pen()}/><path d="M97 26 111 36 97 46" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`,
};
// One bold sign per mini-game: the slot machine, the opening and the chips use these. 100 x 100, on the game's own colour.
const HUE = { chope: '#ff6b57', chapteh: '#2fcf9f', eraser: '#4db8ff', mrt: '#8f6bff', teh: '#ffa928', seat: '#ff7ab8', yusheng: '#ff5d8f', paiseh: '#a06bff', cracker: '#ff4a3d', fart: '#7ccf3a', dash: '#ff8a2e' };
const EM = {
  chope: `<ellipse cx="50" cy="74" rx="42" ry="17" fill="#fff3dc" ${pen(5)}/><path d="M36 40C36 14 66 14 64 40Z" fill="#fff" ${pen(5)}/><rect x="20" y="38" width="60" height="36" rx="7" fill="#fff" ${pen(5)}/><path d="M22 50H78V62H22Z" fill="#5cc8ff"/>`,
  chapteh: `<g stroke-linecap="round" fill="none"><path d="M50 66 26 16M50 66 50 10M50 66 74 16" ${pen(24)}/><path d="M50 66 26 16M50 66 74 16" stroke="#ffd23f" stroke-width="13"/><path d="M50 66V10" stroke="#ff6b57" stroke-width="13"/></g><ellipse cx="50" cy="72" rx="20" ry="10" fill="#fff" ${pen(5)}/><ellipse cx="50" cy="83" rx="25" ry="11" fill="#ff6b57" ${pen(5)}/>`,
  eraser: `<g transform="rotate(-20 46 62)"><rect x="8" y="44" width="70" height="40" rx="10" fill="#fff" ${pen(5)}/><path d="M44 44H68Q78 44 78 54V74Q78 84 68 84H44Z" fill="#ff6b57" ${pen(5)}/></g><path d="M74 6 79 19 93 20 82 29 86 43 74 35 62 43 66 29 55 20 69 19Z" fill="#ffe14d" ${pen(5)}/>`,
  mrt: `<path d="M34 80 22 95M66 80 78 95" ${pen(8)}/><rect x="16" y="8" width="68" height="76" rx="18" fill="#fff" ${pen(5)}/><path d="M26 20H74V46H26Z" fill="#2b1a66"/><path d="M50 20V46" stroke="#fff" stroke-width="5"/><path d="M18 56H82" stroke="#38d6a8" stroke-width="11"/><circle cx="32" cy="71" r="6" fill="#ffd23f" ${pen(3)}/><circle cx="68" cy="71" r="6" fill="#ffd23f" ${pen(3)}/>`,
  teh: `<path d="M50-8C58 14 44 26 50 48" ${pen(24)} fill="none"/><path d="M50-8C58 14 44 26 50 48" stroke="#b5642a" stroke-width="14" fill="none"/><path d="M74 54C94 50 94 78 72 78" fill="none" ${pen(17)}/><path d="M74 54C94 50 94 78 72 78" fill="none" stroke="#fff" stroke-width="7"/><path d="M18 42H78L70 92H26Z" fill="#fff" ${pen(5)}/><path d="M22 52H74L71 70H25Z" fill="#c77a3e"/>`,
  seat: `<path d="M4 88H96" ${pen(18)}/><path d="M4 88H96" stroke="#38d6a8" stroke-width="9" stroke-linecap="round"/><path d="M4 82C0 44 50 44 46 82Z" fill="#ffd23f" ${pen(5)}/><circle cx="25" cy="34" r="15" fill="#ffd23f" ${pen(5)}/><path d="M54 82C50 44 100 44 96 82Z" fill="#5cc8ff" ${pen(5)}/><circle cx="75" cy="34" r="15" fill="#5cc8ff" ${pen(5)}/><path d="M50 40 54 52 66 50 57 60 63 71 51 67 45 78 42 66 30 67 39 58 32 49 44 52Z" fill="#fff" ${pen(4)}/>`,
  yusheng: `<path d="M20 60C14 34 34 40 30 18M40 58C34 36 52 34 46 10M60 58C56 38 72 36 66 14M80 60C76 44 90 38 82 22" fill="none" ${pen(17)}/><path d="M20 60C14 34 34 40 30 18" fill="none" stroke="#38d6a8" stroke-width="9"/><path d="M40 58C34 36 52 34 46 10" fill="none" stroke="#fff" stroke-width="9"/><path d="M60 58C56 38 72 36 66 14" fill="none" stroke="#ffb52e" stroke-width="9"/><path d="M80 60C76 44 90 38 82 22" fill="none" stroke="#5cc8ff" stroke-width="9"/><path d="M4 60H96C92 98 8 98 4 60Z" fill="#fff" ${pen(5)}/><path d="M10 70H90" stroke="#ff6b57" stroke-width="6"/>`,
  snow: `<path d="M20 78H80L88 96H12Z" fill="#c98a4f" ${pen(5)}/><circle cx="50" cy="46" r="38" fill="#bfeaff" ${pen(5)}/><path d="M16 60C30 50 70 50 84 60 74 82 26 82 16 60Z" fill="#fff"/><path d="M50 16 66 40H58L70 58H30L42 40H34Z" fill="#1fae82" ${pen(4)}/><g fill="#fff"><circle cx="28" cy="34" r="4"/><circle cx="72" cy="30" r="4"/><circle cx="76" cy="48" r="4"/><circle cx="24" cy="50" r="4"/></g>`,
  paiseh: `<ellipse cx="50" cy="78" rx="44" ry="15" fill="#fff" ${pen(5)}/><path d="M12 72C12 22 88 22 88 72 72 86 28 86 12 72Z" fill="#ffc45a" ${pen(5)}/><path d="M24 74C24 62 32 64 34 76M40 80C40 66 50 66 50 80M56 80C58 66 66 66 66 78" fill="none" stroke="#c4651a" stroke-width="5" stroke-linecap="round"/><path d="M36 14C32 20 40 24 36 30M52 10C48 16 56 20 52 26M68 14C64 20 72 24 68 30" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  cracker: `<path d="M50 34C50 20 66 26 68 14" fill="none" ${pen(6)}/><rect x="30" y="34" width="40" height="60" rx="11" fill="#ffd23f" ${pen(5)}/><path d="M32 48H68M32 80H68" stroke="#ff4a3d" stroke-width="8"/><path d="M70-6 75 7 89 8 78 17 82 31 70 23 58 31 62 17 51 8 65 7Z" fill="#fff" ${pen(4)}/>`,
  fart: `<path d="M30 92C8 92 4 66 24 60 16 38 42 24 54 38 70 22 96 36 88 58 104 68 94 92 74 90 62 98 42 98 30 92Z" fill="#c9f27a" ${pen(5)}/><circle cx="42" cy="60" r="5.5" fill="${INK}"/><circle cx="66" cy="60" r="5.5" fill="${INK}"/><path d="M33 48 47 52M75 48 61 52" ${pen(4.5)}/><path d="M42 78Q54 70 66 78" fill="none" ${pen(5)}/><path d="M28 18C22 10 36 8 30-2M54 16C48 8 62 6 56-4M80 18C74 10 88 8 82-2" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  dash: `<path d="M4 94V74H26V54H48V34H70V14H96V94Z" fill="#fff" ${pen(5)}/><path d="M16 50 46 16M46 16 24 18M46 16 44 38" fill="none" ${pen(16)}/><path d="M16 50 46 16M46 16 24 18M46 16 44 38" fill="none" stroke="#ffe14d" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
};
const emblem = (type, edition) => svg(100, 100, EM[type === 'yusheng' && edition === 'xmas' ? 'snow' : type] || EM.chope, 'em');
// Lift B, drawn: the big one stands in until the 3D one answers, the small one sits next to its words.
const LIFTB = svg(200, 236, `<rect x="6" y="6" width="188" height="236" rx="20" fill="#8f86b8" ${pen(9)}/><path d="M18 90H182" stroke="#6a35e0" stroke-width="5"/><rect x="24" y="19" width="152" height="60" rx="16" fill="#2a0f12" ${pen(7)}/><g class="lb-eyes"><rect x="54" y="32" width="28" height="36" rx="9" fill="#ffb52e"/><rect x="118" y="32" width="28" height="36" rx="9" fill="#ffb52e"/><path class="lb-lid" d="M48 26H90V49L48 45ZM152 26H110V49L152 45Z" fill="#2a0f12"/></g><rect x="28" y="96" width="144" height="146" fill="#5a1526" ${pen(7)}/><path d="M52 242C52 196 148 196 148 242Z" fill="#ff6b57"/><g class="lb-l"><rect x="28" y="96" width="72" height="146" fill="#dcd7f2" ${pen(7)}/><path d="M31 160H97" stroke="#38d6a8" stroke-width="13"/><path d="M31 176H97" stroke="#ffb52e" stroke-width="10"/></g><g class="lb-r"><rect x="100" y="96" width="72" height="146" fill="#dcd7f2" ${pen(7)}/><path d="M103 160H169" stroke="#38d6a8" stroke-width="13"/><path d="M103 176H169" stroke="#ffb52e" stroke-width="10"/></g>`, 'lb');
const FLAG = svg(60, 60, `<path d="M16 58V6" ${pen(12)}/><path d="M16 58V6" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M18 8C30 1 40 14 56 6V32C40 40 30 27 18 34Z" fill="#ffd23f" ${pen(5)}/><path d="M37 12 46 21H41V28H33V21H28Z" fill="#6a35e0"/>`, 'flagsvg');
const STAIRS_ART = svg(120, 96, `<path d="M8 90V72H34V54H60V36H86V18H112V90Z" fill="#fff" ${pen(7)}/><path d="M34 72V90M60 54V90M86 36V90" stroke="#bff3e2" stroke-width="6" stroke-linecap="round"/><path class="a-climb" d="M14 40 36 14M36 14 20 16M36 14 38 30" fill="none" ${pen(15)}/><path class="a-climb" d="M14 40 36 14M36 14 20 16M36 14 38 30" fill="none" stroke="#ffd23f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`, 'art');
const LIFT_ART = svg(120, 96, `<rect x="16" y="6" width="88" height="86" rx="8" fill="#8f86b8" ${pen(7)}/><rect x="27" y="17" width="66" height="75" fill="#ffe9a8"/><path d="M60 30 80 54H68V78H52V54H40Z" fill="#ff6b57" ${pen(5)}/><g class="a-dl"><rect x="24" y="17" width="22" height="75" fill="#d8d4ee" ${pen(5)}/></g><g class="a-dr"><rect x="74" y="17" width="22" height="75" fill="#d8d4ee" ${pen(5)}/></g>`, 'art');
// The one lesson about stairs and lift, 160 x 190 each: the people in it are HTML heads moved by CSS, on the same 3.6 s loop.
const DEMO = {
  stairs: svg(160, 190, `<path d="M4 188V150H44V118H84V86H124V54H156V188Z" fill="#fff" ${pen(6)}/><path d="M8 162H44M48 130H84M88 98H124" stroke="#bff3e2" stroke-width="7"/><path d="M100 40H156" ${pen(6)}/><path d="M124 40V12M124 14H150V32H124" fill="#ffe14d" ${pen(5)}/><path d="M137 18V28" ${pen(4)}/>`),
  lift: svg(160, 190, `<rect x="46" y="4" width="104" height="184" rx="8" fill="#6a4fc0" ${pen(6)}/><path d="M98 34V188" stroke="#4a3578" stroke-width="5"/><rect x="58" y="10" width="80" height="26" rx="7" fill="#2a0f12" ${pen(4)}/><text class="fits9" x="98" y="29" text-anchor="middle" font-size="17" fill="#ffc23c">${TXT.fit1}</text><g class="cab9"><rect x="58" y="104" width="80" height="80" rx="6" fill="#ffe9a8" ${pen(6)}/><path d="M66 176H130" stroke="#ffb52e" stroke-width="7"/><path d="M98 104V44" ${pen(5)}/></g><path d="M0 188H46" ${pen(7)}/>`),
};
const ZAP = Array.from({ length: 9 }, (_, i) => `<i class="zb" style="--i:${i};--q:${(i - 4) * 27}deg"><u>${i + 2}</u></i>`).join(''); // every lift button lights up around somebody's head (phones without 3D)
const HELP_ART = [
  svg(150, 120, `<rect x="42" y="8" width="66" height="112" fill="#fff1dc" ${pen()}/><path d="M42 34H108M42 62H108M42 90H108" ${pen(5)}/><g fill="#ffcf87"><rect x="52" y="16" width="14" height="11"/><rect x="84" y="16" width="14" height="11"/><rect x="52" y="44" width="14" height="11"/><rect x="84" y="72" width="14" height="11"/></g><rect x="42" y="98" width="66" height="22" fill="#ff6b57" ${pen(5)}/><g class="a-rise"><circle cx="75" cy="50" r="15" fill="#ffd23f" ${pen()}/><path d="M66 32 68 40 75 30 82 40 84 32 84 42H66Z" fill="#ffb52e" ${pen(4)}/></g><path d="M126 86V36M126 36 114 50M126 36 138 50" fill="none" stroke="#38d6a8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`),
  svg(150, 120, `<path d="M4 114V98H20V82H36V66H52V114Z" fill="#38d6a8" ${pen()}/><circle cx="14" cy="82" r="11" fill="#5cc8ff" ${pen(5)}/><rect x="66" y="14" width="78" height="100" rx="6" fill="#8f86b8" ${pen()}/><rect x="77" y="26" width="56" height="88" fill="#ffe9a8"/><g ${pen(5)}><circle cx="90" cy="92" r="14" fill="#ff6b57"/><circle cx="118" cy="92" r="14" fill="#ffd23f"/><circle cx="104" cy="68" r="14" fill="#c77dff"/></g><g fill="${INK}"><circle cx="86" cy="90" r="2.6"/><circle cx="94" cy="90" r="2.6"/><circle cx="114" cy="90" r="2.6"/><circle cx="122" cy="90" r="2.6"/><circle cx="100" cy="66" r="2.6"/><circle cx="108" cy="66" r="2.6"/></g><g class="a-dl"><rect x="74" y="26" width="13" height="88" fill="#d8d4ee" ${pen(5)}/></g><g class="a-dr"><rect x="122" y="26" width="13" height="88" fill="#d8d4ee" ${pen(5)}/></g>`),
  svg(150, 120, `<path d="M4 116V96H34V76H64V56H94V38H146V116Z" fill="#b9a5ff" ${pen()}/><path d="M122 38V6" ${pen()}/><path d="M122 8C130 2 136 12 146 7V24C136 29 130 19 122 25Z" fill="#ff6b57" ${pen(5)}/><g class="a-hop"><circle cx="78" cy="40" r="14" fill="#ffd23f" ${pen()}/></g><circle cx="20" cy="80" r="12" fill="#5cc8ff" ${pen(5)}/><path d="M52 34H34M56 22H44" stroke="#ff6b57" stroke-width="7" stroke-linecap="round"/>`),
];

// The eight neighbours, drawn flat: used until all the 3D head shots are ready, and for good on phones without WebGL.
// Each one is a bust on 100 x 100: shoulders, face, then the one or two things you know them by.
const HS = pen(4.5), ALT = (id) => (CHARS[id] ? id : CHAR_IDS[0]);
const SHO = (fill, extra = '') => `<path d="M2 106C4 82 24 77 50 77S96 82 98 106Z" fill="${fill}" ${HS}/>${extra}`;
const FACE = (skin, ears = 1) => `${ears ? `<circle cx="20" cy="54" r="7.5" fill="${skin}" ${HS}/><circle cx="80" cy="54" r="7.5" fill="${skin}" ${HS}/>` : ''}<path d="M50 20C72 20 79 34 79 52 79 73 66 86 50 86 34 86 21 73 21 52 21 34 28 20 50 20Z" fill="${skin}" ${HS}/>`;
const EYES = (y = 54, x = 12.5) => [50 - x, 50 + x].map((q) => `<ellipse cx="${q}" cy="${y}" rx="4.6" ry="5.9" fill="${INK}"/><circle cx="${q + 1.7}" cy="${y - 2.3}" r="1.7" fill="#fff"/>`).join('');
const SHUT = (y = 54, x = 12.5) => `<path d="${[50 - x, 50 + x].map((q) => `M${q - 5.5} ${y + 1}Q${q} ${y - 6} ${q + 5.5} ${y + 1}`).join('')}" fill="none" ${pen(4)}/>`;
const BLUSH = (c = '#ff6b57', y = 65) => `<g fill="${c}" opacity=".38"><ellipse cx="30" cy="${y}" rx="6" ry="4"/><ellipse cx="70" cy="${y}" rx="6" ry="4"/></g>`;
const GRIN = (y = 70, w = 8) => `<path d="M${50 - w} ${y}Q50 ${y + w * 1.15} ${50 + w} ${y}" fill="none" ${pen(4)}/>`;
const HEADS = {
  auntie: `<g fill="#2b1d1f" ${HS}>${[[50, 15, 16], [27, 20, 14], [73, 20, 14], [13, 38, 12.5], [87, 38, 12.5], [12, 58, 10.5], [88, 58, 10.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><g fill="none" stroke="#5a3d38" stroke-width="4" stroke-linecap="round"><path d="M42 9Q48 4 55 7M20 16Q24 11 30 12M69 12Q75 10 80 15M7 36Q9 31 14 30M86 30Q92 31 94 37"/></g>${SHO('#97456a', '<g fill="#f2c879"><circle cx="17" cy="93" r="4"/><circle cx="34" cy="96" r="3.4"/><circle cx="67" cy="96" r="3.4"/><circle cx="84" cy="93" r="4"/></g>')}${FACE('#f0bd94', 0)}<g fill="#2b1d1f" ${HS}><circle cx="34" cy="27" r="9"/><circle cx="50" cy="24" r="10"/><circle cx="66" cy="27" r="9"/></g><path d="M31 47Q37 42 43 46M57 44Q63 38 70 43" fill="none" ${pen(3.6)}/>${EYES(56)}${BLUSH()}<path d="M41 70Q50 79 59 70 50 73 41 70Z" fill="#c2454f" stroke="#c2454f" stroke-width="3" stroke-linejoin="round"/><g fill="#ffe14d" ${pen(3)}><circle cx="21" cy="66" r="3.6"/><circle cx="79" cy="66" r="3.6"/></g>`,
  uncle: `${SHO('#d79a6b', '<path d="M25 80 31 106H69L75 80 66 79Q50 96 34 79Z" fill="#fffdf4" stroke="#1a0d38" stroke-width="4" stroke-linejoin="round"/><path d="M68 80 92 84 96 106H72Z" fill="#fdf6e6" stroke="#1a0d38" stroke-width="4" stroke-linejoin="round"/><path d="M71 90 94 92M72 98 95 100" stroke="#3f7fc4" stroke-width="3.6"/>')}<path d="M18 58C8 48 14 28 28 30L30 56ZM82 58C92 48 86 28 72 30L70 56Z" fill="#c9c6d6" ${HS}/>${FACE('#d79a6b')}<path d="M36 25Q48 15 60 24M42 22Q52 14 66 26" fill="none" stroke="#a9a5bb" stroke-width="3" stroke-linecap="round"/><path d="M29 45Q36 39 44 44M56 44Q64 39 71 45" fill="none" stroke="#a9a5bb" stroke-width="5" stroke-linecap="round"/>${EYES(55)}<path d="M50 58Q55 65 49 66" fill="none" ${pen(3.2)}/><path d="M36 72Q43 66 50 70 57 66 64 72" fill="none" stroke="#4a4358" stroke-width="4.4" stroke-linecap="round"/><path d="M44 77Q50 80 56 77" fill="none" ${pen(3.4)}/>`,
  nsboy: `${SHO('#66774a', '<path d="M20 79 26 106M80 79 74 106" stroke="#38452a" stroke-width="9"/><path d="M36 78 50 92 64 78" fill="#71824f" stroke="#1a0d38" stroke-width="4" stroke-linejoin="round"/>')}${FACE('#e8b387')}<path d="M22 46C20 26 32 16 50 16S80 26 78 46C74 34 66 31 50 31S26 34 22 46Z" fill="#2c2233" ${HS}/><path d="M34 22 33 26M44 19 43 24M55 19 56 24M66 22 68 26" stroke="#5a4a66" stroke-width="3" stroke-linecap="round"/>${EYES(55, 14)}<path d="M29.5 50H43M57 50H70.5" stroke="#e8b387" stroke-width="7"/><g fill="#d9f4ff" fill-opacity=".34" ${pen(4)}><circle cx="36" cy="55" r="11.5"/><circle cx="64" cy="55" r="11.5"/></g><path d="M47.5 54Q50 52 52.5 54" fill="none" ${pen(3.6)}/><path d="M29 49H43M57 49H71" ${pen(3.2)}/>${BLUSH('#ff6b57', 71)}<ellipse cx="50" cy="75" rx="4.6" ry="4" fill="#8a2f3a" ${pen(3)}/>`,
  rider: `<path d="M74 34C98 34 99 58 92 78 88 88 78 84 80 74 84 62 80 52 70 46Z" fill="#221718" ${HS}/>${SHO('#2f3a4c', '<path d="M34 78 50 90 66 78 72 84 50 104 28 84Z" fill="#46546c" stroke="#1a0d38" stroke-width="4" stroke-linejoin="round"/>')}${FACE('#c68a5e')}<path d="M22 50C22 40 28 33 38 34 48 42 62 42 78 50 80 26 68 20 50 20S20 28 22 50Z" fill="#221718" ${HS}/><path d="M15 36C12 8 34 1 50 1S88 8 85 36C70 25 30 25 15 36Z" fill="#eef0f2" ${HS}/><path d="M50 2V26" stroke="#ff6a1f" stroke-width="7"/><path d="M27 13Q31 8 37 7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><ellipse cx="37.5" cy="55" rx="4.6" ry="5.9" fill="${INK}"/><circle cx="39.2" cy="52.7" r="1.7" fill="#fff"/><path d="M57 55Q63 49 69 56" fill="none" ${pen(4)}/>${BLUSH()}<path d="M41 68Q52 80 61 67Z" fill="#fff" ${pen(3.6)}/>`,
  student: `<path d="M6 106V88Q6 80 16 78H84Q94 80 94 88V106Z" fill="#c9363f" ${HS}/>${SHO('#fff', '<path d="M30 78 34 106H66L70 78 61 77Q50 90 39 77Z" fill="#24407a" stroke="#1a0d38" stroke-width="4" stroke-linejoin="round"/><path d="M20 80 24 106M80 80 76 106" stroke="#a82a33" stroke-width="7"/>')}${FACE('#f6cda6')}<path d="M17 56C10 24 30 10 50 10S90 24 83 56L77 58C78 48 76 42 73 39L66 43 59 38 51 43 43 38 35 43 27 39C24 42 22 48 23 58Z" fill="#251a30" ${HS}/><path d="M32 21Q40 15 50 16" fill="none" stroke="#6b5a80" stroke-width="4.5" stroke-linecap="round"/>${EYES(57, 13)}${BLUSH('#ff5a46', 68)}<path d="M39 69H61Q59 81 50 81T39 69Z" fill="#8a2f3a" ${pen(3.4)}/><path d="M43 70H48V74H43ZM53 70H58V74H53Z" fill="#fff"/>`,
  office: `${SHO('#a9c8e8', '<path d="M36 78 50 92 38 102 28 82ZM64 78 50 92 62 102 72 82Z" fill="#bcd6f0" stroke="#1a0d38" stroke-width="3.8" stroke-linejoin="round"/><path d="M33 80 47 106M67 80 53 106" stroke="#2f6f8f" stroke-width="5"/>')}${FACE('#9a623f')}<path d="M21 50C16 22 32 12 52 12 74 10 86 26 79 50 77 42 74 37 69 35 56 38 42 36 34 28 32 38 24 40 21 50Z" fill="#1c141c" ${HS}/><path d="M42 20Q52 15 64 19" fill="none" stroke="#3a2a3c" stroke-width="4" stroke-linecap="round"/><path d="M30 46H43M57 46H70" ${pen(3.4)}/>${EYES(56)}<path d="M31 65Q37 68 43 65M57 65Q63 68 69 65" fill="none" stroke="#7d4c30" stroke-width="3" stroke-linecap="round"/><path d="M43 75H57" ${pen(4)}/><path d="M55 75 74 86" stroke="#2f6f8f" stroke-width="5.5" stroke-linecap="round"/><path d="M67 82H93L89 106H71Z" fill="#f3d3a5" ${pen(3.8)}/><g fill="${INK}"><circle cx="75" cy="101" r="2.6"/><circle cx="81" cy="98" r="2.6"/><circle cx="86" cy="101" r="2.6"/></g>`,
  makcik: `<path d="M50 6C82 6 90 30 88 54 88 70 96 84 98 106H2C4 84 12 70 12 54 10 30 18 6 50 6Z" fill="#2f7f7a" ${HS}/><path d="M22 92C34 102 66 102 78 92M16 80Q24 88 34 90" fill="none" stroke="#256762" stroke-width="4.5" stroke-linecap="round"/><path d="M50 20C72 20 78 36 77 54 76 74 64 84 50 84 36 84 24 74 23 54 22 36 28 20 50 20Z" fill="#43968f" ${pen(3.6)}/><path d="M50 27C68 27 73 40 72 55 71 71 62 80 50 80 38 80 29 71 28 55 27 40 32 27 50 27Z" fill="#b97a50" ${pen(3.6)}/><path d="M34 44Q39 40 44 43M56 43Q61 40 66 44" fill="none" ${pen(3.4)}/>${SHUT(54, 11)}<g fill="#ff5a46" opacity=".42"><ellipse cx="35" cy="63" rx="5.5" ry="4"/><ellipse cx="65" cy="63" rx="5.5" ry="4"/></g><path d="M40 65H60Q58 76 50 76T40 65Z" fill="#fff" ${pen(3.4)}/><circle cx="50" cy="91" r="4.4" fill="#ffe14d" ${pen(3)}/>`,
  cyclist: `${SHO('#f2f4f5', '<path d="M38 78 50 88 62 78" fill="none" stroke="#1a0d38" stroke-width="4"/><path d="M50 88V106" stroke="#1a0d38" stroke-width="4"/><path d="M4 100Q14 88 26 86M96 100Q86 88 74 86" fill="none" stroke="#c8313a" stroke-width="7"/>')}${FACE('#bf8157')}<path d="M29 72Q50 90 71 72 67 84 50 85 33 84 29 72Z" fill="#a9a5bb" opacity=".75"/><path d="M14 42C12 12 32 3 50 3S88 12 86 42C68 32 32 32 14 42Z" fill="#f2f4f5" ${HS}/><g fill="#1a0d38"><path d="M30 13Q35 9 39 9L36 26Q31 27 27 29ZM50 7Q53 7 55 8V25H45V8Q47 7 50 7ZM70 13Q65 9 61 9L64 26Q69 27 73 29Z"/></g><path d="M20 26Q22 17 27 13" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/><path d="M18 46Q50 38 82 46 82 64 66 65 56 65 50 56 44 65 34 65 18 64 18 46Z" fill="#1b2233" ${HS}/><path d="M24 50Q36 46 45 47M56 48Q64 47 70 49" fill="none" stroke="#8fa6c4" stroke-width="4.5" stroke-linecap="round"/><path d="M38 71Q50 80 62 71L59 76Q50 83 41 76Z" fill="#fff" ${pen(3.2)}/><path d="M22 60 34 84M78 60 66 84" stroke="${INK}" stroke-width="3"/>`,
};
// the koel sits under the clock and calls three times as a mini-game runs out, each call higher and louder
const KOEL = svg(100, 100, `<path d="M20 66 4 96 16 97 34 74Z" fill="#2d479a" ${pen(4)}/><path d="M18 66C18 44 38 40 46 34 48 16 80 14 82 36 84 62 62 82 42 82 28 82 18 76 18 66Z" fill="#141d47" ${pen(4)}/><path d="M24 64C32 50 50 54 54 66 46 76 32 76 24 64Z" fill="#2d479a"/><g class="kb"><path d="M80 32 99 36 80 41Z" fill="#c3d3ae" ${pen(3)}/></g><path class="kj" d="M79 40 95 43 78 47Z" fill="#a9bd95" ${pen(3)}/><circle cx="66" cy="32" r="7" fill="#f0222c"/><circle cx="67.5" cy="32" r="3.2" fill="#120608"/><path d="M42 82V93M54 80V93" stroke="#8d97a0" stroke-width="4" stroke-linecap="round"/>`);
const flat = (c) => svg(100, 100, HEADS[ALT(c)]);

// The rooftop at night, painted: other blocks with lit windows, a water tank, strings of lights, and the parapet everyone dances behind. 390 x 844, cropped from the middle.
const VEIL_ART = (ed) => {
  const x = ed === 'xmas', win = (bx, by, w, h, k) => { let d = ''; for (let j = 0; j * 15 + 12 < h; j++) for (let i = 0; i * 13 + 10 < w; i++) { const q = (i * 7 + j * 13 + k * 5) % 11; if (q < 6) d += `<rect ${q === 2 ? 'class="tw"' : ''} x="${bx + 6 + i * 13}" y="${by + 9 + j * 15}" width="7" height="8" fill="${q === 1 ? '#8fe0ff' : q === 4 ? '#ff9f7a' : '#ffd98a'}" opacity="${q < 3 ? 0.95 : 0.5}"/>`; } return d; };
  const block = (bx, by, w, k, c) => `<rect x="${bx}" y="${by}" width="${w}" height="700" fill="${c}"/><rect x="${bx + w * 0.3}" y="${by - 16}" width="${w * 0.3}" height="16" fill="${c}"/>${win(bx, by, w, 330, k)}`;
  const bulbs = (x0, y0, x1, y1, sag, n) => { const c = ['#ff6b57', '#ffd23f', '#38d6a8', '#5cc8ff', '#ffffff'], p = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)]; return `<path d="M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}" fill="none" stroke="#120c2b" stroke-width="3"/>` + Array.from({ length: n }, (_, i) => { const [a, b] = p((i + 0.5) / n), k = c[i % 5]; return `<g class="blb" style="--i:${i % 5}"><circle cx="${a}" cy="${b + 5}" r="13" fill="${k}" opacity=".22"/><circle cx="${a}" cy="${b + 5}" r="6" fill="${k}"/></g>`; }).join(''); };
  const lamp = (a, b) => (x ? `<path d="${[...'01234'].map((i) => { const t = -Math.PI / 2 + i * Math.PI * 2 / 5, u = t + Math.PI / 5; return `${+i ? 'L' : 'M'}${(a + Math.cos(t) * 15).toFixed(1)} ${(b + 14 + Math.sin(t) * 15).toFixed(1)}L${(a + Math.cos(u) * 7).toFixed(1)} ${(b + 14 + Math.sin(u) * 7).toFixed(1)}`; }).join('')}Z" fill="#ffd23f" ${pen(4)}/>` : `<path d="M${a} ${b - 6}V${b}M${a} ${b + 28}V${b + 40}" stroke="#ffd23f" stroke-width="3"/><ellipse cx="${a}" cy="${b + 14}" rx="17" ry="14" fill="#ff4a3d" ${pen(4)}/><path d="M${a - 7} ${b + 1}Q${a - 11} ${b + 14} ${a - 7} ${b + 27}M${a + 7} ${b + 1}Q${a + 11} ${b + 14} ${a + 7} ${b + 27}" fill="none" stroke="#ffb52e" stroke-width="3"/>`);
  return `<svg class="vart" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="vSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${x ? '#071034' : '#120733'}"/><stop offset=".45" stop-color="${x ? '#203a94' : '#4a1a78'}"/><stop offset=".68" stop-color="${x ? '#a8509a' : '#e0527a'}"/><stop offset=".8" stop-color="${x ? '#ff9f8a' : '#ff9a4a'}"/></linearGradient><radialGradient id="vGl"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>
<rect x="-600" y="-400" width="1600" height="1700" fill="url(#vSky)"/><circle cx="318" cy="150" r="80" fill="url(#vGl)" opacity=".5"/><circle cx="318" cy="150" r="30" fill="#fff3cf"/><g fill="#fff">${Array.from({ length: 34 }, (_, i) => `<circle ${i % 3 ? '' : 'class="tw"'} cx="${(i * 97) % 760 - 180}" cy="${20 + (i * 53) % 260}" r="${1.2 + (i % 3) * 0.6}" opacity=".8"/>`).join('')}</g>
${block(-230, 330, 120, 1, '#3a2470')}${block(-90, 290, 100, 4, '#33206a')}${block(20, 350, 84, 2, '#412a80')}${block(296, 318, 92, 7, '#3a2470')}${block(400, 286, 110, 3, '#33206a')}${block(530, 340, 100, 5, '#412a80')}
<g ${pen(5)}><path d="M126 470V396H232V470Z" fill="#8f86c8"/><path d="M118 396H240V382H118Z" fill="#c9c2ee"/><path d="M146 470V424H176V470Z" fill="#ffd98a"/></g><path d="M126 432H146M176 432H232" stroke="#6a4fc0" stroke-width="6"/><path d="M179 376V318" ${pen(6)}/><path d="M181 322C196 312 206 330 222 320V348C206 358 196 340 181 350Z" fill="#ff6b57" ${pen(4)}/>
${bulbs(-160, 262, 179, 322, 34, 12)}${bulbs(179, 322, 560, 254, 34, 12)}${bulbs(-160, 372, 126, 388, 24, 9)}${bulbs(232, 388, 560, 366, 24, 10)}${lamp(62, 352)}${lamp(300, 350)}${lamp(-70, 346)}${lamp(440, 338)}
<ellipse cx="195" cy="520" rx="330" ry="90" fill="url(#vGl)" opacity=".45"/></svg><div class="vwall"></div>`;
};

// The logo: thick toy letters from our own typeface, a floor display between the words, and an I that is a lift door someone is holding.
function logo() {
  const stroke = (ch, x, y, w, h) => { // skeleton of a letter as an SVG path
    let d = ''; for (const m of CAPS[ch][1].matchAll(/([MLE])([^MLED]*)/g)) { const n = m[2].trim().split(/\s+/).map(Number), X = (u) => (x + u * w).toFixed(1), Y = (v) => (y + (1 - v) * h).toFixed(1);
      if (m[1] !== 'E') d += m[1] + X(n[0]) + ' ' + Y(n[1]); else { const k = 14; for (let i = 0; i <= k; i++) { const a = (n[4] + (n[5] - n[4]) * i / k) * Math.PI / 180; d += (d && i + 1 ? 'L' : 'M') + X(n[0] + n[2] * Math.cos(a)) + ' ' + Y(n[1] + n[3] * Math.sin(a)); } } } return d; };
  const L = [['P', 72, 84, 112, 226, -4], ['A', 252, 84, 132, 226, 2], ['R', 452, 84, 114, 226, -2], ['T', 630, 84, 132, 226, 3], ['Y', 822, 84, 124, 226, -3], ['B', 76, 556, 116, 224, -3], ['O', 268, 556, 132, 224, 2], ['J', 502, 556, 104, 224, -2], ['O', 836, 556, 118, 224, 3]].map(([c, x, y, w, h, r], i) => ({ d: stroke(c, x, y, w, h), w: 78, g: i < 5 ? 'B' : 'A', deep: i < 5 ? '#158a68' : '#c23a3c', t: `rotate(${r} ${x + w / 2} ${y + h / 2})` }));
  const letters = (extra) => L.map((l) => `<path d="${l.d}" transform="${l.t}" stroke-width="${l.w + extra}"/>`).join('');
  const toy = L.map((l) => `<g transform="${l.t}"><path d="${l.d}" stroke="${INK}" stroke-width="${l.w + 26}"/><path d="${l.d}" stroke="${l.deep}" stroke-width="${l.w}" transform="translate(0 7)"/><path d="${l.d}" stroke="url(#lg${l.g})" stroke-width="${l.w - 3}"/><path d="${l.d}" stroke="url(#lgG${l.g})" stroke-width="15" transform="translate(-20 -22)"/></g>`).join('');
  const eyes = `<g class="lg-eyes"><circle cx="374" cy="612" r="17" fill="#fff"/><circle cx="414" cy="612" r="17" fill="#fff"/><circle cx="377" cy="614" r="9" fill="${INK}"/><circle cx="417" cy="614" r="9" fill="${INK}"/></g>`;
  return svg(1000, 880, `<defs><linearGradient id="lgA" x1="0" y1="510" x2="0" y2="830" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe45c"/><stop offset=".55" stop-color="#ffa62e"/><stop offset="1" stop-color="#ff5a4f"/></linearGradient><linearGradient id="lgB" x1="0" y1="40" x2="0" y2="410" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#d9fff0"/><stop offset="1" stop-color="#38d6a8"/></linearGradient><linearGradient id="lgGA" x1="0" y1="540" x2="0" y2="710" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="lgGB" x1="0" y1="70" x2="0" y2="270" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="lgS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#b9b2dc"/><stop offset="1" stop-color="#7a719f"/></linearGradient><radialGradient id="lgO" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="#fff6c9"/><stop offset=".45" stop-color="#ffc83d"/><stop offset="1" stop-color="#ff7a2e"/></radialGradient><linearGradient id="lgW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset="1" stop-color="#ff9d3c"/></linearGradient><linearGradient id="lgD" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a9a2cf"/><stop offset=".5" stop-color="#f0eefc"/><stop offset="1" stop-color="#9d95c4"/></linearGradient></defs>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(0 34)" stroke="#0d0524">${letters(82)}<rect x="668" y="540" width="112" height="256" rx="18" stroke-width="66"/></g>
<g stroke="#6a35e0">${letters(82)}<rect x="668" y="540" width="112" height="256" rx="18" stroke-width="66"/></g><g stroke="${INK}">${letters(46)}<rect x="668" y="540" width="112" height="256" rx="18" stroke-width="36"/></g>
${toy}</g>
<g transform="translate(451 118) scale(.695 .86)"><rect x="298" y="492" width="192" height="316" rx="18" fill="url(#lgS)"/><rect x="318" y="512" width="152" height="296" fill="url(#lgW)"/>${eyes}<g class="lg-dl"><rect x="318" y="512" width="42" height="296" fill="url(#lgD)" stroke="${INK}" stroke-width="7"/></g><g class="lg-dr"><rect x="432" y="512" width="42" height="296" fill="url(#lgD)" stroke="${INK}" stroke-width="7"/><g fill="#efb48c" stroke="${INK}" stroke-width="7"><rect x="418" y="664" width="42" height="24" rx="12"/><rect x="414" y="688" width="46" height="24" rx="12"/><rect x="418" y="712" width="42" height="24" rx="12"/></g></g></g>
<g class="lg-led" transform="translate(0 36) rotate(-4 500 414)"><rect x="332" y="352" width="336" height="122" rx="30" fill="${INK}" stroke="#6a35e0" stroke-width="16"/><rect x="348" y="368" width="304" height="90" rx="18" fill="#2a0f12"/><g fill="#ffb52e">${[430, 500, 570].map((x) => `<circle cx="${x}" cy="394" r="14"/><path d="M${x - 24} 444V430Q${x - 24} 414 ${x} 414T${x + 24} 430V444Z"/>`).join('')}</g><path class="lg-arr" d="M372 426V392M360 403 372 390 384 403M628 426V392M616 403 628 390 640 403" fill="none" stroke="#ff6b57" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></g>`, 'logo-svg');
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const node = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h ^ (h >>> 13)) >>> 0; };
// Online rooms cannot link phones from inside the claude.ai preview frame.
const CAGED = (() => { try { const host = /(^|\.)(claude\.(ai|com|site)|claudeusercontent\.com|claudemcpcontent\.com|anthropic\.com)$/i, up = [...(location.ancestorOrigins || []), document.referrer].join(' '); return location.protocol !== 'file:' && (window.origin === 'null' || host.test(location.hostname) || (window.top !== window.self && /claude|anthropic/i.test(up)) || /[?&]caged=1/.test(location.search)); } catch (e) { return true; } })();
const KEYS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // the letters a room code can have

export function createUI({ root, gameRoot, scene, audio, client }) {
  // ---------- lettering: heavy capitals for headlines and buttons, a rounded text face for sentences ----------
  try {
    const add = (name, bytes) => { const f = new FontFace(name, bytes.buffer, { weight: '100 900' }); document.fonts.add(f); f.load().then(() => refit(), () => {}); };
    add('Lift Display', makeFont('Lift Display', 168, { gap: 44, cap: 730, xh: 560 })); add('Lift Text', makeFont('Lift Text', 136, { gap: 58, xh: 535 }));
    // The mini-games and the 3D signs ask for "Baloo 2" when the phone has no rounded system font (Android): give them ours.
    setTimeout(() => add('Baloo 2', makeFont('Baloo 2', 158, { gap: 48, xh: 545 })), 0);
  } catch (e) { /* old browser: the system font takes over */ }

  // ---------- what this phone remembers ----------
  const month = new Date().getMonth(), byDate = month === 10 || (month === 11 && new Date().getDate() <= 27) ? 'xmas' : 'cny';
  const mem = { name: '', char: '', ed: byDate, edFor: byDate, muted: false, set: false };
  try { Object.assign(mem, JSON.parse(localStorage.getItem('htl.me') || '{}')); } catch (e) { /* private mode */ }
  if (mem.edFor !== byDate || !/^(xmas|cny)$/.test(mem.ed)) { mem.ed = byDate; mem.edFor = byDate; }
  if (!CHAR_IDS.includes(mem.char)) { mem.char = CHAR_IDS[Math.floor(Math.random() * CHAR_IDS.length)]; mem.set = false; }
  const save = () => { try { localStorage.setItem('htl.me', JSON.stringify(mem)); } catch (e) { /* private mode */ } };
  const q = new URLSearchParams(location.search);

  // ---------- safe calls into the scene and the sound ----------
  const quiet = (p) => { if (p && p.catch) p.catch(() => {}); return p; };
  const guard = (f) => { try { return quiet(f()); } catch (e) { console.warn('ui: ' + (e && e.message)); return undefined; } };
  let view = '', edition = '', track = '';
  const show = (v, data = {}, force) => { if (view === v && !force) { guard(() => scene.update(data)); return; } view = v; guard(() => scene.show(v, data)); };
  const setEdition = (e) => { if (e && e !== edition) { edition = e; root.dataset.ed = e; guard(() => scene.setEdition(e)); if (track) { const t = track; track = ''; music(t); } } };
  const music = (t) => { if (t !== track) { track = t; guard(() => audio.music(t, { edition })); } };
  const sfx = (n, o) => guard(() => audio.play(n, o));
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not on this phone */ } };
  const has3d = () => { try { const x = scene.stats(); return !!(x && x.calls > 0 && !x.offline); } catch (e) { return false; } };
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  // ---------- one "run" per screen: its timers, frame jobs and buttons all die together ----------
  let run = newRun('boot');
  function newRun(name) {
    const r = { name, dead: false, timers: [], frames: [], acts: {}, off: [], auto: null, autoAt: 0, born: Date.now(), update: null };
    r.later = (ms, f) => { const id = setTimeout(() => { if (!r.dead) f(); }, Math.max(0, ms)); r.timers.push(id); return id; };
    r.frame = (f) => { r.frames.push(f); f(); };
    r.sleep = (ms) => new Promise((ok) => r.later(ms, ok)); // never resolves once the screen is gone, so the rest of its script stops
    r.fx = (name2, data, max = 4000) => new Promise((ok) => { let p; try { p = scene.fx(name2, data); } catch (e) { p = null; } const end = () => { if (!r.dead) ok(); }; Promise.resolve(p).then(end, end); r.later(max, end); });
    r.once = (f) => (...a) => { if (r.going) return; r.going = true; f(...a); }; // a double tap must not start two games
    r.play = (delay, fn) => { r.auto = fn; r.autoAt = Date.now() + delay; }; // what the self-playing tester does here
    return r;
  }
  function begin(name) { run.dead = true; run.timers.forEach(clearTimeout); run.off.forEach((f) => guard(f)); run = newRun(name); return run; }
  (function loop() { requestAnimationFrame(loop); if (run.name !== 'boot' && veilUp) veilWatch(); if (run.name !== 'boot') aliveWatch(); for (const f of run.frames.slice()) { try { f(); } catch (e) { console.error(e); } } })();
  setInterval(() => {
    const a = window.__htl && window.__htl.auto; if (a == null || a === false || !run.auto || Date.now() < run.autoAt) return;
    const f = run.auto; run.auto = null; f();
  }, 90);

  // ---------- screens ----------
  const stage = node('<div class="stage"></div>'), over = node('<div class="over"></div>'), toasts = node('<div class="toasts" role="status" aria-live="polite"></div>'), banner = node('<div class="banner" hidden></div>'), maw = node('<div class="maw" aria-hidden="true"><i></i></div>');
  const doors = node('<div class="doors" aria-hidden="true"><div class="dr l"><i></i></div><div class="dr r"><i></i></div></div>');
  root.innerHTML = ''; root.append(stage, maw, doors, over, banner, toasts); gameRoot.innerHTML = '';
  // ---------- the painted rooftop: stands in front of the canvas until the 3D view has really been drawn, so nobody ever looks at a shut door ----------
  let veilUp = false, veilEl = null, veilT = 0, veilFrom = '', veilSince = 0, veilN = 0;
  function raiseVeil(chars, word = '') {
    if (veilEl) { clearTimeout(veilT); veilEl.remove(); } veilUp = true; veilSince = 0; if (living) { living.remove(); living = null; } try { veilFrom = word ? '' : scene.stats().view || 'title'; } catch (e) { veilFrom = ''; }
    veilEl = node(`<div class="veil" aria-hidden="true">${VEIL_ART(edition || mem.ed)}<div class="vparty n${chars.length}">${chars.map((c, i) => `<span style="--i:${i};--a:${accent(c)}"><i>${flat(c)}</i></span>`).join('')}</div>${word ? `<div class="vload"><b>${esc(word)}</b><i class="vbar"></i></div>` : ''}</div>`);
    root.prepend(veilEl);
  }
  function dropVeil() { if (!veilUp) return; veilUp = false; const el = veilEl; el.classList.add('bye'); clearTimeout(veilT); veilT = setTimeout(() => { el.remove(); if (veilEl === el) veilEl = null; }, 420); }
  // Drawn = the new view is on the canvas and its own doors have opened. Without WebGL that never comes and the painting stays.
  const onCanvas = () => { let x = null; try { x = scene.stats(); } catch (e) { x = null; } return x && !x.offline && x.calls > 4 ? x.view || '' : ''; };
  function veilWatch() { const v = onCanvas(); if (!v && host3d !== false) { try { if (scene.stats().offline) { host3d = false; const l = $('.vload', veilEl); if (l) l.remove(); } } catch (e) { /* no 3D at all */ } } if (!v || v === veilFrom) { veilSince = 0; veilN = 0; return; } if (!veilSince) veilSince = Date.now(); if (++veilN > 3 && Date.now() - veilSince > 220) dropVeil(); }
  function whenDrawn(r, v, f) { let since = 0, n = 0; r.frame(() => { if (!f) return; if (onCanvas() !== v) { since = 0; n = 0; return; } if (!since) since = Date.now(); if (++n > 3 && Date.now() - since > 220) { const g = f; f = null; g(); } }); }
  let cur = null, dialog = null;
  function mount(name, html) { // springs the new screen in, throws the old one out
    const old = cur; if (old) { old.classList.add('bye'); old.setAttribute('aria-hidden', 'true'); setTimeout(() => old.remove(), 300); }
    cur = node(`<section class="scr s-${name}">${html}</section>`); stage.appendChild(cur); refit(); return cur;
  }
  const $ = (sel, r = cur) => r && r.querySelector(sel);
  const $$ = (sel, r = cur) => (r ? [...r.querySelectorAll(sel)] : []);
  const put = (el, html) => { if (el && el._h !== html) { el._h = html; el.innerHTML = html; } };

  // Shrinks a headline until it fits its box, whatever the writer puts in it. data-fit = most lines allowed.
  function fit(el) { el.style.fontSize = ''; const lines = +el.dataset.fit || 1; let px = parseFloat(getComputedStyle(el).fontSize) || 40; const min = Math.max(16, px * 0.42), box = () => el.clientWidth;
    for (let i = 0; i < 16 && px > min; i++) { const lh = parseFloat(getComputedStyle(el).lineHeight) || px; if (el.scrollWidth <= box() + 1 && el.scrollHeight <= lh * lines + lh * 0.45) break; px *= 0.94; el.style.fontSize = px + 'px'; } }
  // If a screen is too tall for a small phone, the whole screen shrinks a little (everything is in em).
  function squeeze(el, tooTall) { el.style.fontSize = ''; const px = parseFloat(getComputedStyle(el).fontSize) || 16; for (let i = 1; i < 12 && tooTall(); i++) el.style.fontSize = px * 0.965 ** i + 'px'; }
  function refit() {
    $$('[data-short]').forEach(shorten);
    if (cur) { const foot = [...cur.children].reverse().find((x) => /dock|panel/.test(x.className)); $$('[data-fit]').forEach(fit); if (foot && getComputedStyle(foot).position === 'relative') { const c = cur; squeeze(c, () => foot.offsetTop + foot.offsetHeight > c.clientHeight - 4); $$('[data-fit]').forEach(fit); $$('[data-short]').forEach(shorten); } const gc = $('.gcard'); if (gc) { gc.style.fontSize = ''; if (root.classList.contains('land')) for (let i = 1, px = parseFloat(getComputedStyle(gc).fontSize); i < 11 && gc.offsetTop < 62; i++) { gc.style.fontSize = px * 0.955 ** i + 'px'; $$('[data-fit]', gc).forEach(fit); } } }
    if (dialog) { const pn = $('.panel', dialog.el); $$('[data-fit]', over).forEach(fit); if (pn) squeeze(dialog.el, () => pn.scrollHeight > pn.clientHeight + 6); }
  }
  // Names in narrow columns: the whole name if it fits, else the first word, else fewer letters and a full stop. Never '...'.
  function shorten(el) { const full = el.dataset.short, w = full.split(' ')[0], fits = (t) => { el.textContent = t; return el.scrollWidth <= el.clientWidth + 1; }; if (!el.clientWidth || fits(full) || fits(w)) return; for (let n = w.length - 1; n > 1; n--) if (fits(w.slice(0, n) + '.')) return; }
  function sizes() {
    const w = innerWidth, h = innerHeight, land = w > h && h < 620;
    root.classList.toggle('land', land); root.classList.toggle('narrow', w < 360); root.classList.toggle('short', !land && h / w < 1.9); root.classList.toggle('tiny', !land && h < 640);
    const u = land ? clamp(Math.min(w / 844 * 16, h / 390 * 15.5), 12, 22) : clamp(Math.min(w / 390 * 16, h / 800 * 16), 12.4, 26);
    document.documentElement.style.setProperty('--u', u.toFixed(2) + 'px'); refit();
  }
  addEventListener('resize', sizes); addEventListener('orientationchange', () => [80, 350, 800].forEach((t) => setTimeout(sizes, t))); sizes();
  document.addEventListener('touchstart', () => {}, { passive: true }); // lets :active work on iPhone

  // every button carries data-a="name"; the open dialog answers first, then the screen
  // Fingers act when they lift, without waiting for the click: a busy phone can drop the click after a slow tap. Mouse and keyboard still use it.
  const press = (b) => {
    if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    const f = (dialog && dialog.acts[b.dataset.a]) || (!dialog && run.acts[b.dataset.a]) || common[b.dataset.a]; if (!f) return;
    if (b.dataset.s !== '') sfx(b.dataset.s || 'tap'); buzz(8); f(b.dataset.v, b);
  };
  let finger = null, lifted = 0;
  root.addEventListener('touchstart', (e) => { const t = e.changedTouches[0], b = e.target.closest('[data-a]'); finger = b && e.touches.length === 1 ? { b, x: t.clientX, y: t.clientY } : null; }, { passive: true });
  root.addEventListener('touchcancel', () => { finger = null; }, { passive: true });
  root.addEventListener('touchend', (e) => { const f = finger, t = e.changedTouches[0]; finger = null; if (!f || !f.b.isConnected || Math.hypot(t.clientX - f.x, t.clientY - f.y) > 24) return; if (e.cancelable) e.preventDefault(); lifted = Date.now(); press(f.b); }, { passive: false });
  root.addEventListener('click', (e) => { if (e.detail && Date.now() - lifted < 700) return; press(e.target.closest('[data-a]')); }); // never twice for one tap
  const common = { sound: () => { mem.muted = !mem.muted; save(); guard(() => audio.setMuted(mem.muted)); document.querySelectorAll('#ui [data-a=sound]').forEach((b) => { b.innerHTML = ic(mem.muted ? 'off' : 'on'); b.setAttribute('aria-pressed', String(!mem.muted)); }); }, leave: () => askLeave() };
  guard(() => audio.setMuted(mem.muted));

  function openDialog(cls, html, acts, closed) {
    closeDialog(true); const el = node(`<div class="sheet ${cls}" role="dialog" aria-modal="true"><div class="shade" ${acts.close ? 'data-a="close"' : ''}></div>${html}</div>`);
    over.appendChild(el); dialog = { el, acts: { ...acts }, closed }; if (acts.close) dialog.acts.close = () => { closeDialog(); acts.close(); }; refit(); return el;
  }
  function closeDialog(now) { if (!dialog) return; const { el, closed } = dialog; dialog = null; if (closed) closed(); el.classList.add('bye'); setTimeout(() => el.remove(), now ? 0 : 240); }
  function toast(html, ms = 2600) { const t = node(`<div class="toast">${html}</div>`); toasts.appendChild(t); while (toasts.children.length > 2) toasts.firstChild.remove(); setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 260); }, ms); }
  function setBanner(html) { banner.hidden = !html; if (html) banner.innerHTML = html; }

  // ---------- heads ----------
  // Flat heads first (they cost nothing). The 3D head shots take over once all eight are there and really are eight different people.
  const pics = {}, busts = {}; let real = false;
  const shot = (c, px) => { let u = ''; try { u = scene.portrait(c, px) || ''; } catch (e) { u = ''; } return typeof u === 'string' && u.length > 9000 ? u : ''; };
  const imgOf = (u) => `<img src="${u}" alt="" draggable="false">`;
  const face = (c) => (real ? imgOf(pics[ALT(c)]) : `<span class="dr0" data-c="${ALT(c)}">${flat(c)}</span>`);
  const bust = (c) => { if (real && !busts[c]) busts[c] = shot(c, 420); return real && busts[c] ? imgOf(busts[c]) : flat(c); }; // big, for the picker
  function warm(i = 0) { // one head at a time, never while a mini-game or the start of the opening needs the phone
    if (real) return; if (/^(play|finale)$/.test(run.name) || (run.name === 'opening' && Date.now() - run.born < 8000) || veilUp) { setTimeout(() => warm(i), 900); return; }
    if (i < CHAR_IDS.length) { const c = CHAR_IDS[i], u = shot(c, 160); if (!u) return; pics[c] = u; setTimeout(() => warm(i + 1), 130); return; }
    if (new Set(Object.values(pics)).size < CHAR_IDS.length) return; real = true; document.querySelectorAll('.dr0').forEach((x) => { x.outerHTML = imgOf(pics[x.dataset.c]); }); if (dialog && dialog.redraw) dialog.redraw();
  }
  const accent = (c) => (CHARS[c] || {}).accent || '#ffd23f';
  const head = (p, cls = '', extra = '') => `<span class="hd ${cls}" data-p="${esc(p.id || '')}" style="--a:${accent(p.char)}">${face(p.char)}${extra}</span>`;
  const bySeat = (V, id) => V.players.find((p) => p.id === id) || { id, name: '', char: CHAR_IDS[0], floor: 1 };
  const nm = (V, id) => bySeat(V, id).name;
  const listNames = (a) => (a.length < 2 ? a.join('') : a.length < 4 ? a.slice(0, -1).join(', ') + ' ' + TXT.and + ' ' + a[a.length - 1] : `${a[0]}, ${a[1]} ${TXT.and} ${a.length - 2} ${TXT.more}`);
  const waiting = (V, ids) => (!ids.length ? TXT.allIn : ids.includes(V.me) ? TXT.waitYou : fill(TXT.wait, { n: listNames(ids.map((id) => nm(V, id))) }));
  // Same joke on every phone, other jokes next match. The seed is made of things every phone knows (who plays, the shuffled luck, the first game);
  // adding the round means a line never comes back two rounds in a row.
  const seedOf = (V) => hash(V.players.map((p) => p.id + p.name + p.luck).join('|') + (V.order || [])[0] + (V.finale ? V.finale.seed : ''));
  const lineNo = (V, key) => hash(seedOf(V) + key) % 5040 + (V.round || 0);
  const flo = (t) => t.replace(/\b([Ll])evel(s?)\b/g, (_, l, s) => (l === 'L' ? 'Floor' : 'floor') + s); // one word in the whole game
  const upTo = (f, n, max) => { let best = ''; for (let i = 0; i < 24; i++) { const t = flo(f(n + i)); if (t.length <= max) return t; if (!best || t.length < best.length) best = t; } return best; }; // the first line that can be read in time (about 13 letters a second)
  const line = (V, key, v, max = 99) => upTo((i) => say(key, v, i, V.edition), lineNo(V, key), max);
  const hostLine = (V, key, v, max = 99) => upTo((i) => hostSay(key, v, i, V.edition), lineNo(V, 'host' + key), max);
  const named = (V, id, extra = '', cls = '') => `<span class="hn ${id === V.me ? 'mine' : ''} ${cls}">${head(bySeat(V, id), id === V.me ? 'me' : '', extra)}<b data-short="${esc(id === V.me ? TXT.you : nm(V, id))}">${esc(id === V.me ? TXT.you : nm(V, id))}</b></span>`; // a face and its name
  const big = (text, cls = '', lines = 2, tag = 'h1') => `<${tag} class="big ${cls}" data-fit="${lines}">${esc(text)}</${tag}>`;
  const btn = (a, label, cls, icon = '', attrs = '') => `<button class="btn ${cls}" data-a="${a}" ${attrs}>${icon}<span data-fit="1">${esc(label)}</span></button>`;
  const lamp = (n) => `<i class="lamp">${ic(n)}</i>`;
  const small = (a, icon, label, cls = '') => `<button class="icb ${cls}" data-a="${a}" aria-label="${esc(label)}">${ic(icon)}</button>`;
  const soundB = () => small('sound', mem.muted ? 'off' : 'on', TXT.sound);
  const edSwitch = (e, a = 'ed') => `<div class="seg" role="radiogroup">${['xmas', 'cny'].map((x) => `<button data-a="${a}" data-v="${x}" role="radio" aria-label="${esc(TXT[x])}" aria-checked="${x === e}" class="${x === e ? 'on' : ''}">${ic(x === 'xmas' ? 'tree' : 'lantern')}<span>${esc(TXT[x])}</span></button>`).join('')}</div>`;
  const roundLed = (V) => (V.round ? `<div class="led rnd"><span>${esc(TXT.mini)}</span><b>${V.round}</b><span>${esc(TXT.of)} ${V.rounds}</span></div>` : '');
  const place = (V, id = V.me) => { const f = bySeat(V, id).floor; return V.players.every((p) => p.floor === f) ? '' : ORD[V.players.filter((p) => p.floor > f).length]; };
  const standing = (V) => { // what my floor means for the last race
    const me = bySeat(V, V.me), o = V.players.filter((p) => p.id !== V.me).sort((a, b) => b.floor - a.floor)[0], d = me.floor - o.floor;
    return `${fill(TXT.nowOnly, { f: me.floor })}. ${d > 0 ? fill(TXT.lead, { k: d }) : d === 0 ? TXT.leadTie : fill(V.players.filter((p) => p.floor === o.floor).length > 1 ? TXT.behindAll : TXT.behind, { k: -d, n: o.name })}`; };

  // name tags that follow the 3D toys
  function tags(ids, html, cls = '') {
    const box = node(`<div class="tags ${cls}"></div>`); cur.prepend(box); const el = {};
    const sync = (list) => { list.forEach((id) => { if (!el[id]) { el[id] = node(`<div class="tag">${html(id)}</div>`); box.appendChild(el[id]); } }); Object.keys(el).forEach((id) => { if (!list.includes(id)) { el[id].remove(); delete el[id]; } }); };
    sync(ids);
    run.frame(() => { for (const id of Object.keys(el)) { let p = null; try { p = scene.project('player', id); } catch (e) { p = null; } const ok = p && p.visible !== false && isFinite(p.x) && isFinite(p.y); el[id].style.opacity = ok ? 1 : 0; if (ok) el[id].style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; } });
    return { sync, el };
  }

  // ---------- lift doors: a wipe between a card and its game. Pure CSS, 0.36 s from first to last frame, so a busy phone can never leave them shut ----------
  let doorT = 0;
  function wipe() { clearTimeout(doorT); doors.className = 'doors'; void doors.offsetWidth; doors.className = 'doors go'; sfx('doorsClose'); doorT = setTimeout(() => { doors.className = 'doors'; }, 420); }

  // ---------- no blank stage, ever: while the 3D view is still being built, the neighbours hop about behind the words ----------
  let living = null;
  function alive() { // the CSS waits 0.3 s before it shows, so a quick phone never sees it
    if (living || veilUp || !client.V) return; const ps = client.V.players;
    living = node(`<div id="alive" data-ed="${edition}" aria-hidden="true"><i class="ar"></i><div class="ap n${ps.length}">${ps.map((p, i) => `<span style="--i:${i}"><i>${face(p.char)}</i></span>`).join('')}</div><i class="aw"></i></div>`); gameRoot.before(living); // under the mini-game's own words
  }
  function aliveWatch() { // drawn and open: stats() names the view on the canvas, calls count what is really painted
    if (!client.V) { if (living) { living.remove(); living = null; } return; } let x = null; try { x = scene.stats(); } catch (e) { x = null; } if (!x || x.offline) return;
    const blank = x.calls <= 4; if (blank && !living) alive(); else if (living && !blank) { const el = living; living = null; el.classList.add('bye'); setTimeout(() => el.remove(), 240); }
  }

  // ====================================================================================================
  // TITLE
  // ====================================================================================================
  const profile = () => ({ name: mem.name || CHARS[mem.char].name.slice(0, 12), char: mem.char });
  const withMe = (then) => { if (mem.set) then(); else pickMe(then); }; // asks once, then remembers
  let booted = false;
  function title() {
    const r = begin('title'); key = null; closeDialog(); setBanner(''); keepAwake(false); setEdition(mem.ed); if (!booted) { booted = true; raiseVeil(CHAR_IDS.slice(0, 5), TXT.boot); }
    if (veilUp) r.later(60, () => show('title', {}, true)); else show('title', {}, true); music('title');
    mount('title', `<header class="bar"><button class="chip me" data-a="me" aria-label="${esc(TXT.change)}">${head({ char: mem.char })}<b>${esc(mem.name || CHARS[mem.char].name)}</b>${ic('pen', 'mini')}</button><i class="sp"></i>${small('help', 'help', TXT.help)}${soundB()}</header>
      <h1 class="logo" aria-label="${esc(TITLE)}">${logo()}</h1><p class="tagl">${(TAGLINE.match(/[^.!]+[.!]?/g) || []).map((x) => `<span>${esc(x.trim())}</span>`).join('')}</p><i class="gap"></i>
      <div class="dock">${edSwitch(mem.ed)}<i class="koel sit" aria-hidden="true">${KOEL}</i>${btn('play', TXT.play, 'xl mango', lamp('up'))}${CAGED ? `<p class="caged">${ic('group')}<span>${esc(TXT.caged)}</span></p>` : `<div class="row">${btn('host', TXT.host, 'mint')}${btn('join', TXT.join, 'sky')}</div>`}</div>`);
    r.acts = {
      me: () => pickMe(title), help, ed: (e) => { mem.ed = e; save(); setEdition(e); $$('.seg button').forEach((b) => { b.classList.toggle('on', b.dataset.v === e); b.setAttribute('aria-checked', String(b.dataset.v === e)); }); sfx('ding'); },
      play: () => withMe(r.once(() => { sfx('koel', { k: 1, v: 0.8 }); raiseVeil([mem.char, ...CHAR_IDS.filter((c) => c !== mem.char).slice(0, 4)]); setTimeout(() => { try { client.solo({ ...profile(), edition: mem.ed, bots: 3 }); } catch (e) { console.error(e); dropVeil(); r.going = false; toast(`<b>${esc(TXT.noStart)}</b>`, 5000); } }, 220); })),
      host: () => withMe(host), join: () => withMe(() => (invited ? join(invited) : joinScreen())),
    };
  }
  function help() {
    openDialog('help', `<div class="panel cream"><h2 class="big" data-fit="1">${esc(TXT.help)}</h2><ol>${[1, 2, 3].map((i) => `<li><span class="shot c${i}">${HELP_ART[i - 1]}</span><p>${esc(fill(TXT['help' + i], { t: 7 }))}</p></li>`).join('')}</ol>${btn('close', TXT.gotIt, 'mango')}</div>`, { close() {} });
  }
  // Who are you: a boxed toy you can flip through (arrows, a swipe, or the shelf below). In a room only the character can change, and nobody can take someone else's.
  function pickMe(then, room) {
    let c = room ? room.char : mem.char; const taken = room ? room.taken : [], N = CHAR_IDS.length;
    const el = openDialog('pick', `<div class="panel steel"><h2 class="big" data-fit="1">${esc(room ? TXT.change : TXT.who)}</h2>
      <div class="shelfbox"><button class="icb nav" data-a="prev" data-s="pop" aria-label="${esc(TXT.prev)}">${ic('back')}</button><div class="toybox"></div><button class="icb nav fwd" data-a="next" data-s="pop" aria-label="${esc(TXT.next)}">${ic('back')}</button></div>
      <div class="pad">${CHAR_IDS.map((x) => `<button class="fb" data-a="char" data-v="${x}" data-s="pop" ${taken.includes(x) ? 'disabled' : ''} aria-label="${esc(CHARS[x].name)}">${head({ char: x })}${taken.includes(x) ? `<em>${esc(TXT.taken)}</em>` : ''}</button>`).join('')}</div>
      ${room ? '' : `<label class="field"><span class="vh">${esc(TXT.name)}</span><input type="text" maxlength="12" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" value="${esc(mem.name)}"></label>`}${btn('ok', room ? TXT.done : TXT.okMe, 'mango')}</div>`, {
      char: (x) => { const d = Math.sign(CHAR_IDS.indexOf(x) - CHAR_IDS.indexOf(c)); if (x === c) return; c = x; draw(d); }, prev: () => turn(-1), next: () => turn(1), close() {},
      ok: () => { const i = $('input', el); if (i) { mem.name = i.value.replace(/[<>&"']/g, '').trim().slice(0, 12); i.blur(); } mem.char = c; mem.set = true; save(); closeDialog(); if (room) guard(() => client.setChar(c)); then(); },
    });
    const turn = (d) => { let i = CHAR_IDS.indexOf(c); for (let k = 0; k < N; k++) { i = (i + d + N) % N; if (!taken.includes(CHAR_IDS[i])) break; } c = CHAR_IDS[i]; draw(d); };
    const inp = $('input', el), box = $('.toybox', el);
    const draw = (d) => {
      const C = CHARS[c]; box.style.setProperty('--a', C.accent); box.style.setProperty('--b', C.color);
      box.innerHTML = `<i class="hang"></i><div class="lab"><span>${esc(TXT.series)}</span><b>${esc(fill(TXT.no3, { k: CHAR_IDS.indexOf(c) + 1 }))} <small>${esc(TXT.of8)}</small></b></div><div class="toywin"><i class="rays"></i><i class="stand"></i><div class="toy1 ${d ? (d > 0 ? 'inR' : 'inL') : ''}">${bust(c)}</div><i class="gloss"></i></div><div class="tagb"><b class="big" data-fit="1">${esc(C.name)}</b><p>${esc(C.tag)}</p></div>`;
      if (inp) inp.placeholder = C.name; $$('.fb', el).forEach((b) => { b.classList.toggle('on', b.dataset.v === c); b.setAttribute('aria-pressed', String(b.dataset.v === c)); }); $$('[data-fit]', box).forEach(fit); if (d) { sfx('kick', { v: 0.5, rate: 1 + CHAR_IDS.indexOf(c) * 0.05 }); buzz(12); }
    };
    let x0 = null; box.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); const lift = (e) => { if (x0 == null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 28) { sfx('pop'); turn(d < 0 ? 1 : -1); } }; box.addEventListener('pointerup', lift); box.addEventListener('pointercancel', lift);
    if (inp) { inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); }); inp.addEventListener('blur', () => setTimeout(() => scrollTo(0, 0), 50)); } draw(0); dialog.redraw = () => draw(0); refit();
  }

  // ====================================================================================================
  // ROOMS
  // ====================================================================================================
  // The address keeps ?join=CODE while this phone is in a room, so a reload (or iPhone throwing the page away) comes straight back.
  const joinUrl = (code) => { try { const u = new URL(location.href); if (u.searchParams.get('join') !== code) { u.searchParams.set('join', code); history.replaceState(null, '', u.pathname + u.search); } } catch (e) { /* file: pages */ } };
  const cleanUrl = () => { try { const u = new URL(location.href); if (u.searchParams.has('join')) { u.searchParams.delete('join'); history.replaceState(null, '', u.pathname + u.search); } } catch (e) { /* file: pages */ } };
  function busy(text, code, cancel) {
    const r = begin('busy'); setEdition(mem.ed); show('lobby', {}); music('title');
    mount('busy', `<div class="mid"><div class="led code">${(code || '    ').split('').map((x, i) => `<b style="--i:${i}">${esc(x)}</b>`).join('')}</div><div class="say">${esc(text)}<i class="dots"><u></u><u></u><u></u></i></div></div><div class="dock">${btn('cancel', TXT.cancel, 'coral')}</div>`); r.acts = { cancel };
    return r;
  }
  function notice(head1, text, again, back = title, icon = 'wifi') {
    const r = begin('notice'); sfx('error'); show('title', {}); music('title');
    mount('notice', `<div class="mid"><div class="panel cream"><span class="stamp">${ic(icon)}</span>${big(head1, '', 2, 'h2')}<p>${esc(text)}</p></div></div><div class="dock">${again ? btn('again', TXT.retry, 'mango') : ''}${btn('back', TXT.back, again ? 'sky' : 'mango')}</div>`);
    r.acts = { again, back };
  }
  // Came too late: keep the code, say so, and knock again every few seconds. When the group goes back to the lobby, this phone walks in by itself.
  let quietly = false;
  function waitNext(what, code) {
    notice(TXT[what + 'T'], what === 'full' ? TXT.fullStay : TXT.started, () => join(code), () => { invited = ''; client.leave(); cleanUrl(); title(); }, 'door'); const r = run, end = Date.now() + 15 * 60000;
    $('.mid').insertAdjacentHTML('beforeend', `<div class="led code sm">${code.split('').map((x, i) => `<b style="--i:${i}">${esc(x)}</b>`).join('')}</div>`); refit();
    const knock = async () => { quietly = true; try { await client.join({ code, ...profile() }); } catch (e) { /* ask again later */ } r.later(6000, () => { if (!client.lobby && Date.now() < end) { client.leave(); knock(); } }); }; r.off.push(() => { quietly = false; }); r.later(5000, knock);
  }
  async function host() {
    const r = busy(TXT.opening, '', () => { client.leave(); title(); });
    try { await client.host({ ...profile(), edition: mem.ed }); } catch (e) { if (!r.dead) notice(TXT.oops, client.errText(e), host); }
  }
  // Which room this tab was in. After a reload the host may still count the old connection for a while, so keep knocking.
  const was = (code) => { try { if (code !== undefined) { if (code) sessionStorage.setItem('htl.room', code); else sessionStorage.removeItem('htl.room'); } return sessionStorage.getItem('htl.room'); } catch (e) { return null; } };
  let knocks = 0, joining = '', invited = '';
  async function join(code, again) {
    if (!again) knocks = 0; joining = code;
    const r = busy(again ? TXT.lost : fill(TXT.finding, { c: code }), code, () => { invited = ''; was(''); client.leave(); cleanUrl(); title(); });
    try { await client.join({ code, ...profile() }); joinUrl(code); } catch (e) { if (!r.dead) { client.leave(); if (was() === code && knocks < 12) { knocks++; r.later(2500, () => join(code, true)); return; } /* we were in that room a moment ago: the first knock after a reload can fail */ notice(TXT.oops, client.errText(e), () => join(code), () => { invited = ''; cleanUrl(); title(); }); } }
  }
  function joinScreen() { // a lift panel with letters: no keyboard to fight with
    const r = begin('join'); show('title', {}); music('title'); let code = '';
    mount('join', `<header class="bar">${small('back', 'back', TXT.back)}<i class="sp"></i>${soundB()}</header><div class="mid">${big(TXT.typeCode, '', 2, 'h2')}<div class="led code">${'    '.split('').map((_, i) => `<b style="--i:${i}"></b>`).join('')}</div></div><div class="panel steel keys">${KEYS.split('').map((k) => `<button class="fb k" data-a="key" data-v="${k}" data-s="type">${k}</button>`).join('')}<button class="fb k del" data-a="del" data-s="type" aria-label="Delete">${ic('del')}</button></div>`);
    const draw = () => $$('.code b').forEach((b, i) => { b.textContent = code[i] || ''; b.classList.toggle('cur', i === code.length); });
    const add = (k) => { if (code.length >= 4) return; code += k; draw(); if (code.length === 4) r.later(260, () => join(code)); }, del = () => { code = code.slice(0, -1); draw(); };
    r.acts = { back: title, key: add, del };
    const kd = (e) => { const k = e.key.toUpperCase(); if (dialog) return; if (k === 'BACKSPACE') del(); else if (KEYS.includes(k) && k.length === 1) { sfx('type'); add(k); } }; addEventListener('keydown', kd); r.off.push(() => removeEventListener('keydown', kd)); draw();
  }
  const link = () => { let b = location.origin + location.pathname; if (q.get('net')) b += '?net=' + q.get('net') + '&join='; else b += '?join='; return b + (client.lobby || {}).code; };
  async function share() {
    const url = link(); try { if (navigator.share) { await navigator.share({ title: TITLE, text: TXT.shareMsg, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { const t = node(`<textarea style="position:fixed;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text">${esc(url)}</textarea>`); document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (x) { ok = false; } t.remove(); }
    toast(ok ? `${ic('tick')}<b>${esc(TXT.copied)}</b>` : `<b class="url">${esc(url)}</b>`, ok ? 2200 : 6000);
  }
  function lobby(L) {
    const mine = client.mode === 'host', r = begin('lobby'); key = null; closeDialog(); setEdition(L.edition); music('title'); keepAwake(true); let seen = [], tg = null;
    const seats = (X) => X.players.map((p, i) => ({ id: p.id, name: p.name, char: p.char, seat: i, floor: 1, jam: false, bot: null }));
    guard(() => scene.setPlayers(seats(L), client.me)); show('lobby', {}, true); whenDrawn(r, 'lobby', () => { cur.classList.add('named'); refit(); });
    mount('lobby', `<header class="bar">${small('leave', 'door', TXT.leave)}<i class="sp"></i>${mine ? edSwitch(L.edition) : ''}<i class="sp"></i>${soundB()}</header>
      <div class="room"><span class="lbl">${esc(TXT.code)}</span><div class="led code">${L.code.split('').map((x, i) => `<b style="--i:${i}">${esc(x)}</b>`).join('')}</div>${btn('share', TXT.share, 'sky sm', ic('share'))}</div>
      <i class="gap"></i><div class="dock"><div class="seats"></div><p class="say quip"></p><div class="go"></div></div>`);
    tg = tags(seats(L).map((p) => p.id), (id) => { const p = client.lobby.players.find((x) => x.id === id) || {}; return `<b class="${id === client.me ? 'mine' : ''}" style="--a:${accent(p.char)}">${esc(id === client.me ? TXT.you : p.name)}</b>`; }, 'names');
    const draw = (X, first) => {
      setEdition(X.edition); const ps = X.players, ids = ps.map((p) => p.id);
      put($('.seats'), Array.from({ length: 8 }, (_, i) => { const p = ps[i]; if (!p) return `<span class="seat free"><i class="hole">${ic('bot')}</i></span>`; const m = p.id === client.me; return `<${m ? 'button data-a="change"' : 'span'} class="seat ${m ? 'mine' : ''}">${head(p, seen.includes(p.id) || first ? '' : 'hop', p.host ? `<i class="bdg">${ic('crown')}</i>` : '')}<b>${esc(m ? TXT.you : p.name)}</b>${m ? ic('pen', 'mini') : ''}</${m ? 'button' : 'span'}>`; }).join(''));
      if (!first && ids.some((id) => !seen.includes(id))) { sfx('pop'); sfx('ding'); } seen = ids;
      const h = ps.find((p) => p.host); put($('.go'), mine ? btn('start', ps.length < 4 ? TXT.startBots : TXT.start, 'xl mango', lamp('up')) : `<div class="hold">${head(h || ps[0])}<b>${esc(fill(TXT.waitHost, { n: (h && h.name) || TXT.theHost }))}</b><i class="dots"><u></u><u></u><u></u></i></div>`);
      if (mine) $$('.bar .seg button').forEach((b) => b.classList.toggle('on', b.dataset.v === X.edition)); refit();
    };
    // the lines for this party first, then the usual ones, a new one every 6 seconds
    let quip = L.code.charCodeAt(0) + L.code.charCodeAt(1); const nextQuip = () => { const X = client.lobby || L, el = $('.quip'), own = LINES['lobby_' + X.edition] || [], all = own.concat(LINES.lobby || []); if (el && all.length) { el.textContent = all[quip++ % all.length]; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); } r.later(6000, nextQuip); }; nextQuip();
    r.lobby = (X) => { guard(() => scene.setPlayers(seats(X), client.me)); tg.sync(X.players.map((p) => p.id)); draw(X); }; draw(L, true);
    r.acts = {
      share, ed: (e) => { mem.ed = e; save(); client.setEdition(e); }, start: r.once(() => { raiseVeil(client.lobby.players.map((p) => p.char)); setTimeout(() => guard(() => client.start({ seats: 4 })), 220); }),
      change: () => { const X = client.lobby, me = X.players.find((p) => p.id === client.me); pickMe(() => {}, { char: me.char, taken: X.players.filter((p) => p.id !== client.me).map((p) => p.char) }); },
    };
  }

  // ---------- leaving, losing the connection ----------
  function goHome() { invited = ''; closeDialog(); client.leave(); stopGame(); was(''); cleanUrl(); title(); }
  function askLeave() {
    const inGame = !!client.V && client.V.phase !== 'podium', text = client.mode === 'host' ? TXT.leaveHost : client.mode === 'solo' ? TXT.leaveSolo : inGame ? TXT.leaveBot : TXT.leaveRoom;
    openDialog('ask', `<div class="panel cream">${big(TXT.leaveQ, '', 2, 'h2')}<p>${esc(text)}</p><div class="row">${btn('home', TXT.leave, 'coral')}${btn('close', TXT.stay, 'mint')}</div></div>`, { close() {}, home: goHome });
  }
  client.on('net', (what) => {
    if (what === 'lost') { if (client.V || run.name === 'lobby') setBanner(`${ic('wifi')}<b>${esc(TXT.lost)}</b><i class="dots"><u></u><u></u><u></u></i>`); return; }
    setBanner(''); if (what === 'back') { toast(`${ic('tick')}<b>${esc(TXT.found)}</b>`); return; }
    if (quietly && (what === 'started' || what === 'full')) { client.leave(); return; } // still playing: the waiting screen asks again by itself
    stopGame(); closeDialog(); key = null;
    if ((what === 'started' || what === 'full') && was() === joining && knocks < 12) { knocks++; const c = joining; client.leave(); const r = busy(TXT.lost, c, goHome); r.later(3500, () => join(c, true)); return; }
    if (what === 'gone') { const c = (client.lobby && client.lobby.code) || joining; client.leave(); notice(TXT.goneT, TXT.gone, c ? () => join(c) : null); } else if ((what === 'started' || what === 'full') && joining) { client.leave(); was(''); waitNext(what, joining); } else { client.leave(); was(''); cleanUrl(); notice(TXT[what + 'T'] || TXT.oops, TXT[what] || client.errText({}), null, title, 'door'); }
  });
  client.on('lobby', (L) => { if (client.mode === 'guest') { was(L.code); joinUrl(L.code); } if (client.V) return; if (run.name === 'lobby' && run.lobby) run.lobby(L); else { stopGame(); lobby(L); } });
  client.on('live', (m) => { if (mg) guard(() => mg.live(m)); });

  // keeps the screen on during a match, where the phone allows it
  let lock = null, wantLock = false;
  async function keepAwake(on) { wantLock = on; try { if (on && !lock && navigator.wakeLock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wantLock) keepAwake(true); });

  // ====================================================================================================
  // THE MATCH. enter() draws any phase from V alone, so a phone that joins or wakes up halfway is right too.
  // ====================================================================================================
  const PHASE = {};
  let key = null, mg = null, mgCtx = null, pace = 1, climbing = null;
  const GRACE = TIME.grace; // flow.js keeps this long after a skill game for late scores
  const left = (V) => V.deadline - client.now();
  const people = (V, moves) => V.players.map((p) => { const m = moves && moves.find((x) => x.pid === p.id); return m ? { ...p, floor: m.from } : p; });
  const setPeople = (V, moves) => guard(() => scene.setPlayers(people(V, moves), V.me));
  function stopGame() { if (mg) { const m = mg; mg = null; mgCtx = null; guard(() => m.stop()); } gameRoot.innerHTML = ''; }

  const onState = (V, ev = []) => {
    for (const e of ev) if (e.pid !== V.me) { if (e.e === 'left') toast(`${head(bySeat(V, e.pid))}<b>${esc(line(V, 'left', { n: nm(V, e.pid) }))}</b>`); if (e.e === 'back') toast(`${head(bySeat(V, e.pid))}<b>${esc(fill(TXT.isBack, { n: nm(V, e.pid) }))}</b>`); }
    const k = V.phase + ':' + V.pn;
    if (k !== key || !run.phase) {
      const first = key === null; key = k; stopGame(); if (dialog && !dialog.el.classList.contains('ask')) closeDialog();
      const r = begin(V.phase); r.phase = V.phase; r.V = V; setEdition(V.edition); keepAwake(V.phase !== 'podium'); setBanner(''); if (V.phase !== 'opening') dropVeil();
      const start = { opening: 'opening', intro: 'round', play: 'play', results: 'results', prank: 'prank', lift: 'lift', reveal: 'doors', finaleIntro: 'finaleIntro', finale: 'finale', podium: 'podium' }[V.phase], fresh = ev.some((e) => e.e === start);
      if (fresh && (V.phase === 'play' || V.phase === 'finale')) wipe(); // through the doors, into the game
      try { PHASE[V.phase](V, r, fresh, first); } catch (e) { console.error(e); }
    } else { run.V = V; if (run.update) { try { run.update(V, ev); } catch (e) { console.error(e); } } }
  };
  client.on('state', onState);

  // ---------- shared pieces ----------
  const bar = (V, mid = '', right = '') => `<header class="bar">${small('leave', 'door', TXT.leave)}<div class="midbar">${mid}</div>${right}</header>`;
  const clock = (cls = '') => `<div class="led clock ${cls}"><b></b></div>`;
  function runClock(r, end, { tick = true, koel = false } = {}) { // end() -> host time it runs out, or null to hide
    const el = $('.clock'), b = el && $('b', el); if (!b) return; let shown = null;
    r.frame(() => { const t = end(); if (t == null) { if (shown !== '') { shown = ''; el.classList.add('off'); } return; } const s = Math.max(0, Math.ceil((t - client.now()) / 1000 - 0.05)); if (s === shown) return; const was = shown; shown = s; el.classList.remove('off'); b.textContent = s; el.classList.toggle('warm', s <= 10 && s > 5); el.classList.toggle('hot', s <= 5); if (tick && s <= 5 && s > 0 && was !== null && was !== '') { sfx('tick', { rate: 1 + (5 - s) * 0.06, v: koel ? 0.6 : 1 }); if (koel && s % 2) { let k = $('.koel', el); if (!k) { el.insertAdjacentHTML('beforeend', `<i class="koel" aria-hidden="true">${KOEL}</i>`); k = $('.koel', el); } k.classList.remove('ko9'); void k.offsetWidth; k.classList.add('ko9'); sfx('koel', { k: 7 - s, v: 0.7 + (5 - s) * 0.1 }); } } });
  }
  const ready = (V, id) => !!V.ready[id];
  const meHead = (V) => head(bySeat(V, V.me), 'me');
  const upBadge = (m, cls = '') => `<em class="up ${m.jam ? 'jam' : ''} ${m.to > m.from ? '' : 'max'} ${cls}">${m.to > m.from ? '+' + (m.to - m.from) : esc(TXT.topBadge)}</em>`; // already on the top floor: nothing to add
  const maxed = (m) => !!m && m.to === m.from && m.from >= ROOF - 1 && m.by !== 'stuck';

  // ---------- the race strip: the block from level 1 to the roof, every head at its level ----------
  function race(V, { moves = null, gain = 0, cls = '' } = {}) {
    const ps = people(V, moves), me = bySeat({ players: ps }, V.me);
    return `<div class="race n${ps.length} ${cls}" role="img" aria-label="${esc(standing(V))}"><div class="blk"><i class="flag">${FLAG}</i><i class="shaft1"></i>${[5, 10, 15].map((f) => `<b class="lv" style="--f:${f}">${f}</b>`).join('')}<b class="lv top" style="--f:20">${ROOF}</b>
      ${gain && me.floor < ROOF - 1 ? `<i class="ghost" style="--f:${Math.min(ROOF - 1, me.floor + gain)}"><u></u><b>+${Math.min(gain, ROOF - 1 - me.floor)}</b></i>` : ''}${ps.map((p) => `<span class="rh ${p.id === V.me ? 'me' : ''}" data-id="${esc(p.id)}" data-f="${p.floor}" style="--f:${p.floor}">${head(p, '', p.jam ? `<i class="bdg jam">${ic('finger')}</i>` : p.id === V.me ? `<i class="flr">${p.floor}</i>` : '')}<b class="rn">${esc(p.id === V.me ? TXT.you : p.name)}</b></span>`).join('')}</div></div>`;
  }
  // Heads that would overlap step aside. Runs when somebody moves or the strip changes size.
  function lineUp(el) {
    const blk = $('.blk', el); if (!blk) return; const H = blk.clientHeight, hs = $$('.rh', el); if (!H || !hs.length) return; const size = hs[0].offsetWidth || 30, cols = [];
    hs.slice().sort((a, b) => b.dataset.f - a.dataset.f || b.classList.contains('me') - a.classList.contains('me')).forEach((h) => { const y = (h.dataset.f - 1) / (ROOF - 1) * H; let c = 0; while (cols[c] && cols[c].some((q) => Math.abs(q - y) < size * 0.86)) c++; (cols[c] = cols[c] || []).push(y); h.style.setProperty('--c', c); h.style.setProperty('--f', h.dataset.f); h._y = y; }); hs.forEach((h) => h.classList.toggle('alone', !hs.some((x) => x !== h && Math.abs(x._y - h._y) < size * 0.86))); // a head with nobody beside it has room for a name
   
  }
  function raceOn(r) { let H = 0; r.frame(() => { const el = $('.race'), h = el ? el.clientHeight : 0; if (h && h !== H) { H = h; lineUp(el); } }); }
  function raceGo(r, moves, delay = 350, step = 230) { // one level at a time, so you can count them
    raceOn(r); (moves || []).forEach((m) => { const h = $$('.race .rh').find((x) => x.dataset.id === m.pid); const n = Math.abs(m.to - m.from), d = m.to < m.from ? -1 : 1;
      if (!h) { if (m.pid === client.me) for (let i = 1; i <= n; i++) r.later(delay + i * step, () => sfx('climb', { v: 0.8, rate: 1 + i * 0.07 })); return; }
      if (m.by === 'stuck') { r.later(delay, () => h.classList.add('stuck')); return; }
      for (let i = 1; i <= n; i++) r.later(delay + i * step, () => { h.dataset.f = m.from + d * i; const b = $('.flr', h); if (b) b.textContent = h.dataset.f; const el = $('.race'); if (el) lineUp(el); h.classList.remove('hop1'); void h.offsetWidth; h.classList.add('hop1'); if (m.pid === client.me) sfx(d > 0 ? 'climb' : 'fall', { v: d > 0 ? 0.8 : 0.4, rate: 1 + i * 0.07 }); }); });
  }

  // ---------- Lift B: where it is on the screen, what it says ----------
  const spot = (kind) => { let p = null; try { p = scene.project(kind); } catch (e) { p = null; } return p && p.w > 0 && isFinite(p.x) && isFinite(p.y) ? { ...p, x: p.cx == null ? p.x + p.w / 2 : p.cx, y: p.cy == null ? p.y + p.h / 2 : p.cy } : null; }; // middle point and size
  let host3d = null; // null: not known yet, then true or false for good
  const bubble = (cls = '') => `<div class="bub ${cls}" hidden><span class="lbh">${LIFTB}</span><p aria-live="polite"></p></div>`;
  const puppet = () => `<div class="puppet ${host3d === false ? '' : 'wait'}" aria-hidden="true">${LIFTB}</div>`;
  function findHost(r) { // keeps the drawn Lift B away when the 3D one is there, and pins things to its display
    const t0 = Date.now(); if (!has3d()) host3d = false;
    r.frame(() => {
      const d = spot('display'); if (d) host3d = true; else if (host3d === null && Date.now() - t0 > 900) host3d = false; cur.classList.toggle('no3d', host3d === false);
      const s = $('.slotm'); if (s && d && d.visible !== false) { const w = Math.max(d.w * 1.12, s.offsetWidth || 0), k = `translate(-50%,-50%) translate(${clamp(d.x, w / 2 + 8, innerWidth - w / 2 - 8).toFixed(0)}px,${d.y.toFixed(0)}px)`; if (s._k !== k) { s._k = k; s.classList.add('pin'); s.style.transform = k; } }
    });
  }
  function talk(r, text, { mood = 'flat', ms = 1300 } = {}) { // typed letter by letter, like somebody paid by the hour
    const b = $('.bub'); if (!b) return; const p = $('p', b), id = r.say = (r.say || 0) + 1; if (!text) { b.hidden = true; return; }
    b.hidden = false; b.className = b.className.replace(/ (in|long|xlong)\b/g, '') + (text.length > 44 ? ' xlong' : text.length > 26 ? ' long' : ''); void b.offsetWidth; b.classList.add('in'); p.innerHTML = '<u></u><s></s>'; const on = $('u', p), off = $('s', p), T = Math.max(180, Math.min(ms, text.length * 30) * Math.max(0.4, pace)), born = Date.now(); let n = -1; off.textContent = text; refit();
    cur.classList.add('talking'); guard(() => scene.fx('talk', { ms: T, mood }));
    r.frame(() => { if (r.say !== id || n >= text.length || !on.isConnected) return; const k = calm() ? text.length : Math.min(text.length, Math.ceil((Date.now() - born) / T * text.length)); if (k === n) return; n = k; on.textContent = text.slice(0, k); off.textContent = text.slice(k); if (n >= text.length) cur.classList.remove('talking'); });
  }
  const hush = (r) => { r.say = (r.say || 0) + 1; const b = $('.bub'); if (b) b.hidden = true; if (cur) cur.classList.remove('talking'); };

  // ---------- the gulp: Lift B's mouth closes over the screen, or spits it back out ----------
  function gulp(way, mid) {
    const m = spot('mouth'), x = m ? m.x : innerWidth / 2, y = m ? m.y : innerHeight * 0.55, w = m ? m.w : Math.min(innerWidth * 0.5, innerHeight * 0.34), h = m ? m.h : w * 1.2, f = clamp(pace, 0.35, 1);
    maw.style.cssText = `--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px;--w:${Math.max(40, w).toFixed(0)}px;--h:${Math.max(40, h).toFixed(0)}px;--big:${(Math.max(innerWidth / Math.max(40, w), innerHeight / Math.max(40, h)) * 2.6).toFixed(2)};--t:${(430 * f).toFixed(0)}ms`; clearTimeout(maw._t); maw.className = 'maw'; void maw.offsetWidth; maw.className = 'maw ' + way;
    maw._t = setTimeout(() => { if (way === 'in') { maw.className = 'maw full'; mid(); maw._t = setTimeout(() => { maw.className = 'maw off'; maw._t = setTimeout(() => { maw.className = 'maw'; }, 300); }, 90); } else maw.className = 'maw'; }, 430 * f);
  }

  // Runs a list of [start in ms at normal speed, function(late)] from any point in the middle: only the beat we are in and the ones after it.
  function script(r, spent, beats) {
    let now = -1; beats.forEach((b, i) => { if (b[0] <= spent) now = i; }); if (now >= 0) { const late = spent - beats[now][0]; beats[now][1](late < 250 ? 0 : late); }
    beats.slice(now + 1).forEach(([at, f]) => r.later((at - spent) * pace, () => f(0)));
  }
  const clearRun = (r) => { r.timers.splice(0).forEach(clearTimeout); r.frames.length = 0; r.acts = {}; r.auto = null; };

  // moves the toys on the tower, then tells the scene where everybody stands now
  function climb(V, r, moves) {
    setPeople(V, moves); show('tower', {}); let p; try { p = scene.fx('climb', { moves }); } catch (e) { p = null; }
    const done = Promise.race([Promise.resolve(p).catch(() => {}), wait(4200)]); climbing = done; done.then(() => { if (climbing === done) { climbing = null; if (client.V) setPeople(client.V); } }); return done;
  }
  const settle = (V) => { if (!climbing) setPeople(V); };

  // ====================================================================================================
  // 0. THE OPENING: the party on the roof, the drop to level 1, who is here, and Lift B explains the whole game in three pictures
  // ====================================================================================================
  const heads3 = (V) => { const o = V.players.filter((p) => p.id !== V.me).slice(0, 2); return [bySeat(V, V.me), ...o]; };
  const STAIR = (extra = '') => svg(320, 200, `<path d="M4 196V166H62V136H120V106H178V76H236V46H316V196Z" fill="#b9a5ff" ${pen(7)}/><path d="M4 180H62M62 150H120M120 120H178M178 90H236" stroke="#8a72e0" stroke-width="6"/>${extra}`);
  const STEP = [
    (V) => `<div class="pic pa"><div class="toks">${['mrt', 'chapteh', 'fart'].map((g, i) => `<i class="tok" style="--i:${i};background:${HUE[g]}">${emblem(g, V.edition)}</i>`).join('')}</div><div class="pic p2"><i class="flr1"></i><i class="flr1"></i><i class="flr1"></i><i class="flr1"></i><i class="well1"></i><span class="car1">${head(bySeat(V, V.me))}<i class="crn">${ic('crown')}</i></span><b class="big plus">+3</b></div></div>`,
    (V) => `<div class="pic p3 pb">${STAIR()}${heads3(V).map((p, i) => `<span class="wait1" style="--i:${i}">${head(p, '', `<i class="flr">${[13, 7, 4][i]}</i>`)}</span>`).join('')}<i class="top1">${FLAG}</i></div>`,
    (V) => `<div class="pic p3">${STAIR(`<path d="M206 20C236 34 280 34 314 14" fill="none" ${pen(5)}/><g ${pen(3)}><circle cx="226" cy="31" r="7" fill="#ff6b57"/><circle cx="250" cy="35" r="7" fill="#ffe14d"/><circle cx="294" cy="28" r="7" fill="#38d6a8"/></g>`)}${heads3(V).map((p, i) => `<span class="run1" style="--i:${i}">${head(p)}</span>`).join('')}<i class="top1">${FLAG}</i></div>`,
  ];
  PHASE.opening = (V, r, fresh) => {
    const n = V.players.length, k = left(V) / TIME.opening; if (fresh) pace = k > 0.9 ? 1 : clamp(k, 0.05, 1); setPeople(V);
    const cap = [TXT.cap1, TXT.cap2, TXT.cap3], OP = TIME.opening, gap = 280, meet = 3200 + 2700, wake = meet + 1500 + n * gap, rule = wake + 3900, each = (OP - rule) / 3; // the toys land at 300 + i * 280 ms in the 3D lineup, Lift B yawns until 1550 ms
    mount('opening', `${bar(V, '', soundB())}<div class="act"></div><div class="skipb"><div class="hs n${n}">${V.players.map((p) => head(p, '', `<i class="ok">${ic('tick')}</i>`)).join('')}</div>${btn('ready', TXT.skip, 'sky sm', '', 'data-s=""')}</div>`);
    const act = (cls, html) => { const old = $('.act:not(.bye)'), a = node(`<div class="act ${cls}">${html}</div>`); if (old) { old.classList.add('bye'); setTimeout(() => old.remove(), 220); old.after(a); } else cur.append(a); refit(); return a; };
    const view1 = (beat) => show('opening', { beat });
    const step = (i) => (late) => { // a comic strip that fills up: the pictures stay, so everybody reads at their own speed
      if (late > 0 || !$('.act.host')) hostAct(); view1('host'); hush(r); guard(() => scene.fx('talk', { ms: 900, mood: ['flat', 'smug', 'happy'][i] })); const a = $('.act.host:not(.bye)'), box = $('.lesson', a); a.classList.add('teach'); if (!$('.comic', box)) box.innerHTML = '<div class="comic"></div>'; const c = $('.comic', box);
      for (let j = c.children.length; j <= i; j++) c.insertAdjacentHTML('beforeend', `<div class="pan c${j + 1} ${j < i ? 'still' : ''}">${STEP[j](V)}<b class="big cp" data-fit="2">${esc(cap[j])}</b><b class="num">${j + 1}</b></div>`);
      refit(); sfx('reveal', { v: 0.6 }); sfx('slam', { v: 0.7, rate: 1 + i * 0.1 });
      if (i === 0) { [0, 1, 2].forEach((j) => r.later((420 + j * 330) * pace, () => sfx('climb', { rate: 1 + j * 0.12 }))); r.later(1450 * pace, () => sfx('ding')); } if (i === 2) { r.later(1500 * pace, () => sfx('fireworks', { v: 0.5 })); r.play(300, () => client.send({ t: 'ready' })); }
    };
    const hostAct = () => { act('host', `${bubble()}<div class="plate"><b>${esc(TXT.hostName)}</b><span>${esc(TXT.hostJob)}</span></div>${puppet()}<div class="lesson"></div>`); findHost(r); };
    const spent = clamp(OP * pace - left(V), 0, OP * pace) / pace, HOLD = 1500; // HOLD: how long the title stays once the party can be seen
    const roofBeat = () => { // the roof. The painting is there at once; the 3D party takes over behind the title when it is ready
      music('podium'); act('roof', `<div class="led lvl"><span>${esc(TXT.level)}</span><b>${ROOF}</b></div><h1 class="shout">${TXT.roof.map((w, i) => `<b class="big" style="--i:${i}">${esc(w)}</b>`).join('')}</h1>`);
      [250, 700, 1250].forEach((ms, i) => r.later(ms * pace, () => sfx('slam', { v: 0.8, rate: 1 + i * 0.12 }))); r.later(1250 * pace, () => { sfx('crowdCheer', { v: 0.6 }); confetti(true); }); r.later(1900 * pace, () => sfx('ding')); };
    const beats = [
      [3200, (late) => { // the drop: 20 levels in two seconds
        view1('drop'); music('tense'); const N = ROOF, d3 = !veilUp, a = act('drop' + (d3 ? ' d3' : ''), `<div class="rush"></div><div class="led lvl"><span>${esc(TXT.level)}</span><b>${N}</b></div><div class="fallb">${Array.from({ length: N }, (_, i) => `<b class="big f${(N - i) % 4}">${N - i}</b>`).join('')}</div><div class="here"><span class="big">${esc(TXT.here)}</span></div>`), col = $('.fallb', a), dur = 1950 * pace, born = Date.now() - late * pace; let at = -1, end = false; if (!late) sfx('liftUp', { rate: 0.7 });
        r.frame(() => { if (end || !col.isConnected) return; const t = clamp((Date.now() - born) / dur), e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2.4 / 2, y = e * (N - 1); col.style.transform = `translateY(${(-y * 100 / N).toFixed(3)}%)`; const i = Math.round(y); if (i !== at) { at = i; $('.lvl b', a).textContent = N - i; sfx('tick', { v: 0.6, rate: 1.7 - i * 0.05 }); } if (t >= 1) { end = true; a.classList.add('landed'); sfx('slam'); sfx('ding'); buzz(40); root.classList.add('quake'); setTimeout(() => root.classList.remove('quake'), 420); } }); }],
      [meet, (late) => { // everyone downstairs: the toys land in the middle, their name plates land along the bottom, and one arrow says which toy is mine
        view1('lineup'); music('tower'); const a = act('cast', `<h2 class="big guests" data-fit="2">${esc(client.mode === 'solo' ? fill(TXT.whoSolo, { n: n - 1 }) : TXT.whoRoom)}</h2><i class="gap"></i><div class="pinme"><b>${esc(TXT.you)}</b></div><div class="roll n${n}">${V.players.map((p, i) => `<div class="nm1 ${p.id === V.me ? 'me' : ''}" style="--a:${accent(p.char)};--d:${((300 + i * gap - late) * pace).toFixed(0)}ms">${head(p)}<b data-short="${esc(p.name)}">${esc(p.name)}</b></div>`).join('')}</div>`), pin = $('.pinme', a), mineAt = Date.now() + (650 + V.players.findIndex((p) => p.id === V.me) * gap - late) * pace;
        r.frame(() => { if (!pin.isConnected) return; let q = null; if (Date.now() > mineAt && !veilUp) try { q = scene.project('player', V.me); } catch (e) { q = null; } const ok = q && q.visible !== false && isFinite(q.x); pin.style.opacity = ok ? 1 : 0; if (ok) pin.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; });
        V.players.forEach((p, i) => { const at = 300 + i * gap - late; if (at > -100) r.later((at + 110) * pace, () => { sfx('slam', { v: 0.75, rate: 0.9 + i * 0.07 }); sfx('pop', { rate: 1 + i * 0.1 }); if (p.id === V.me) buzz(30); }); }); }],
      [wake, () => { view1('host'); hostAct(); sfx('buttonMash', { v: 0.4 }); r.later(550 * pace, () => sfx('ding')); r.later(1450 * pace, () => talk(r, hostLine(V, 'wake', null, 36), { mood: 'flat', ms: 450 })); }],
      [rule, step(0)], [rule + each, step(1)], [rule + each * 2, step(2)],
    ];
    // A slow phone needs a moment to build the rooftop. The show waits for it (3 s at most) and the later beats move a little closer together.
    const goOn = (from) => { const d = Math.max(0, from - 3200), k2 = (OP - 3200 - d) / (OP - 3200), s0 = clamp(OP * pace - left(V), 0, OP * pace) / pace; script(r, s0, beats.map(([t, f]) => [3200 + d + (t - 3200) * k2, f])); };
    if (!veilUp && onCanvas() !== 'opening') raiseVeil(V.players.map((p) => p.char));
    if (spent < 2600) {
      roofBeat(); let went = false; const go1 = (at) => { if (!went) { went = true; goOn(at); } }; r.later(50, () => { view1('roof'); }); r.later((6200 - spent) * pace, () => go1(6200));
      whenDrawn(r, 'opening', () => { go1(Math.max(3200, clamp(OP * pace - left(V), 0, OP * pace) / pace + HOLD)); });
    } else goOn(3200);
    let cut = false; const paint = (W) => { $$('.skipb .hd').forEach((h) => { const on = ready(W, h.dataset.p) && (!bySeat(W, h.dataset.p).bot || ready(W, W.me)); h.classList.toggle('rdy', on); }); const b = $('.skipb .btn'), on = ready(W, W.me); b.disabled = on; b.classList.toggle('lit', on); put($('span', b), esc(on ? TXT.skipped : TXT.skip)); if (!cut && W.players.every((p) => ready(W, p.id))) cut = true; };
    r.update = paint; paint(V); r.acts = { ready: () => { if (client.send({ t: 'ready' }) !== false) { sfx('ready'); buzz(15); } } };
  };

  // ====================================================================================================
  // 1. HOME, before every mini-game: the race so far, Lift B, the slot machine, the twist
  // ====================================================================================================
  const stakes = (V, id = V.me) => { // from engine.js: climb() and results()
    const G = V.game, tw = G.twist, jam = !!bySeat(V, id).jam, up = (n, j) => { if (n > 1 && j) n = 1; else if (tw === 'express') n += 2; return n * (tw === 'double' ? 2 : 1); };
    const fart = G.type === 'fart', one = G.mode === 'one' && G.one === id, x = tw === 'express', base = G.mode === 'ffa' ? 3 : one ? 3 : 2, k = up(base), mine = up(base, jam);
    const text = fart ? fill(x ? TXT.stakeFartX : TXT.stakeFart, { a: up(1), b: up(3), k: up(2) }) : G.mode === 'ffa' ? fill(TXT.stake, { k }) : G.mode === 'teams' ? fill(TXT.stakeTeam, { k }) : !one ? fill(TXT.stakeSafe, { k }) : fill(x ? TXT.stakeOneX : TXT.stakeOne, { a: up(1), b: k });
    return { text, k, mine, jam: jam && mine < k ? fill(TXT.stakeJam, { k: mine }) : '' };
  };
  function hostBeat(V, r, spent, H, done) {
    const G = V.game, tw = G.twist, S = stakes(V), pool = Object.keys(EM).filter((g) => g !== 'dash' && g !== 'snow' && g !== G.type); let gone = false;
    const away = () => { if (gone) return; gone = true; r.say = (r.say || 0) + 1; r.timers.splice(0).forEach(clearTimeout); r.acts = {}; sfx('doorsOpen'); sfx('liftUp', { v: 0.5, rate: 1.3 }); cur.classList.add('eaten'); const go = () => { clearRun(r); done(); };
      if (host3d) r.fx('swallow', {}, 1100).then(go); else r.later(150 * pace, () => gulp('in', () => { if (!r.dead) go(); })); }; // the 3D lift swallows us by itself
    settle(V); show('host', { picked: null }, true); music('tower');
    const reel = Array.from({ length: 14 }, (_, i) => pool[(i * 5 + V.round * 3) % pool.length]).concat(G.type);
    mount('home', `${bar(V)}${bubble()}${has3d() ? '' : race(V)}${puppet()}<div class="slotm" hidden><div class="win1"><div class="reel">${reel.map((g) => `<i style="background:${HUE[g]}">${emblem(g, V.edition)}</i>`).join('')}</div></div></div><div class="call"></div><button class="hit" data-a="skip" data-s="" aria-label="${esc(TXT.skip)}"></button>`);
    findHost(r); raceOn(r); r.acts = { skip: away }; const call = $('.call');
    const spin = (late) => {
      const last = V.round === V.rounds, sl = $('.slotm'), rl = $('.reel'), dur = H.spin * pace, born = Date.now() - late * pace, N = reel.length - 1; call.innerHTML = ''; cur.classList.remove('twisted'); sl.hidden = false; let at = -1, hit = false;
      if (!late) { const t = last ? hostLine(V, 'last', null, 32) : hostLine(V, 'round', { k: V.round, t: V.rounds }, 58).replace(/(Also, )?(mini-game )?\d+ of \d+\.\s*/i, '').trim(); talk(r, t, { ms: 300 }); } // the stamp says the count, he only adds the remark
      guard(() => scene.fx('spin', { ms: Math.max(100, dur - late * pace) }));
      r.frame(() => { if (hit) return; const t = clamp((Date.now() - born) / dur), e = 1 - (1 - t) ** 2.6, y = e * N; rl.style.transform = `translateY(${(-y * 100 / (N + 1)).toFixed(3)}%)`; const i = Math.round(y); if (i !== at) { at = i; sfx('tick', { rate: 1.2 + (i % 2) * 0.12, v: 0.8 }); } if (t >= 1) { hit = true; land(); } });
    };
    const land = () => { const g = gameText(G.type, V.edition); guard(() => scene.fx('land')); guard(() => scene.update({ picked: G.type })); $('.slotm').classList.add('hitit'); sfx('slam'); sfx('ding'); buzz(30); call.innerHTML = `<div class="nameit" style="--hue:${HUE[G.type]}">${big(g.name, '', 1, 'h1')}</div>`; refit();
      r.later(300 * pace, () => { call.insertAdjacentHTML('beforeend', `<div class="stampit"><span>${esc(TXT.mini)}</span><b>${V.round}</b><span>${esc(TXT.of)} ${V.rounds}</span></div>`); sfx('fake', { rate: 0.8 }); sfx('slam', { rate: 0.75 }); buzz(25); }); };
    const twist = (late) => {
      cur.classList.add('twisted', 'tw-' + tw); call.innerHTML = `<div class="tape"><b class="big" data-fit="1">${esc(TXT.tw[tw])}</b><span>${esc(TXT.twSub[tw])}</span></div>`; refit(); sfx('error'); sfx('drumroll', { v: 0.5 }); buzz([30, 40, 30]);
      r.later(280 * pace, () => guard(() => scene.fx('talk', { ms: 900, mood: tw === 'express' ? 'smug' : 'shock' }))); r.later(900 * pace, () => sfx(tw === 'express' ? 'liftUp' : 'roundUp', { v: 0.7 }));
    };
    script(r, spent, [...(tw ? [[0, twist]] : []), [H.at, spin], [H.end, away]]);
    r.update = (W) => { if (!gone && W.players.every((p) => ready(W, p.id))) { gone = true; clearRun(r); } };
  }
  PHASE.intro = (V, r, fresh) => {
    const G = V.game, tw = !!G.twist, total = TIME.intro + (tw ? TIME.introTwist : 0); if (fresh) { const k = left(V) / total; pace = k > 0.9 ? 1 : clamp(k, 0.05, 1); }
    // ms at normal speed: when the reel starts, how long it spins, how long Lift B may type, when it opens its mouth
    const first = V.round === 1, H = tw ? { at: 3000, spin: 1000, talk: 900, end: 5500 } : first ? { at: 250, spin: 1600, talk: 1000, end: 3500 } : { at: 100, spin: 1000, talk: 850, end: 2550 };
    const spent = clamp(total * pace - left(V), 0, total * pace) / pace, card = () => { settle(V); show(G.type, { edition: V.edition, one: G.one }, true); music('game'); sfx('reveal', { v: 0.7 }); gameCard(V, r, G.type, { led: roundLed(V), stake: stakes(V) }); };
    if (spent < H.end - 500) hostBeat(V, r, spent, H, card); else card();
  };

  // ---------- the game card ----------
  function gameCard(V, r, type, o) {
    const g = gameText(type, V.edition), G = V.game, me = V.me, tick = `<i class="ok">${ic('tick')}</i>`;
    const hs = (ids) => ids.map((id) => named(V, id, tick)).join('');
    const all = V.players.map((p) => p.id); let who;
    if (o.who) who = o.who; else if (G && G.teams) { const mine = G.teams[0].includes(me) ? 0 : 1; who = `<div class="sides">${[mine, 1 - mine].map((t) => `<div class="side t${t} ${t === mine ? 'mine' : ''}"><b>${esc(t === mine ? TXT.us : TXT.them)}</b><div class="hs n${G.teams[t].length}">${hs(G.teams[t])}</div></div>`).join(`<i class="vs">${esc(TXT.vs)}</i>`)}</div>`; }
    else if (G && G.one) who = `<div class="sides one"><div class="side t0 ${G.one === me ? 'mine' : ''}"><b>${esc(G.one === me ? TXT.you : nm(V, G.one))}</b><div class="hs">${hs([G.one])}</div></div><i class="vs">${esc(TXT.vs)}</i><div class="side t1 ${G.one === me ? '' : 'mine'}"><div class="hs">${hs(all.filter((id) => id !== G.one))}</div></div></div>`;
    else who = `<div class="hs all n${all.length}">${hs(all)}</div>`;
    const shake = type === 'yusheng' && MG.motionNeedsAsk && guard(() => MG.motionNeedsAsk()), tw = G && G.twist;
    mount('card', `${bar(V, o.led)}<div class="upper">${has3d() ? '' : race(V, { gain: o.stake.mine || 0 })}${bubble('small')}</div><div class="gcard" style="--hue:${HUE[type]}">${tw ? `<b class="twtag tw-${tw}">${esc(TXT.tw[tw])}</b>` : ''}${big(g.name, 'gname', 1)}<div class="panel cream"><div class="how"><div class="pict p-${type}">${svg(220, 150, PICT[type])}<b>${esc(g.how)}</b></div><p class="rule">${esc(g.rule)}</p></div>${who}<div class="stake ${tw ? 'tw-' + tw : ''}">${ic(o.icon || 'up')}<span data-fit="2">${esc(o.stake.text)}</span></div></div></div>
      <div class="dock">${o.stake.jam ? `<div class="say bad">${ic('finger')}<span>${esc(o.stake.jam)}</span></div>` : ''}<div class="say waitl"></div>${btn('ready', TXT.ready, 'xl mango', lamp('up'), 'data-s=""')}</div><div class="count" aria-hidden="true"></div>`);
    if (type === 'dash') { cur.classList.add('crowd'); cur.classList.toggle('many9', all.length > 4); } // the lanes on the card already show every head and its level
    raceOn(r); let shut = false, last = 9;
    const paint = (W) => {
      $$('.gcard .hd').forEach((h) => { const on = ready(W, h.dataset.p); if (on && !h.classList.contains('rdy') && r.painted) sfx('pop', { v: 0.5 }); h.classList.toggle('rdy', on); }); r.painted = true;
      const b = $('.btn.xl'), on = ready(W, me); b.classList.toggle('lit', on); b.disabled = on; $('span', b).textContent = on ? TXT.readyOn : TXT.ready;
      const miss = W.players.filter((p) => !ready(W, p.id)).map((p) => p.id); const wl = $('.waitl'), had = wl.textContent !== ''; put(wl, esc(on || !miss.length ? waiting(W, miss) : '')); if (had !== (wl.textContent !== '')) refit(); if (!miss.length && !shut) { shut = true; hush(r); $('.count').innerHTML = `<b class="big go1">${esc(TXT.go)}</b>`; refit(); sfx('count', { rate: 1.2 }); }
    };
    r.update = paint; paint(r.V);
    r.acts = { ready: () => { if (shake) guard(() => MG.askMotion()); if (client.send({ t: 'ready' }) !== false) { sfx('ready'); buzz(15); } const b = $('.btn.xl'); b.classList.add('lit'); b.disabled = true; hush(r); } };
    r.play(700 * clamp(pace, 0.4, 1), () => { sfx('ready'); client.send({ t: 'ready' }); });
    if (G) r.later(4600 * pace, () => { if (!shut && !ready(r.V, me) && left(r.V) > 3200 * pace) { talk(r, hostLine(V, 'idle', null, 42), { ms: 400 }); r.later(3200 * pace, () => hush(r)); } }); // nobody is pressing Ready
    r.frame(() => { if (shut) return; const ms = left(r.V), s = Math.ceil(ms / 1000); if (s <= 3 && s >= 1 && s < last) { last = s; hush(r); const c = $('.count'); c.innerHTML = `<b class="big">${s}</b>`; sfx('count', { rate: 1 + (3 - s) * 0.1 }); } });
  }
  // the last race: Lift B gives up, then the card with everybody's head start
  PHASE.finaleIntro = (V, r, fresh) => {
    if (fresh) { const k = left(V) / TIME.finaleIntro; pace = k > 0.9 ? 1 : clamp(k, 0.05, 1); } settle(V);
    const o = V.players.slice().sort((a, b) => b.floor - a.floor || a.seat - b.seat), led = `<div class="led rnd"><b>${esc(TXT.finale)}</b></div>`;
    // the race strip lying down: everybody waits at their own floor, the flag is on the roof
    const lanes = () => `<div class="lanes n${o.length}">${o.map((p) => `<div class="lane ${p.id === V.me ? 'me' : ''}" style="--w:${((p.floor - 1) / (ROOF - 1) * 100).toFixed(1)}%;--a:${accent(p.char)}"><b data-short="${esc(p.id === V.me ? TXT.you : p.name)}">${esc(p.id === V.me ? TXT.you : p.name)}</b><i class="ln"><u></u>${head(p, '', `<i class="ok">${ic('tick')}</i><i class="flr">${p.floor}</i>`)}</i></div>`).join('')}<i class="fin">${FLAG}</i></div>`;
    const card = () => { show('dash', {}); music('dash'); gameCard(V, r, 'dash', { led, icon: 'flag', stake: { text: TXT.stakeHead }, who: lanes() }); };
    const HB = 2600, spent = clamp(TIME.finaleIntro * pace - left(V), 0, TIME.finaleIntro * pace) / pace; if (spent > 1700) { card(); return; }
    show('host', { picked: null, power: false }, true); music('dash'); mount('home', `${bar(V, led)}${bubble()}${has3d() ? '' : race(V)}${puppet()}<button class="hit" data-a="skip" data-s="" aria-label="${esc(TXT.skip)}"></button>`); cur.classList.add('dark'); findHost(r); raceOn(r);
    sfx('liftBreak'); buzz([60, 40, 90]); let gone = false; const away = () => { if (gone) return; gone = true; clearRun(r); card(); }; r.acts = { skip: away };
    r.later(200 * pace, () => talk(r, hostLine(V, 'finale', null, 40), { mood: 'shock', ms: 350 })); r.later(1150 * pace, () => sfx('stairs')); r.later((HB - spent) * pace, away); // he says why, the card says how
    r.update = (W) => { if (!gone && W.players.every((p) => ready(W, p.id))) { gone = true; clearRun(r); } };
  };

  // ---------- 2. playing ----------
  PHASE.play = (V, r) => {
    const G = V.game, skill = G.kind === 'skill';
    settle(V); show(G.type, { edition: V.edition, one: G.one }); music('game');
    const endsAt = () => (skill ? r.V.deadline0 - GRACE * pace : r.V.deadline); r.V.deadline0 = V.deadline;
    startGame(V, r, G.type, endsAt());
    const score = (id) => (skill ? (r.V.game.scores[id] != null ? r.V.game.scores[id] / 1000 : client.live[id]) : G.type === 'paiseh' ? (r.V.game.eaten || {})[id] : 0) || 0;
    const waits = (W) => W.players.filter((p) => (skill ? W.game.scores[p.id] == null : !W.game.open && !(W.game.picked || []).includes(p.id))).map((p) => p.id);
    hud(V, r, { end: () => (skill ? endsAt() : r.V.game.open ? null : r.V.deadline), score, waits, teams: skill && G.teams });
    const d0 = V.deadline; r.update = (W, ev) => { r.V.deadline0 = d0; mgCtx.V = W; mgCtx.endsAt = endsAt(); if (mg) guard(() => mg.state(W, ev)); r.hud(W); };
  };
  PHASE.finale = (V, r) => {
    settle(V); show('dash', {}, true); music('dash'); startGame(V, r, 'dash', V.deadline);
    const at = (id) => { const d = r.V.finale.done[id]; return d ? (d.top ? 1 : d.steps / r.V.finale.need[id]) : client.live[id]; };
    const from = Object.fromEntries(V.players.map((p) => [p.id, clamp(+p.floor || 1, 1, 19)])), high = Math.max(...Object.values(from)), on = (id) => { const n = r.V.finale.need[id] || 46; return floorAt((at(id) || 0) * n, n, from[id], high); }; // places go by floors, like the sign and the stairs
    hud(V, r, { end: () => (Object.values(r.V.finale.done).some((d) => d.top) || left(r.V) < 10500 ? r.V.deadline : null), score: (id) => { const D = r.V.finale.done[id]; return D && D.top ? 1e6 - D.ms : on(id); }, race: true });
    r.update = (W, ev) => { mgCtx.V = W; mgCtx.endsAt = W.deadline; if (mg) guard(() => mg.state(W, ev)); ev.forEach((e) => { if (e.e === 'finish' && e.top && e.pid !== W.me) toast(`${head(bySeat(W, e.pid))}<b>${esc(mgCtx.say('dashTop', { n: nm(W, e.pid) }))}</b>`, 1500); }); r.hud(W); };
  };
  const sayFor = (V) => { const count = {}; return (k, v) => { count[k] = (count[k] || 0) + 1; return flo(say(k, v, lineNo(V, k) + count[k] - 1, V.edition)); }; }; // same words on every phone, a new one each time
  function startGame(V, r, type, endsAt) {
    const box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0'; gameRoot.innerHTML = ''; gameRoot.appendChild(box);
    mgCtx = { type, root: box, scene, audio, client, V, endsAt, edition: V.edition, say: sayFor(V), face, emblem: (t) => emblem(t, V.edition), hue: HUE[type], finaleMs: TIME.finale * pace };
    try { mg = MG.createMinigame(mgCtx); } catch (e) { console.error(e); mg = null; }
  }
  // Over a running game: the time, and who I am racing. Faces stand in order, first place on the left, and swap when somebody overtakes.
  // Team games get two bars with everybody's face riding on the end. When I am done, the same place says who we are waiting for.
  function hud(V, r, o) {
    const me = V.me, my = o.teams ? (o.teams[0].includes(me) ? 0 : 1) : 0, face1 = (id) => `<i class="rf ${id === me ? 'me' : ''}" data-id="${esc(id)}">${head(bySeat(V, id))}</i>`;
    const near = !o.teams && (o.race || V.game && V.game.type === 'mrt') ? 3 : 99; // the train has its own track with everybody on it: here only the one ahead and the one behind
    const rail = o.teams ? `<div class="rail tms">${[my, 1 - my].map((t) => `<div class="rt t${t} ${t === my ? 'us' : ''}"><b>${esc(t === my ? TXT.us : TXT.them)}</b><span class="rb"><u></u><span class="rc">${o.teams[t].map(face1).join('')}</span></span></div>`).join('')}</div>` : `<div class="rail ${near < 9 ? 'near' : ''} n${V.players.length}"><b class="pos">${esc(TXT.go)}</b><span class="rl">${V.players.map((p) => face1(p.id)).join('')}</span></div>`;
    mount('hud', `${bar(V, `<div class="me1" hidden></div>${rail}<b class="ovt" aria-live="polite"></b>`, clock())}`); runClock(r, o.end, { koel: true });
    const line1 = $('.me1'), box = $('.rail'), pos = $('.pos'), tag = $('.ovt'), rl = $('.rl'), fs = Object.fromEntries($$('.rf').map((f) => [f.dataset.id, f])), born = Date.now(); let at = 0, was = null, order = V.players.map((p) => p.id), old = null, W0 = 0, size = null, said = 0, lead = 0;
    const shout = (text, good) => { if (Date.now() - said < 1900 || Date.now() - born < 1800) return; said = Date.now(); tag.textContent = text; tag.className = 'ovt ' + (good ? 'good' : 'bad'); void tag.offsetWidth; tag.classList.add('in'); if (good) { sfx('ding', { v: 0.35, rate: 1.35 }); buzz(15); } };
    const measure = () => { W0 = innerWidth; size = o.teams ? $$('.rt').map((t) => ({ w: $('.rb', t).clientWidth, c: $('.rc', t).offsetWidth })) : { w: rl.clientWidth, f: fs[me].offsetWidth }; old = null; }; // read once, then only transforms
    const move = (el, x) => { const k = `translateX(${x.toFixed(1)}px)`; if (el && el._x !== k) { el._x = k; el.style.transform = k; } };
    const ranks = () => {
      const sc = Object.fromEntries(order.map((id) => [id, o.score(id)])), top = Math.max(...Object.values(sc)); order = order.slice().sort((a, b) => (Math.abs(sc[b] - sc[a]) > 1e-6 ? sc[b] - sc[a] : 0)); // a tie changes nobody's place
      const n = order.length, i = order.indexOf(me), show1 = Math.min(near, n), from = clamp(i - 1, 0, n - show1), step = Math.min(size.f * 1.16, (size.w - size.f) / Math.max(1, show1 - 1)), x0 = (size.w - size.f - step * (show1 - 1)) / 2;
      order.forEach((id, j) => { const f = fs[id], k = j - from; move(f, x0 + clamp(k, -0.6, show1 - 0.4) * step); f.classList.toggle('out', k < 0 || k >= show1); f.classList.toggle('first', j === 0 && top > 0); f.style.zIndex = id === me ? 20 : 10 - j; });
      const k = order.filter((id) => sc[id] > sc[me] + 1e-6).length, t = top > 0 ? ORD[k] : TXT.go; if (pos.textContent !== t) { pos.textContent = t; pos.className = 'pos k' + (top > 0 ? k : 9); }
      if (old && top > 0) {
        const up = order.filter((id) => old[id] > old[me] + 1e-6 && sc[id] < sc[me] - 1e-6), down = order.filter((id) => old[id] < old[me] - 1e-6 && sc[id] > sc[me] + 1e-6), hop = (up.length || down.length) && fs[me].firstChild;
        if (hop) { hop.classList.remove('hop2'); void hop.offsetWidth; hop.classList.add('hop2'); if (up.length && !k) shout(fill(TXT.passYou, { n: nm(V, up[0]) }), true); else if (!up.length && order.every((id) => old[id] <= old[me])) shout(fill(TXT.passMe, { n: nm(V, down[down.length - 1]) }), false); }
      } old = sc;
    };
    const teams = () => { // the leader fills most of the bar, so the gap between the two is easy to see
      const m = [my, 1 - my].map((t) => o.teams[t].reduce((q, id) => q + o.score(id), 0) / o.teams[t].length), most = Math.max(0.3, m[0] / 0.96, m[1] / 0.96), d = m[0] - m[1];
      $$('.rt').forEach((t, i) => { const z = size[i], x = Math.max(0, m[i] / most * z.w - z.c); move($('.rc', t), x); const u = $('u', t), k = `scaleX(${((x + z.c) / z.w).toFixed(3)})`; if (u._k !== k) { u._k = k; u.style.transform = k; } });
      const now = Math.abs(d) < 0.012 ? lead : Math.sign(d); if (now !== lead) { if (lead) shout(now > 0 ? TXT.passUs : fill(TXT.passThem, { n: TEAMS[1 - my] }), now > 0); lead = now; }
    };
    const quietGame = !o.race && V.game && V.game.mode === 'one'; if (quietGame) box.classList.add('off'); // one against all: nobody has a place, so no line of faces
    r.hud = () => { at = 0; };
    r.frame(() => {
      if (Date.now() - at < 260) return; at = Date.now(); if (W0 !== innerWidth || !(o.teams ? size[0].w : size.w)) measure();
      const w = o.waits ? o.waits(r.V) : [], t = w.length && !w.includes(me) ? waiting(r.V, w) : '', s = t.length > 20 && w.length > 1 ? fill(TXT.wait, { n: w.length }) : t; // the slim line has room for about 20 letters
      if (s !== was) { was = s; line1.hidden = !s; line1.textContent = s; box.classList.toggle('off', !!s || quietGame); if (s) tag.className = 'ovt'; } if (!s && !quietGame) (o.teams ? teams : ranks)();
    });
  }

  // ---------- 3. results: who won, then the climb, then what it means for the last race. One at a time ----------
  PHASE.results = (V, r, fresh) => {
    const G = V.game, O = G.out, total = TIME.results * pace, rem = left(V), T = Math.max(600, Math.min(rem, total)); music('tower');
    if (rem < total * 0.45) { towerScene(V, r, O.moves, rem > 900); return; }
    const me = V.me, won = O.winners.includes(me), call = (id) => (id === me ? TXT.you : nm(V, id)), names = O.winners.map(call); const mv = (id) => O.moves.find((m) => m.pid === id) || { from: 1, to: 1 }; // the real moves: a jammed teammate climbs less
    const avg = (t) => G.teams[t].reduce((q, id) => q + (G.scores[id] || 0), 0) / G.teams[t].length, tie = O.winTeam != null ? (Math.abs(avg(0) - avg(1)) < 1e-9 ? TXT.tieTeam : '') : G.mode !== 'one' && O.rank[0].length > O.winners.length ? (G.scores[O.winners[0]] ? TXT.tie : G.type === 'paiseh' ? TXT.tieNone : TXT.tie) : '';
    const cr = G.mode === 'one', fart = G.type === 'fart', hits = cr ? G.open.boom.length : 0;
    const headline = O.winTeam != null ? (won ? TXT.teamWins : TXT.teamLoses) : cr ? (hits ? fill(fart ? TXT.fooled : TXT.caught, { n: call(G.one), k: hits }) : fart ? fill(TXT.gotOut, { n: call(G.one) }) : TXT.nobodyHit) : names.length === 1 ? (won ? TXT.youWin : fill(TXT.wins, { n: names[0] })) : fill(TXT.win2, { n: listNames(names) });
    const why = () => {
      const near = (d) => (G.type !== 'paiseh' && d <= 40 ? ' ' + TXT.close : '');
      if (O.winTeam != null) { const d = Math.abs(G.teamScores[0] - G.teamScores[1]); return d ? fill(won ? TXT.teamWon : TXT.teamLost, { k: d }) + (d <= 40 ? '. ' + TXT.close : '') : won ? TXT.teamHair : TXT.teamHairL; }
      if (cr) { const P = G.open.picks || {}, t = V.players.length - 1; if (G.one === me) return fill(fart ? TXT.fartOne : TXT.bangHid, { k: hits, t }); if (fart) return fill(won ? TXT.fartYes : P[me] ? TXT.fartNo : TXT.fartNone, { n: nm(V, G.one), m: P[me] === me ? TXT.you : nm(V, P[me]) }); return fill(won ? TXT.bangIn : TXT.bangAt, { a: G.open.at + 1, b: P[me] + 1 }); }
      const sc = (id) => G.scores[id] || 0, x = won ? V.players.map((p) => p.id).filter((id) => !O.winners.includes(id)).sort((a, b) => sc(b) - sc(a))[0] : O.winners[0]; if (!x) return '';
      return won ? fill(TXT.youVs, { a: sc(me), n: nm(V, x), b: sc(x) }) + near(sc(me) - sc(x)) : fill(TXT.vsYou, { n: nm(V, x), a: sc(x), b: sc(me) }) + near(sc(x) - sc(me));
    }, because = tie || why();
    let cols;
    if (O.winTeam != null) { const mx = Math.max(1, ...G.teamScores); cols = [0, 1].map((t) => ({ t, w: t === O.winTeam, h: 0.12 + 0.82 * (t === O.winTeam ? 1 : Math.min(0.88, G.teamScores[t] / mx)), n: G.teamScores[t], ids: G.teams[t], nm: G.teams[t].includes(me) ? TXT.us : TXT.them })).sort((a, b) => b.ids.includes(me) - a.ids.includes(me)); }
    else {
      const sc = (id) => G.scores[id] || 0, mx = Math.max(1, ...V.players.map((p) => sc(p.id)));
      cols = [].concat(...O.rank).map((id) => { const w = O.winners.includes(id); const c = { id, w, ids: [id], nm: id === me ? TXT.you : nm(V, id), h: w ? 0.94 : 0.06 + 0.8 * (sc(id) / mx), n: sc(id) }; if (cr) { const b = G.open.boom.includes(id); c.h = w ? 0.94 : 0.06; c.n = null; c.tx = id === G.one ? (fart ? TXT.didIt : TXT.hid) : b ? (fart ? TXT.fool : TXT.boom) : fart ? TXT.right : TXT.safe; c.boom = b; } return c; });
      cols.sort((a, b) => b.w - a.w || (b.n || 0) - (a.n || 0));
    }
    mount('results', `${bar(V, roundLed(V))}<div class="whowon">${big(headline, 'win', headline.length > 17 ? 2 : 1)}</div>${puppet()}<i class="gap"></i>${because ? `<div class="tieb ${tie ? '' : won ? 'good' : 'so'}">${esc(because)}</div>` : ''}<div class="shafts n${cols.length} ${O.winTeam != null ? 'tm' : ''}">${cols.map((c, i) => `<div class="shaft ${c.w ? 'w' : ''} ${c.ids.includes(G.last) && c.ids.length === 1 ? 'l' : ''} ${c.ids.includes(me) ? 'me' : ''} ${c.boom ? 'bm' : ''}" style="--h:${c.h.toFixed(3)};--i:${i};--a:${c.t != null ? (c.t ? '#5cc8ff' : '#ffb52e') : accent(bySeat(V, c.id).char)}"><div class="well"><div class="car"><span class="pts">${c.n == null ? esc(c.tx) : `<b data-n="${c.n}">0</b>`}</span><span class="crew">${c.ids.map((id) => (c.t != null ? named(V, id, c.w ? upBadge(mv(id), 'one') : '') : head(bySeat(V, id), id === me ? 'me' : ''))).join('')}</span>${c.w ? `<span class="cw">${ic('crown')}</span>${c.t == null ? upBadge(mv(c.id)) : ''}` : ''}</div></div><b class="nm" data-short="${esc(c.nm)}">${esc(c.nm)}</b></div>`).join('')}</div>`);
    // Lift B spits everybody out at home while the scores rise
    setPeople(V, O.moves); show('host', { picked: null, spit: true }, true); if (fresh && !host3d) gulp('out'); findHost(r);
    const t0 = T * 0.05, rise = T * 0.13; sfx('doorsOpen'); sfx('drumroll', { v: 0.5 }); // the toys tumble out first, then the scores rise
    const born = Date.now(); r.frame(() => { const k = clamp((Date.now() - born - t0 * 0.4) / (t0 + rise)); const e = 1 - (1 - k) ** 3, box = $('.shafts'), up2 = (k < 1 ? 1 + 1.9 * (k - 1) ** 3 + 0.9 * (k - 1) ** 2 : 1).toFixed(4); if (box && box._k !== up2) { box._k = up2; box.style.setProperty('--k', up2); } $$('.pts b').forEach((b) => { const s = String(Math.round(b.dataset.n * e)); if (b.textContent !== s) b.textContent = s; }); });
    r.later(t0 + rise, () => { cur.classList.add('win'); sfx(O.winTeam != null && won ? 'teamWin' : won ? 'win' : 'lose'); sfx('ding'); if (won) { buzz([30, 40, 60]); confetti(); } guard(() => scene.fx('talk', { ms: 700, mood: won ? 'happy' : 'flat' })); });
    // the climb itself waits for the lift: one race board per round, with everybody's moves on it
  };
  // the block as scoreboard: the toys and the heads on the strip climb together, then one line says where that leaves me
  function towerScene(V, r, moves, animate) {
    const G = V.game || {}, m = moves.find((x) => x.pid === V.me), k = m ? m.to - m.from : 0, top = maxed(m), up = k > 0 || top, gone = moves.filter((x) => x.pid !== V.me && x.to > x.from), most1 = Math.max(0, ...gone.map((x) => x.to - x.from)), ahead = gone.filter((x) => x.to - x.from === most1);
    let why = '', what = ''; // the reason, then the number. Both come from the real moves
    if (up) { why = m.jam ? TXT.whyJam : m.by === 'stairs' ? TXT.whyStairs : m.by === 'lift' ? TXT.whyLift : G.mode === 'teams' ? TXT.whyTeam : G.mode !== 'one' ? TXT.whyWon : G.type === 'fart' ? (G.one === V.me ? TXT.whyFooled : TXT.whyCaught) : G.one === V.me ? TXT.whyHid : TXT.whyDodge; what = top ? TXT.topFloor : m.jam ? fill(TXT.jamHit, { k }) : fill(k === 1 ? TXT.upOne : TXT.upFor, { k }); }
    else if (m) { why = TXT.whyFull; what = gone.length ? TXT.iStay : TXT.noneUp; }
    else if (gone.length) { const by1 = ahead.every((x) => x.by === ahead[0].by) ? ahead[0].by : '', team = by1 === 'win' && G.mode === 'teams' && G.out.winTeam != null; why = fill({ win: TXT.theyWon, lift: TXT.theyLift, stairs: TXT.theyStairs }[by1] || TXT.theyUp, { n: team ? TXT.otherTeam : ahead.length > 2 || ahead.map((x) => nm(V, x.pid)).join('').length > 9 && ahead.length > 1 ? ahead.length : listNames(ahead.map((x) => nm(V, x.pid))) }); what = fill(ahead.length > 1 ? TXT.gainedN : most1 === 1 ? TXT.gained1 : TXT.gained, { n: nm(V, ahead[0].pid), k: most1 }); }
    else { why = moves.some((x) => x.by === 'stuck') ? TXT.whyFull : ''; what = TXT.noGain; }
    // The block has its own floor numbers painted on it. The drawn ruler is only for phones without the 3D block.
    mount('tower', `${bar(V, roundLed(V))}${has3d() ? '' : race(V, { moves: animate ? moves : null })}<i class="gap"></i><div class="dock"><div class="mine2 ${up ? 'good' : ''} ${animate ? '' : 'told'}">${head(bySeat(V, !m && ahead.length ? ahead[0].pid : V.me), up ? 'cheer1' : '')}<div>${why ? `<span class="why" data-fit="1">${esc(why)}</span>` : ''}<b class="big" data-fit="1">${esc(what)}</b><span class="mean">${esc(top ? TXT.topSub : (!m && gone.length ? TXT.you + ': ' : '') + standing(V))}</span></div></div></div>`);
    raceOn(r); if (!animate) { setPeople(V); show('tower', {}); return; }
    const by = new Set(moves.map((x) => x.by)); climb(V, r, moves); const most = Math.max(1, ...moves.map((x) => Math.abs(x.to - x.from))), room = Math.max(400, left(V) * 0.42), wait0 = Math.min(200 * pace, room * 0.2), stepMs = Math.min(170 * clamp(pace, 0.4, 1), room * 0.8 / most); raceGo(r, moves, wait0, stepMs);
    r.later(wait0 + stepMs * most + 120, () => { const x = $('.mine2'); if (x) x.classList.add('told'); sfx('pop'); });
    if (by.has('win')) sfx('roundUp'); if (by.has('lift')) sfx('liftUp'); if (by.has('stairs')) sfx('stairs'); if (moves.some((x) => x.jam)) r.later(500, () => sfx('buttonMash'));
  }

  // ---------- 4. last place presses every button in someone's lift ----------
  PHASE.prank = (V, r) => {
    const by = V.prank.by, mine = by === V.me, B = bySeat(V, by), can = V.prank.target ? V.players.map((p) => p.id).filter((id) => id !== by && (id === V.prank.target || !bySeat(V, id).jam)) : prankTargets(V), led = `<div class="led rnd"><b>${esc(TXT.prankTime)}</b></div>`, data = (W) => ({ by, targets: can, target: W.prank.target || null, me: W.me });
    settle(V); show('prank', data(V), true); music('tower');
    const nameTags = (ids) => tags(ids, (id) => `<b class="${id === V.me ? 'mine' : ''}">${esc(id === V.me ? TXT.you : nm(V, id))}</b>`, 'names');
    if (V.prank.target) { /* the hit is drawn below */ } else if (mine) {
      const o = can.map((id) => bySeat(V, id)), n = o.length;
      mount('prank mine', `${bar(V, led, clock())}<div class="ask1">${big(TXT.prankAsk, 'ask', 2, 'h2')}</div><i class="gap"></i><div class="dock"><div class="under n${n}">${o.map((p) => `<button class="fb" data-a="jam" data-v="${esc(p.id)}" data-s="buttonMash" aria-label="${esc(p.name + ', ' + TXT.level + ' ' + p.floor)}">${head(p, '', `<i class="flr">${p.floor}</i>`)}<b data-short="${esc(p.name)}">${esc(p.name)}</b></button>`).join('')}</div></div>`);
      let sent = false; const jam = (id) => { if (sent || !can.includes(id)) return; if (client.send({ t: 'jam', target: id }) !== false) { sent = true; const b = $$('.fb').find((x) => x.dataset.v === id); if (b) b.classList.add('on'); buzz(40); } }; r.acts = { jam };
      const poke = (e) => { if (dialog || (e.target.closest && e.target.closest('button'))) return; const h = guard(() => scene.pick(e.clientX, e.clientY)); if (h && h.kind === 'player') { sfx('buttonMash'); jam(h.id); } }; addEventListener('pointerdown', poke); r.off.push(() => removeEventListener('pointerdown', poke)); // tapping the person works too
      whenDrawn(r, 'prank', () => { // every button under its own person: same order from left to right, and exactly below when there is room
        const at = {}; o.forEach((p) => { let q = null; try { q = scene.project('player', p.id); } catch (e) { q = null; } if (q && isFinite(q.x)) at[p.id] = q.x; }); const bs = $$('.under .fb'); if (Object.keys(at).length < n) return;
        const row = bs.slice().sort((a, b) => at[a.dataset.v] - at[b.dataset.v]); if (n <= 4) { row.forEach((b) => b.parentElement.appendChild(b)); const xs = row.map((b) => b.getBoundingClientRect()), w = xs[0].width, to = row.map((b, i) => clamp(at[b.dataset.v], w / 2 + 8, innerWidth - w / 2 - 8)); if (to.every((x, i) => !i || x - to[i - 1] > w + 4)) row.forEach((b, i) => { b.style.setProperty('--x', (to[i] - xs[i].left - w / 2).toFixed(0) + 'px'); }); } });
      r.play(900, () => jam(can.slice().sort((a, b) => bySeat(V, b).floor - bySeat(V, a).floor)[0]));
    } else { mount('prank', `${bar(V, led, clock())}<i class="gap"></i><div class="dock"><div class="panel cream who1">${named(V, by, '', 'xl think')}<div>${big(fill(TXT.prankWait, { n: B.name }), 'ask', 3, 'h2')}</div></div></div>`); nameTags(V.players.map((p) => p.id)); }
    runClock(r, () => (r.V.prank.target ? null : r.V.deadline), { tick: mine });
    const hit = (W) => { // it happens to a real person: fx('jam') is a 2.4 s close-up of the two of them
      const t = bySeat(W, W.prank.target), isMe = t.id === W.me; r.auto = null; r.acts = {}; r.off.splice(0).forEach((f) => guard(f));
      mount('prank hit', `${bar(W)}<div class="ask1 ${isMe ? 'ouch' : ''}">${big(isMe ? TXT.prankMe : fill(TXT.prankHit, { n: t.name }), 'ask', 2, 'h2')}<b class="does">${esc(fill(TXT.prankBy, { n: by === W.me ? TXT.youLow : B.name }))}<br>${esc(fill(TXT.prankDoes, { k: W.game && W.game.twist === 'double' ? 2 : 1 }))}</b></div>${has3d() ? '' : `<div class="zap"><i class="zr"></i>${ZAP}</div><i class="gap"></i><div class="dock"><div class="hitp">${named(W, t.id, '', 'xl shake')}</div></div>`}`);
      const z = $('.zap'); if (z) r.frame(() => { const b = $('.hitp .hd'); if (!b) return; const c = b.getBoundingClientRect(); z.style.opacity = 1; z.style.transform = `translate(${(c.left + c.width / 2).toFixed(1)}px,${(c.top - 10).toFixed(1)}px)`; });
      setPeople(W); guard(() => scene.update(data(W))); r.fx('jam', { by, target: t.id }); if (!mine) sfx('buttonMash'); r.later(260, () => sfx(isMe ? 'crowdOoh' : 'crowdLaugh')); if (isMe) buzz([40, 30, 40, 30, 80]);
    };
    let did = false; const see = (W) => { if (W.prank.target && !did) { did = true; hit(W); } }; r.update = see; see(V);
  };

  // People who already went up guess if the lift will fit or beep. Only this phone knows, no floors at stake. streak: right guesses in a row this match.
  let bet = { match: 0, round: 0, pick: '', paid: 0, streak: 0 };
  const betOf = (V) => { const k = seedOf(V); if (bet.match !== k) bet = { match: k, round: 0, pick: '', paid: 0, streak: 0 }; return bet; };
  // ---------- 5. stairs or lift ----------
  PHASE.lift = (V, r) => {
    const L = V.lift, n = L.who.length, inQ = L.who.includes(V.me), my = bySeat(V, V.me), pick = () => (r.V.lift.choices || {})[V.me], data = (W) => ({ spaces: W.lift.spaces, who: W.lift.who, chosen: W.lift.chosen || [], me: W.me });
    settle(V); show('lift', data(V), true); music('tense');
    const x2 = V.game && V.game.twist === 'double' ? 2 : 1, gain = (my.jam ? 1 : 3) * x2, folk = '<circle cx="12" cy="7" r="5.5"/><path d="M2.5 28C2.5 11 21.5 11 21.5 28Z"/>'; // double counts for the stairs and the lift too
    const roomLed = `<div class="led room1" aria-label="${esc(fill(TXT.room, { s: L.spaces }))}"><span>${esc(fill(TXT.room, { s: L.spaces }))}</span>${L.spaces < 3 ? svg(24, 30, folk).repeat(L.spaces) : ''}</div>`;
    const B = betOf(V), guess = () => (B.round === V.round ? B.pick : ''), late = () => !guess() && left(r.V) < 1200;
    const betPaint = () => { const g = guess(); if (inQ) return; $$('.betb').forEach((b) => { b.disabled = !!g; b.classList.toggle('on', b.dataset.v === g); b.classList.toggle('no', !!g && b.dataset.v !== g); }); };
    const mountIt = () => {
      mount('lift', `${bar(V, roomLed, clock())}<i class="gap"></i><div class="dock">${x2 > 1 && inQ ? `<b class="twtag tw-double">${esc(TXT.tw.double)}</b>` : ''}${has3d() ? '' : `<div class="hs all n${n}">${L.who.map((id) => named(V, id, `<i class="ok">${ic('tick')}</i>`)).join('')}</div>`}
      ${my.jam && inQ ? `<div class="say bad">${ic('finger')}<span>${esc(fill(TXT.jamYou, { k: gain }))}</span></div>` : ''}<div class="say waitl"></div>
      ${inQ ? `<div class="choice"><button class="pickb stairs" data-a="go" data-v="stairs"><span class="gain">+${x2}</span>${STAIRS_ART}<b class="big">${esc(TXT.stairs)}</b><small>${esc(TXT.stairsSub)}</small></button><button class="pickb lift" data-a="go" data-v="lift"><span class="gain ${my.jam ? 'cut' : ''}">${my.jam ? `<s>+${3 * x2}</s>` : ''}+${gain}</span>${LIFT_ART}<b class="big">${esc(TXT.lift)}</b><small>${esc(L.spaces === 1 ? TXT.liftSub1 : fill(TXT.liftSub, { s: L.spaces }))}</small></button></div>` : late() ? `<div class="panel cream who1">${meHead(V)}<div>${big(TXT.watchLift, 'ask', 2, 'h2')}</div></div>` : `<div class="betbox"><div class="bq"><b>${esc(TXT.betQ)}</b><span>${esc(guess() ? TXT.betOn : TXT.betSub)}</span></div><div class="bets">${['fit', 'beep'].map((b) => `<button class="betb ${b}" data-a="bet" data-v="${b}" data-s="">${ic(b === 'fit' ? 'tick' : 'on')}<b>${esc(b === 'fit' ? TXT.betFit : TXT.betBeep)}</b></button>`).join('')}</div></div>`}</div>`); betPaint();
      if (has3d()) tags(L.who, (id) => `<b class="${id === V.me ? 'mine' : ''}" data-p="${esc(id)}">${esc(id === V.me ? TXT.you : nm(V, id))}<i class="ok">${ic('tick')}</i></b>`, 'names');
      paint(r.V); runClock(r, () => r.V.deadline, { tick: inQ }); if (inQ && !pick()) r.play(900, () => r.acts.go(Math.random() < 0.55 ? 'lift' : 'stairs')); if (!inQ && !guess()) r.play(1500, () => r.acts.bet(Math.random() < 0.5 ? 'fit' : 'beep'));
    };
    const paint = (W) => {
      const c = W.lift.chosen || Object.keys(W.lift.choices || {}), mineP = pick();
      $$('.hs .hd, .tags [data-p]').forEach((h) => { const on = c.includes(h.dataset.p); if (on && !h.classList.contains('rdy') && r.painted) sfx('pop', { v: 0.6 }); h.classList.toggle('rdy', on); }); r.painted = true;
      const miss = W.lift.who.filter((id) => !c.includes(id)); put($('.waitl'), esc(inQ && !mineP ? standing(W) : !inQ && miss.length > 2 ? fill(TXT.wait, { n: miss.length }) : waiting(W, miss)));
      if (mineP) { const bad = $('.say.bad'); if (bad) bad.hidden = true; }
      if (mineP) $$('.pickb').forEach((b) => { b.disabled = true; b.classList.toggle('on', b.dataset.v === mineP); b.classList.toggle('no', b.dataset.v !== mineP); });
    };
    r.acts = { bet: (g) => { if (inQ || guess()) return; B.round = V.round; B.pick = g; betPaint(); const t = $('.bq span'); if (t) t.textContent = TXT.betOn; sfx('slam', { v: 0.7, rate: 1.15 }); sfx('ding', { v: 0.5 }); buzz([20, 30, 40]); },
      go: (p) => { if (pick() || r.sent) return; if (client.send({ t: 'choose', pick: p }) !== false) { r.sent = true; sfx('ding'); buzz(25); $$('.pickb').forEach((b) => { b.disabled = true; b.classList.toggle('on', b.dataset.v === p); b.classList.toggle('no', b.dataset.v !== p); }); } } };
    r.update = (W) => { guard(() => scene.update(data(W))); if (!r.teach) paint(W); };
    // Round 1 only: two pictures side by side, in the same places as the two buttons that follow. They loop until the 7 seconds are over or this phone has seen enough.
    const over = () => left(r.V) <= TIME.lift * pace;
    if (V.round === 1 && !over()) {
      r.teach = true; const me2 = my, two = V.players.filter((p) => p.id !== V.me).slice(0, 2), done = () => { if (!r.teach) return; r.teach = false; r.auto = null; mountIt(); };
      mount('teach', `${bar(V)}${big(TXT.teachQ, 'tq', 1)}<div class="duo"><div class="dm st"><div class="dart">${DEMO.stairs}<span class="dh me9">${head(me2)}</span><b class="big pl">+1</b></div><b class="big" data-fit="1">${esc(TXT.stairs)}</b><p>${esc(fill(TXT.teachUp1, { k: 1 }))}<br>${esc(TXT.teachSt)}</p></div><div class="dm lf"><div class="dart">${DEMO.lift}<span class="dcar"><span class="dh a9">${head(two[0])}</span><span class="dh b9">${head(two[1])}</span></span><i class="puff p1"></i><i class="puff p2"></i><i class="puff p3"></i><b class="big bz">${esc(TXT.fullUp)}</b></div><b class="big" data-fit="1">${esc(TXT.lift)}</b><p>${esc(fill(TXT.teachUp, { k: 3 }))}<br>${esc(TXT.teachLf)}</p></div></div><p class="risk">${esc(TXT.teachRisk)}</p><div class="dock">${btn('seen', TXT.gotIt, 'mango')}</div>`);
      const keep = r.acts; r.acts = { ...keep, seen: done }; const beep = () => { if (!r.teach) return; r.later(1500, () => { if (r.teach) { sfx('error', { v: 0.5 }); sfx('crowdOoh', { v: 0.4 }); } }); r.later(3600, beep); }; beep(); r.frame(() => { if (r.teach && over()) done(); }); r.play(1200, done);
    } else mountIt();
  };

  // ---------- 6. the doors open ----------
  PHASE.reveal = async (V, r) => {
    const L = V.lift, O = L.out, who = L.who, total = TIME.reveal * pace, rem = left(V), moves = [...((V.game && V.game.out && V.game.out.moves) || []), ...O.moves]; // the winners' climb and the lift ride together
    const go = () => { music('tower'); towerScene(V, r, moves, true); };
    if (!who.length) { setPeople(V); show('tower', {}); music('tower'); towerScene(V, r, moves, true); return; }
    if (rem < total * 0.45) { if (rem > 1100) go(); else towerScene(V, r, moves, false); return; }
    setPeople(V, moves); show('lift', { spaces: L.spaces, who, chosen: who, me: V.me }); music('tense');
    const stairs = who.filter((id) => !O.riders.includes(id)), n = Math.max(L.spaces, O.riders.length), slot = (i) => { const id = O.riders[i], extra = i >= L.spaces; return `<i class="slot ${extra ? 'extra' : ''}" style="--i:${i}">${id ? head(bySeat(V, id), id === V.me ? 'me' : '') + (n < 5 ? `<b>${esc(id === V.me ? TXT.you : nm(V, id))}</b>` : '') : ''}</i>`; };
    mount('reveal', `${bar(V, roundLed(V))}<i class="gap"></i><div class="dock"><div class="verdict"></div><div class="panel steel in"><span class="lbl">${ic('up')}${esc(TXT.wentIn)}<b class="cap">0/${L.spaces}</b></span><div class="row1 n${n}">${Array.from({ length: n }, (_, i) => slot(i)).join('')}</div></div><div class="took"><span class="lbl">${esc(TXT.tookStairs)}</span><div class="hs n${stairs.length}">${stairs.map((id) => (stairs.length < 4 ? named(V, id) : head(bySeat(V, id), id === V.me ? 'me' : ''))).join('') || `<span class="none">${esc(TXT.nobody)}</span>`}</div></div></div>`);
    // The times follow scene.fx('doors'): open at 0.44 s, riders jump in from 0.9 s, overload at 1.0 s, bang at 2.3 s.
    const T = Math.min(rem, total), k = O.riders.length, f = Math.min(1, T / 5600), late = k * 90, D = Math.min(T * 0.72, k ? (O.ok ? 3900 : 4400) * f + late : 3300 * f);
    sfx('ding'); r.fx('doors', { riders: O.riders, ok: O.ok, spaces: L.spaces, moves: O.moves }, D); r.later(120 * f, () => { sfx('doorsOpen'); cur.classList.add('open'); }); if (k) r.later(300 * f, () => sfx('drumroll', { v: 0.5 }));
    for (let i = 0; i < k; i++) r.later(820 * f + i * 110, () => { const s = $$('.slot')[i], cap = $('.cap'); if (s) s.classList.add('on'); if (!cap) return; cap.textContent = `${i + 1}/${L.spaces}`; if (i >= L.spaces) { cap.classList.add('bad'); buzz(20); } sfx('pop', { rate: 1 + i * 0.1 }); });
    const payBet = (v) => { // what I guessed while I was watching
      const B = betOf(V); if (B.round !== V.round || !B.pick || who.includes(V.me)) return; const none = !k, hit = !none && (B.pick === 'fit') === O.ok;
      if (B.paid !== V.round) { B.paid = V.round; if (!none) B.streak = hit ? B.streak + 1 : 0; }
      v.insertAdjacentHTML('afterend', `<div class="called ${none ? '' : hit ? 'yes' : 'nope'}">${none ? '' : ic(hit ? 'tick' : 'off')}<b>${esc(none ? TXT.betVoid : hit ? TXT.betYes : TXT.betNo)}</b>${hit && B.streak > 1 ? `<i>${esc(fill(TXT.betRow, { k: B.streak }))}</i>` : ''}</div>`);
      if (hit) { r.later(260, () => sfx('win', { v: 0.5 })); buzz([20, 30, 50]); }
    };
    const inside = O.riders.includes(V.me), verdict = (key2, cls) => { const v = $('.verdict'); if (v) { v.innerHTML = big(line(V, key2, { n: k ? nm(V, O.riders[0]) : '' }, 28), cls, 2); cur.classList.add(cls, 'said'); payBet(v); refit(); } };
    if (!k) r.later(1100 * f, () => { verdict('liftEmpty', 'meh'); sfx('doorsClose'); sfx('crowdOoh'); });
    else if (O.ok) { r.later(1550 * f + late, () => { verdict(k === 1 ? 'liftAlone' : 'liftOk', 'ok'); sfx('doorsClose'); if (inside) buzz(25); }); r.later(1950 * f + late, () => sfx('liftUp')); r.later(2750 * f + late, () => { sfx('crowdCheer', { v: 0.8 }); if (inside) confetti(); }); }
    else {
      r.later(1050 * f + late, () => { sfx('error'); buzz([30, 50, 30, 50, 30]); const c = $('.in'); if (c) c.classList.add('over1'); });
      r.later(2250 * f + late, () => { verdict('liftBroken', 'bad'); sfx('liftBreak'); if (inside) buzz([60, 40, 60, 40, 140]); root.classList.add('quake'); setTimeout(() => root.classList.remove('quake'), 520); });
    }
    r.later(D, go);
  };

  // ---------- 7. the podium ----------
  PHASE.podium = (V, r, fresh) => {
    const F = V.finale, W = bySeat(V, F.rank[0]), solo = client.mode === 'solo', mine = client.mode !== 'guest', me = V.me, won = W.id === me, hostP = V.players.find((p) => p.id === 'p0' && !p.bot), hostN = ((hostP && hostP.name) || '').trim() || TXT.theHost;
    settle(V); show('podium', { rank: F.rank }, true); music('podium'); sfx('fireworks'); sfx('crowdCheer'); guard(() => audio.loop('crowd', true, { v: 0.5 })); r.off.push(() => audio.loop('crowd', false));
    mount('podium', `<header class="bar">${small(mine ? 'back' : 'home', 'back', TXT.back)}<i class="sp"></i>${soundB()}</header><div class="crowned">${has3d() ? '' : `<span class="cr">${ic('crown')}</span>`}<h1 class="big win nm9" data-fit="1">${esc(won ? TXT.you : W.name)}</h1><b class="big wn9" data-fit="1">${esc(fill(won ? TXT.win2 : TXT.wins, { n: '' }).trim())}</b></div><i class="gap"></i>
      <div class="dock"><div class="award"></div><div class="ranks n${F.rank.length}">${F.rank.map((id, i) => `<button class="fb rk ${id === me ? 'me' : ''}" data-a="see" data-v="${i}" data-s="pop" aria-label="${esc(ORD[i] + ' ' + nm(V, id))}">${head(bySeat(V, id), '', `<i class="flr pl9 ${i ? '' : 'g'}">${i + 1}</i>`)}<b data-short="${esc(id === me ? TXT.you : nm(V, id))}">${esc(id === me ? TXT.you : nm(V, id))}</b></button>`).join('')}</div>
      ${mine ? btn('again', TXT.again, 'xl mango', lamp('up')) : `<div class="hold">${hostP ? head(hostP) : ''}<b>${esc(fill(TXT.waitAgain, { n: hostN }))}</b><i class="dots"><u></u><u></u><u></u></i></div>`}</div>`);
    let at = -1, timer = 0; const N = F.rank.length;
    // nothing special happened to them: say how their race ended instead, so no two people read the same card
    const awardOf = (W, i) => { const k = W.awards[W.rank[i]]; return (k === 'steady' ? STEADY[i === 1 ? 'second' : i === N - 1 ? 'last' : 'mid' + (i % 3)] : AWARDS[k]) || { title: '', line: '' }; };
    const see = (i, tap) => { if (i === at && !tap) return; at = i; const id = F.rank[i], p = bySeat(V, id), a = awardOf(F, i); const box = $('.award'), old = box.lastElementChild; if (old) { old.classList.add('bye'); setTimeout(() => old.remove(), 220); }
      box.appendChild(node(`<div class="medal ${i ? '' : 'gold'}" style="--a:${accent(p.char)};--r:${(i % 2 ? 1 : -1) * 1.4}deg">${head(p, 'xl')}<div><span>${esc(id === me ? TXT.you : p.name)}</span><b data-fit="2">${esc(flo(a.title))}</b><p>${esc(flo(a.line))}</p></div></div>`)); refit(); $$('.rk').forEach((b, j) => b.classList.toggle('on', j === i)); };
    // the winner first, then my own, then everybody else from the bottom up: 3.8 seconds each, so nobody has to read fast
    const turn = [0, ...(won ? [] : [F.rank.indexOf(me)]), ...F.rank.map((_, i) => N - 1 - i).filter((i) => i > 0 && F.rank[i] !== me)];
    const auto = (k, ms) => { clearTimeout(timer); timer = r.later(ms, () => { see(turn[k]); sfx(k ? 'pop' : 'reveal'); auto((k + 1) % turn.length, 3800); }); };
    $$('.rk')[0].classList.add('on'); auto(0, 1700); if (fresh) { confetti(true); r.later(1100, () => confetti(true)); r.later(1800, () => sfx('fireworks', { v: 0.7 })); }
    r.acts = { see: (i) => { see(+i, true); auto((turn.indexOf(+i) + 1) % turn.length, 5600); }, again: r.once(() => { raiseVeil(V.players.map((p) => p.char)); setTimeout(() => guard(() => client.again()), 220); }), back: () => { if (solo) goHome(); else { key = null; guard(() => client.toLobby()); } }, home: goHome };
    r.update = () => {};
  };

  // ---------- paper confetti, drawn with a few HTML scraps ----------
  function confetti(lots) {
    if (calm()) return; const box = node('<div class="conf"></div>'), C = ['#ff6b57', '#38d6a8', '#ffb52e', '#5cc8ff', '#ffffff', '#ff5d8f'];
    box.innerHTML = Array.from({ length: lots ? 46 : 26 }, (_, i) => `<i style="left:${(i * 61) % 100}%;background:${C[i % 6]};--d:${((i * 37) % 60) / 100}s;--t:${1.5 + ((i * 23) % 90) / 100}s;--s:${((i * 47) % 160) - 80}px;--r:${300 + (i * 53) % 500}deg"></i>`).join(''); root.appendChild(box); setTimeout(() => box.remove(), 3200);
  }

  // ---------- first screen ----------
  setTimeout(warm, 1200);
  const J = (q.get('join') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (!q.get('solo')) { if (J) { invited = J; title(); withMe(() => join(J)); } else title(); } else { setEdition(q.get('ed') || 'cny'); setTimeout(() => { if (!client.V && run.name === 'boot') title(); }, 0); }

  return { get screen() { return run.name; }, get phase() { return client.V ? client.V.phase : null; }, title, lobby, draw(V, ev, p) { key = 'test'; if (p) pace = p; client.V = V; client.me = V.me; onState(V, ev); } }; // draw: test pictures only
}
