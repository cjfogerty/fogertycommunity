/* Shared by all three screens. Messages travel through several free public MQTT relays at once
   (MQTT is a lightweight "post to a topic, everyone subscribed hears it" protocol),
   so the game keeps going if one relay has a bad night. The first two use port 443, which nearly every network allows. */
(function () {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('relay');
  const RELAYS = local ? [{ u: local, v: 5 }] : [
    { u: 'wss://mqtt.eclipseprojects.io:443/mqtt', v: 5 },
    { u: 'wss://public.cloud.shiftr.io:443', v: 4, username: 'public', password: 'public' }, // shiftr's published guest login
    { u: 'wss://broker.emqx.io:8084/mqtt', v: 5 },
    { u: 'wss://broker.hivemq.com:8884/mqtt', v: 5 }];
  const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'ABCDEFGHJKMNPQRSTUVWXYZ'[b % 23]).join('');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function connect(room, role, onMsg, onStatus) {
    const base = 'bigrewind26-fogerty/' + room + '/', sub = base + (role === 'mc' ? 'up' : 'state'), pub = base + (role === 'mc' ? 'state' : 'up');
    const seen = new Set(); let last = 0;
    // Second route: a direct phone-to-TV link (WebRTC). A matchmaking server introduces them, then they talk directly.
    const hostId = 'bigrewind26-fogerty-' + room; let peer = null, links = [], latest = null, dead = false;
    const status = () => onStatus && onStatus(clients.filter(c => c.connected).length + (links.some(l => l.open) ? 1 : 0), [...clients.map((c, i) => new URL(RELAYS[i].u).hostname + (c.connected ? ' up' : ' down')), 'direct links ' + links.filter(l => l.open).length]);
    const take = m => {
      if (!m || typeof m !== 'object') return;
      if (role === 'mc') { if (!m.mid || seen.has(m.mid)) return; seen.add(m.mid); }
      else { if (!(m.seq > last)) return; last = m.seq; }
      onMsg(m);
    };
    function direct() {
      if (!window.Peer || (local && !new URLSearchParams(location.search).get('peer')) || dead) return;
      const again = () => { try { peer.destroy(); } catch (e) {} links = []; status(); clearTimeout(direct.t); direct.t = setTimeout(direct, 5000); };
      peer = role === 'mc' ? new Peer(hostId) : new Peer();
      const wire = l => { l.on('open', () => { links.push(l); if (role === 'mc' && latest) l.send(latest); status(); api.onup && api.onup(); }); l.on('data', s => { try { take(JSON.parse(s)); } catch (e) {} }); const off = () => { links = links.filter(x => x !== l); status(); if (role !== 'mc') again(); }; l.on('close', off); l.on('error', off); };
      peer.on('open', () => { if (role !== 'mc') wire(peer.connect(hostId, { reliable: true })); });
      peer.on('connection', wire); peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      peer.on('error', e => { if (['peer-unavailable', 'unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type) && !links.some(l => l.open)) again(); });
    }
    const clients = RELAYS.map(({ u, v, ...auth }) => {
      const c = mqtt.connect(u, { ...auth, protocolVersion: v, clientId: 'rw' + rid(14), reconnectPeriod: 1500, connectTimeout: 8000, keepalive: 25 });
      c.on('connect', () => { c.subscribe(sub, { qos: 1 }); status(); api.onup && api.onup(); });
      c.on('close', status); c.on('error', () => {});
      c.on('message', (_, buf) => {
        let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
        take(m);
      });
      return c;
    });
    const api = { send(m) {
      const s = JSON.stringify(role === 'mc' ? m : { ...m, mid: rid(12) });
      const o = role === 'mc' ? { qos: 1, retain: true, properties: { messageExpiryInterval: 43200 } } : { qos: 1 };
      clients.forEach((c, i) => { if (c.connected) c.publish(pub, s, RELAYS[i].v === 5 ? o : { qos: o.qos, retain: o.retain }); });
      if (role === 'mc') latest = s; links.forEach(l => { if (l.open) try { l.send(s); } catch (e) {} });
    } };
    direct();
    // Phones drop sockets when they sleep; reconnect the moment the screen is back.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) clients.forEach(c => { if (!c.connected) c.reconnect(); }); });
    return api;
  }
  let wl; async function awake() { try { if (!wl || wl.released) wl = await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('pointerdown', awake); document.addEventListener('visibilitychange', () => { if (!document.hidden && wl) awake(); });
  const store = { get(k) { try { return JSON.parse(localStorage.getItem('rewind.' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('rewind.' + k, JSON.stringify(v)); } catch (e) {} } };
  const pts = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US');
  const qr = t => { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); };
  const page = f => new URL(f, location.href.split(/[?#]/)[0]).href;
  window.RW = { connect, rid, esc, store, pts, qr, page };
})();
