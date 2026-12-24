// Online rooms. Same approach as Huat Ah!: two public MQTT relays first (works on any network, 4G too),
// direct WebRTC (PeerJS) as the backup. Names and moves pass through a public relay, so nothing private is sent.
// ?net=local uses a BroadcastChannel between tabs, for tests.
export const NET_VER = 'htl1';
const NS = 'sgpartylift';
const RELAYS = ['wss://public.cloud.shiftr.io', 'wss://broker.emqx.io:8084/mqtt'];
const STALE = 120000;
const rid = () => Math.random().toString(36).slice(2, 10);
const parse = (b) => { try { const t = String(b); return t ? JSON.parse(t) : null; } catch (e) { return null; } };
const err = (type, detail) => Object.assign(new Error(type), { type, detail });
const tag = (e) => (e && (e.type || e.message)) || 'unknown';
const loads = {};
const lib = (file, key) => window[key] ? Promise.resolve(window[key]) : (loads[file] = loads[file] || new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = file; s.onload = () => ok(window[key]); s.onerror = () => { delete loads[file]; no(err('load')); }; document.head.appendChild(s);
}));

function conn(sendRaw, onClose) { // ordered, de-duplicated link on top of a relay
  const hs = { data: [], close: [] }; let out = 0, inN = 0, closed = false;
  const c = {
    last: Date.now(),
    send: (m) => { if (!closed) sendRaw({ t: 'd', n: ++out, d: m }); },
    fast: (m) => { if (!closed) sendRaw({ t: 'f', d: m }, 0); },
    on: (ev, f) => { (hs[ev] = hs[ev] || []).push(f); },
    got(p) { c.last = Date.now(); if (p.t === 'd') { if (p.n <= inN) return; inN = p.n; hs.data.forEach((f) => f(p.d)); } else if (p.t === 'f') hs.data.forEach((f) => f(p.d)); },
    end(quiet) { if (closed) return; closed = true; if (!quiet) onClose(); hs.close.forEach((f) => f()); },
    close: () => c.end(false),
  };
  return c;
}

function relayNet(url) {
  const base = (code) => NS + '/v1/' + code.toLowerCase();
  const pub = (cl, topic, obj, retain, qos = 1) => { try { cl.publish(topic, obj == null ? '' : JSON.stringify(obj), { qos, retain: !!retain }); } catch (e) { /* offline for a moment */ } };
  async function client(will) {
    const mqtt = await lib('mqtt.min.js', 'mqtt');
    return new Promise((ok, no) => {
      const cl = mqtt.connect(url, { username: 'public', password: 'public', clientId: NS + '-' + rid(), keepalive: 20, reconnectPeriod: 2000, connectTimeout: 8000, clean: true, will });
      let first = true; const bad = () => { if (first) { first = false; try { cl.end(true); } catch (e) { /* ignore */ } no(err('network')); } };
      cl.on('connect', () => { if (first) { first = false; ok(cl); } }); cl.on('error', bad); setTimeout(bad, 9000);
    });
  }
  return {
    async host(code, onConn) {
      const b = base(code), me = rid(), cl = await client({ topic: b + '/host', payload: '', qos: 1, retain: true });
      const taken = await new Promise((ok) => {
        let done = false; const end = (v) => { if (!done) { done = true; ok(v); } };
        cl.on('message', (topic, msg) => { if (topic !== b + '/host' || done) return; const p = parse(msg); if (p && p.id !== me && Date.now() - p.ts < STALE) end(true); });
        cl.subscribe(b + '/host', { qos: 1 }, () => setTimeout(() => end(false), 1200)); setTimeout(() => end(false), 5000);
      });
      if (taken) { cl.end(true); throw err('unavailable-id'); }
      const guests = new Map(), announce = () => pub(cl, b + '/host', { id: me, ts: Date.now(), v: NET_VER }, true);
      announce(); cl.subscribe(b + '/up', { qos: 1 });
      cl.on('message', (topic, msg) => {
        if (topic !== b + '/up') return;
        const p = parse(msg); if (!p || typeof p.g !== 'string') return;
        let g = guests.get(p.g);
        if (p.t === 'h') {
          if (!g) { g = conn((m, q) => pub(cl, b + '/to/' + p.g, m, false, q), () => pub(cl, b + '/to/' + p.g, { t: 'x' })); g.cast = true; guests.set(p.g, g); g.on('close', () => guests.delete(p.g)); onConn(g); }
          pub(cl, b + '/to/' + p.g, { t: 'ok' }); return;
        }
        if (!g) return; if (p.t === 'x') { g.end(true); return; } g.got(p);
      });
      const tick = setInterval(() => { announce(); guests.forEach((g, id) => { pub(cl, b + '/to/' + id, { t: 'p' }); if (Date.now() - g.last > 30000) g.end(true); }); }, 5000);
      return { cast: (m) => { if (guests.size) pub(cl, b + '/all', { t: 'f', d: m }, false, 0); }, close: () => { clearInterval(tick); guests.forEach((g) => g.close()); pub(cl, b + '/host', null, true); setTimeout(() => { try { cl.end(); } catch (e) { /* ignore */ } }, 300); } };
    },
    async probe(code) {
      const b = base(code), me = rid(), cl = await client(), quit = () => { try { cl.end(true); } catch (e) { /* ignore */ } };
      let c = null, ready = null, v = null; const okSeen = new Promise((r) => { ready = r; });
      const seen = await new Promise((ok) => {
        cl.on('message', (topic, msg) => {
          const p = parse(msg);
          if (topic === b + '/host') { if (!p && c) { setTimeout(() => { if (c && Date.now() - c.last > 7000) { c.end(true); quit(); } }, 8000); return; } if (p && Date.now() - p.ts < STALE) { v = p.v || 'old'; ok(true); } return; }
          if (!p) return;
          if (topic === b + '/all') { if (c) c.got(p); return; }
          if (p.t === 'ok') { ready(); if (c) c.last = Date.now(); return; }
          if (!c) return; if (p.t === 'x') { c.end(true); quit(); return; } c.got(p);
        });
        cl.subscribe([b + '/host', b + '/all', b + '/to/' + me], { qos: 1 }); setTimeout(() => ok(false), 6000);
      });
      if (!seen) quit();
      return { seen, v, quit, async link() {
        c = conn((m, q) => pub(cl, b + '/up', Object.assign({ g: me }, m), false, q), () => pub(cl, b + '/up', { g: me, t: 'x' }));
        const hello = () => pub(cl, b + '/up', { g: me, t: 'h' }); hello(); const again = setInterval(hello, 2000);
        const linked = await Promise.race([okSeen.then(() => true), new Promise((r) => setTimeout(() => r(false), 10000))]); clearInterval(again);
        if (!linked) { quit(); throw err('connect'); }
        const tick = setInterval(() => { pub(cl, b + '/up', { g: me, t: 'p' }); if (Date.now() - c.last > 30000) { c.end(true); quit(); } }, 5000);
        c.on('close', () => { clearInterval(tick); setTimeout(quit, 300); }); c.via = 'relay'; return c;
      } };
    },
  };
}

const peerNet = {
  wrap(c) { const w = { send: (m) => { try { c.send(m); } catch (e) { /* closed */ } }, on: (ev, f) => c.on(ev, f), close: () => { try { c.close(); } catch (e) { /* ignore */ } } }; w.fast = w.send; return w; },
  id: (code) => NS + '-room-' + code.toLowerCase(),
  async host(code, onConn) {
    const Peer = await lib('peerjs.min.js', 'Peer');
    return new Promise((ok, no) => { let open = false; const peer = new Peer(this.id(code), { debug: 0 });
      peer.on('open', () => { open = true; ok({ cast: () => {}, close: () => peer.destroy() }); });
      peer.on('connection', (c) => c.on('open', () => onConn(this.wrap(c))));
      peer.on('disconnected', () => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) { /* ignore */ } });
      peer.on('error', (e) => { if (!open) { peer.destroy(); no(e); } }); });
  },
  async join(code) {
    const Peer = await lib('peerjs.min.js', 'Peer');
    return new Promise((ok, no) => { let done = false; const peer = new Peer({ debug: 0 });
      const fail = (e) => { if (done) return; done = true; clearTimeout(t); peer.destroy(); no(e); };
      let tried = false; const t = setTimeout(() => fail(err(tried ? 'connect' : 'timeout')), 20000);
      peer.on('open', () => { tried = true; const c = peer.connect(this.id(code), { reliable: true, serialization: 'json' });
        c.on('open', () => { if (done) return; done = true; clearTimeout(t); const w = this.wrap(c), cl = w.close; w.close = () => { cl(); peer.destroy(); }; w.via = 'direct'; ok(w); }); c.on('error', fail); });
      peer.on('error', fail); });
  },
};

const localNet = { // tabs of one browser, for tests
  async host(code, onConn) {
    const ch = new BroadcastChannel(NS + code), gs = new Map();
    ch.onmessage = ({ data: p }) => { if (p.to !== 'host') return; let g = gs.get(p.g);
      if (p.t === 'h') { if (!g) { g = conn((m) => ch.postMessage({ to: p.g, ...m }), () => ch.postMessage({ to: p.g, t: 'x' })); g.cast = true; gs.set(p.g, g); g.on('close', () => gs.delete(p.g)); onConn(g); } ch.postMessage({ to: p.g, t: 'ok' }); return; }
      if (g) { if (p.t === 'x') g.end(true); else g.got(p); } };
    return { relays: 2, cast: (m) => ch.postMessage({ to: 'all', t: 'f', d: m }), close: () => { gs.forEach((g) => g.close()); setTimeout(() => ch.close(), 200); } };
  },
  async join(code) {
    const ch = new BroadcastChannel(NS + code), me = rid(); let c = null;
    return new Promise((ok, no) => { const t = setTimeout(() => no(err('peer-unavailable')), 1500);
      ch.onmessage = ({ data: p }) => { if (p.to !== me && p.to !== 'all') return; if (p.t === 'ok') { clearTimeout(t); ok(c); return; } if (p.t === 'x') c.end(true); else c.got(p); };
      c = conn((m) => ch.postMessage({ to: 'host', g: me, ...m }), () => ch.postMessage({ to: 'host', g: me, t: 'x' })); c.via = 'local'; const beat = setInterval(() => ch.postMessage({ to: 'host', g: me, t: 'p' }), 2000); c.on('close', () => clearInterval(beat)); ch.postMessage({ to: 'host', g: me, t: 'h' }); });
  },
};

const relays = RELAYS.map(relayNet);
const bothNet = {
  async host(code, onConn) {
    const via = (v) => (c) => { c.via = v; onConn(c); }, rooms = []; let closed = false; const room = { relays: 0, cast: (m) => rooms.forEach((r) => r.cast(m)), close: () => { closed = true; rooms.forEach((r) => r.close()); }, onChange: null };
    const add = (r, relay) => { if (closed) { r.close(); return; } rooms.push(r); if (relay) { room.relays++; if (room.onChange) room.onChange(); } };
    const jobs = [relays[0].host(code, via('relay')).then((r) => add(r, true)), relays[1].host(code, via('relay')).then((r) => add(r, true)), peerNet.host(code, via('direct')).then((r) => add(r, false))].map((p) => p.then(() => null, (e) => e));
    // Open as soon as one way in works; the others join in the background.
    const first = await Promise.race([Promise.all(jobs), ...jobs.map((j) => j.then((e) => e ? new Promise(() => {}) : null))]);
    await new Promise((r) => setTimeout(r, 300));
    if (!rooms.length) { const es = first || []; if (es.some((e) => tag(e) === 'unavailable-id')) throw err('unavailable-id'); throw err('network', es.map(tag).join('/')); }
    Promise.all(jobs).then((es) => { if (es.some((e) => e && tag(e) === 'unavailable-id')) room.clash = true; });
    return room;
  },
  async join(code) {
    const tags = ['-', '-'], probes = relays.map((n) => n.probe(code).catch((e) => ({ seen: false, err: e })));
    const win = await new Promise((done) => { let left = 2; probes.forEach((p, i) => p.then((r) => { tags[i] = r.seen ? 'found' : tag(r.err || { type: 'none' }); if (r.seen) done({ r, i }); else if (--left === 0) done(null); })); });
    let rErr = null;
    if (win) { probes.forEach((p, i) => { if (i !== win.i) p.then((r) => r.quit && r.quit()); });
      if (win.r.v !== NET_VER) { win.r.quit(); throw err('version'); }
      try { return await win.r.link(); } catch (e) { rErr = e; } }
    try { return await peerNet.join(code); } catch (e) { const none = !win && tag(e) === 'peer-unavailable'; throw err(none ? 'peer-unavailable' : tag(rErr || e), 'relay ' + tags.join('/') + ', direct ' + tag(e)); }
  },
};
export const netFor = () => (/[?&]net=local/.test(location.search) ? localNet : bothNet);
