// Closing the page in the middle of a match must not cost anyone their seat. Real client and host code, over ?net=local.
import test from 'node:test';
import assert from 'node:assert';

const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
set('location', { search: '?net=local' }); set('localStorage', store()); set('sessionStorage', store());
const { createClient } = await import('../src/client.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// every phone has its own storage; the key is read as join() starts
async function join(c, code, name, ses = store()) { set('sessionStorage', ses); await c.join({ code, name, char: 'auntie' }); await wait(60); return ses; }

test('a closed tab gets its seat back, a stranger does not, and nobody waits for a closed host', async () => {
  const h = createClient(), a = createClient(), b = createClient(), news = [];
  const code = await h.host({ name: 'Host', char: 'uncle', edition: 'cny' });
  await join(a, code, 'A'); const ses = await join(b, code, 'B'); const seat = b.me, key = ses.getItem('htl.key');
  assert.equal(h.lobby.players.length, 3); h.start({ rounds: 1 }); await wait(60);
  const bot = (id) => h.V.players.find((p) => p.id === id).bot;
  assert.ok(!bot(seat));

  // while the old tab is still there, nobody can take the seat
  localStorage.setItem('htl.seat', JSON.stringify({ code, key, at: Date.now() }));
  const early = createClient(); let no = ''; early.on('net', (w) => { no = w; }); await join(early, code, 'B'); assert.equal(no, 'started'); assert.ok(!bot(seat));

  // the page closes: a bot plays on at once, and the same phone in a new tab gets the seat back
  b.closing(); await wait(60); assert.ok(bot(seat));
  localStorage.setItem('htl.seat', JSON.stringify({ code, key, at: Date.now() }));
  const back = createClient(); await join(back, code, 'B'); assert.equal(back.me, seat); assert.ok(!bot(seat)); assert.ok(back.V);

  // another phone, or an old seat, stays out
  localStorage.setItem('htl.seat', JSON.stringify({ code, key: 'nope', at: Date.now() })); no = '';
  const other = createClient(); other.on('net', (w) => { no = w; }); await join(other, code, 'Z'); assert.equal(no, 'started');

  a.on('net', (w) => news.push(w)); h.closing(); await wait(60); assert.deepEqual(news, ['closed']);
  [h, a, b, early, back, other].forEach((c) => c.leave()); setTimeout(() => process.exit(process.exitCode || 0), 600).unref();
});
