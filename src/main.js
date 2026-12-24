// Wires the parts together.
import { createClient } from './client.js'; import { createScene } from './scene.js'; import { createAudio } from './audio.js'; import { createUI } from './ui.js'; import * as E from './engine.js'; import { CHAR_IDS } from './content.js';
const q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const audio = createAudio(), scene = createScene($('gl'), { quality: q.get('q') || 'auto' }), client = createClient({ code: q.get('net') === 'local' ? q.get('host') : null });
const fit = () => { const cs = getComputedStyle(document.documentElement), n = (v) => parseFloat(cs.getPropertyValue(v)) || 0; scene.resize(innerWidth, innerHeight, { top: n('--sat'), bottom: n('--sab') }); };
addEventListener('resize', fit); addEventListener('orientationchange', () => [100, 400, 900].forEach((t) => setTimeout(fit, t))); fit();
const unlock = () => audio.unlock(); ['touchend', 'click', 'keydown'] /* not on finger down: starting the sound there can hold up the tap */.forEach((e) => addEventListener(e, unlock, { passive: true }));
document.addEventListener('gesturestart', (e) => e.preventDefault());
const ui = createUI({ root: $('ui'), gameRoot: $('game'), scene, audio, client });
window.__htl = { client, scene, audio, ui, E };
// Test switches: ?solo=1&only=chope,teh&rounds=2&bots=3&char=otter&ed=xmas&pace=1&seed=5  or ?join=CODE
if (q.get('solo')) client.solo({ name: q.get('name') || 'You', char: q.get('char') || CHAR_IDS[0], edition: q.get('ed') || 'cny', bots: +(q.get('bots') || 3), rounds: +(q.get('rounds') || E.ROUNDS), only: q.get('only') ? q.get('only').split(',') : null, pace: +(q.get('pace') || 1), seed: q.get('seed') ? +q.get('seed') : undefined });
