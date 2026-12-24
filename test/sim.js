// Thousands of bot matches: nobody gets stuck, floors stay legal, and the balance is printed.
import * as E from '../src/engine.js'; import { createHost } from '../src/flow.js';
const N = +(process.argv[2] || 1000);
for (const seats of [4, 5, 6, 8]) {
  let leadWin = 0, lastWin = 0, dur = 0, brk = 0, lifts = 0, tops = 0, spread = 0, seatW = Array(seats).fill(0), champFloorRank = Array(seats).fill(0), dash = 0;
  for (let g = 0; g < N; g++) {
    let now = 0, end = false; const evs = [];
    const h = createHost({ players: Array.from({ length: seats }, (_, i) => ({ id: 'p' + i, name: 'P' + i, char: i, bot: i < (+process.argv[3] || 0) ? null : 'normal' })), seed: g * 7919 + seats, edition: 'cny', now, emit: (e) => evs.push(...e), live: () => {} });
    h.start();
    while (h.S.phase !== 'podium') { now += 100; h.tick(now); if (now > 3e6) throw new Error('stuck in ' + h.S.phase + ' seed ' + g); for (const p of h.S.players) if (p.floor < 1 || p.floor > 19) throw new Error('floor'); }
    const S = h.S, o = S.players.slice().sort((a, b) => b.floor - a.floor).map((p) => p.id), w = S.finale.rank[0];
    champFloorRank[o.indexOf(w)]++; seatW[+w.slice(1)]++; dur += now; tops += E.P(S, o[0]).floor; spread += E.P(S, o[0]).floor - E.P(S, o[seats - 1]).floor;
    evs.filter((e) => e.e === 'doors').forEach((e) => { if (e.riders.length) { lifts++; if (!e.ok) brk++; } }); dash += S.finale.done[w].ms;
    if (Object.keys(S.finale.awards).length !== seats) throw new Error('awards');
  }
  const pc = (x) => (100 * x / N).toFixed(0) + '%';
  console.log(seats + ' seats: wins by floor rank', champFloorRank.map(pc).join(' '), '| by seat', seatW.map(pc).join(' '), '| lift breaks', (100 * brk / lifts).toFixed(0) + '%', '| top floor', (tops / N).toFixed(1), 'spread', (spread / N).toFixed(1), '| mins', (dur / N / 60000).toFixed(1), '| dash s', (dash / N / 1000).toFixed(1));
}
