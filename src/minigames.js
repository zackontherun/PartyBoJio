// The ten mini-games and the final dash.
// Parts live in src/mg/: core.js (clock, touch, juice, submit), one file per game, words.js (every extra short word), css.js, icons.js.
import { GAMES } from './engine.js';
import { gameText, say as sayDefault } from './content.js';
import { createCore } from './mg/core.js';
import { chope } from './mg/chope.js'; import { chapteh } from './mg/chapteh.js'; import { eraser } from './mg/eraser.js'; import { teh } from './mg/teh.js';
import { yusheng, askMotion, motionNeedsAsk } from './mg/yusheng.js'; import { paiseh } from './mg/paiseh.js'; import { cracker } from './mg/cracker.js'; import { dash } from './mg/dash.js'; import { mrt } from './mg/mrt.js'; import { seat } from './mg/seat.js'; import { fart } from './mg/fart.js';

const MAKE = { chope, chapteh, eraser, mrt, teh, seat, yusheng, paiseh, cracker, fart, dash };
export { askMotion, motionNeedsAsk }; // the game card may offer "Use shake" before Lo Hei starts: if (motionNeedsAsk()) button.onclick = askMotion

export function createMinigame(ctx) {
  const V = ctx.V || ctx.client.V, type = V.phase === 'finale' ? 'dash' : ctx.type || V.game.type, edition = ctx.edition || V.edition;
  const x = { ...ctx, V, type, edition, say: ctx.say || sayDefault };
  let start = 0; if (type === 'dash') { // the race clock starts when the phase starts, the same for everyone
    const d = Object.values(V.finale.done), now = ctx.client.now(), full = ctx.finaleMs || 45000; start = d.length ? now - Math.max(...d.map((q) => Math.min(q.ms, 40000))) : now - Math.max(0, Math.min(2500, full - (V.deadline - now))); }
  const c = createCore(x, type !== 'dash' && GAMES[type].kind === 'skill' ? V.game.dur : 0, start);
  c.text = gameText(type, edition); c.say = x.say; const memo = {}; c.sayOnce = (k, v) => (memo[k] = memo[k] || x.say(k, v)); if (type === 'dash') c.noScore = true;
  c.start(MAKE[type](c));
  return { state: c.api.state, live: c.api.live, stop: c.api.stop, ...(ctx.test ? { core: c } : {}) };
}
