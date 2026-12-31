const { esc, pts } = RW, $ = s => document.querySelector(s);
let S = null, P = null, room = (new URLSearchParams(location.search).get('room') || '').toUpperCase(), html = {}, end = 0, total = 1, timerId = 0, ballId = null, lastBall = -1, ac, counting = false;
$('#code').value = room;
// Sounds are made on the fly, so there is nothing to download.
function tone(f, at, len, type = 'triangle', vol = .2) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); }
const snd = { pick() { tone(330, 0, .12); tone(494, .09, .2); }, open() { tone(880, 0, .12, 'sine'); }, buzz() { tone(196, 0, .18, 'square', .12); tone(392, .06, .25, 'square', .12); }, right() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .08, .35)); }, wrong() { tone(185, 0, .3, 'sawtooth', .12); tone(139, .22, .5, 'sawtooth', .12); }, time() { [0, .2, .4].forEach(t => tone(247, t, .15, 'square', .1)); }, tick() { tone(660, 0, .09, 'sine'); }, big() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .1, .9)); } };
const cv = $('#fx'), cx = cv.getContext('2d'); let bits = [];
function confetti(n = 220) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; cv.width = innerWidth; cv.height = innerHeight; const c = ['#ff7257', '#ffbd3d', '#62d6a8', '#74c8f0', '#f7edd8'], idle = !bits.length; for (let i = 0; i < n; i++) bits.push({ x: Math.random() * cv.width, y: -Math.random() * cv.height * .7, v: 2 + Math.random() * 4, w: 6 + Math.random() * 9, r: Math.random() * 6, s: (Math.random() - .5) * .25, d: Math.random() * 6, c: c[i % 5] }); if (idle) fall(); }
function fall() { cx.clearRect(0, 0, cv.width, cv.height); bits = bits.filter(b => b.y < cv.height + 20); for (const b of bits) { b.y += b.v; b.r += b.s; b.d += .04; cx.save(); cx.translate(b.x + Math.sin(b.d) * 26, b.y); cx.rotate(b.r); cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.w / 4, b.w, b.w / 2); cx.restore(); } if (bits.length) requestAnimationFrame(fall); }
const T = id => S.teams.find(t => t.id === id), url = () => RW.page('index.html').replace('index.html', '') + '?room=' + room;
function stage() {
  const c = S.cur, b = S.buzz;
  if (S.phase === 'lobby') return `<div class="full"><div class="join">${RW.qr(url())}<div><p>Point your phone's camera at the square, or go to</p><p style="font-weight:800">${esc(url().replace(/^https?:\/\//, '').replace(/\?.*/, ''))}</p><p style="margin-top:3vh">Room code</p><div class="code">${esc(room)}</div></div></div><div class="who">${S.teams.map(t => `<div style="--c:${t.color}"><b>${esc(t.name)}</b>${(inn => (inn.map(esc).join(', ') || 'Nobody yet') + (w => w.length ? `<br><span style="color:var(--soft)">Waiting for ${w.map(esc).join(', ')}</span>` : '')((t.roster || []).filter(n => !inn.includes(n))))(S.players.filter(p => p.team === t.id).map(p => p.name))}</div>`).join('')}</div></div>`;
  if (S.phase === 'board') return `<div class="board">${S.board.cats.map(n => `<div class="cat">${esc(n)}</div>`).join('')}${S.board.values.map((v, r) => S.board.cats.map((_, k) => S.board.used.includes(k + '-' + r) ? '<div class="tape used"><span class="reels"><i></i><i></i></span></div>' : `<div class="tape">${v}</div>`).join('')).join('')}</div>`;
  if (S.phase === 'drop') return `<div class="full"><h1 style="color:var(--gold)">Confetti Drop</h1><p class="q">${esc(T(c.team).name)}, how much will you risk?</p><p class="fact">${esc(c.cat)}</p></div>`;
  if (S.phase === 'clue') {
    const tag = `<div class="tag">${esc(c.cat)}, ${c.drop ? pts(c.val) + ' at risk' : c.val}</div>`;
    if (c.answer) return `<div class="full">${tag}<p class="fact">${esc(c.q)}</p><div class="ans">${esc(c.answer)}</div><p class="fact">${esc(c.fact)}</p></div>`;
    const w = b.winner != null ? T(b.winner) : c.drop ? T(c.team) : null;
    return `<div class="full">${tag}<div class="q">${esc(c.q)}</div><div class="msg" style="${w ? `background:${w.color};color:var(--dark)` : ''}">${w ? esc((b.name ? b.name + ', ' : '') + w.name) : b.open ? 'Buzz now!' : '&nbsp;'}</div></div>`;
  }
  if (S.phase === 'fcat') return `<div class="full"><div class="tag">The Midnight Question</div><h1>${esc(c.cat)}</h1><p class="q" style="font-size:2.6vw">Set your wager on your phone</p></div>`;
  if (S.phase === 'fclue') return `<div class="full"><div class="tag">The Midnight Question: ${esc(c.cat)}</div><div class="q">${esc(c.q)}</div><p class="fact">Type your team's answer on your phone</p></div>`;
  if (S.phase === 'freveal') { const r = S.reveal; if (!r) return `<div class="full"><h1>Let's see those answers</h1></div>`; const t = T(r.team); return `<div class="full"><div class="msg" style="background:${t.color};color:var(--dark)">${esc(t.name)} said</div><div class="ans" style="color:var(--cream)">${esc(r.a || 'Nothing!')}</div>${r.ok == null ? '' : `<p class="q" style="color:${r.ok ? 'var(--mint)' : 'var(--coral)'}">${r.ok ? 'Right! Plus ' : 'Not quite. Minus '}${pts(r.w)}</p>`}</div>`; }
  if (S.phase === 'done') { const top = Math.max(...S.teams.map(t => t.score)), w = S.teams.filter(t => t.score === top); return `<div class="full"><div class="tag">${w.length > 1 ? "It's a tie" : 'Your 2026 champions'}</div><h1 style="color:${w[0].color}">${w.map(t => esc(t.name)).join(' and ')}</h1><p class="q">${pts(top)} points</p>${c && c.answer ? `<p class="fact">The answer was ${esc(c.answer)}. ${esc(c.fact)}</p>` : ''}</div>`; }
  return '';
}
function put(id, h) { if (html[id] !== h) { html[id] = h; $(id).innerHTML = h; } }
function on(s) {
  P = S; S = s;
  put('#stage', stage());
  const b = s.buzz || {}, focus = s.phase === 'clue' ? (b.winner ?? (s.cur.drop ? s.cur.team : null)) : s.phase === 'board' ? s.picker : null;
  put('#scores', s.phase === 'lobby' ? '' : s.teams.map(t => `<div class="team ${t.id === focus ? 'on' : ''} ${s.phase === 'clue' && !s.cur.answer && (b.out || []).includes(t.id) ? 'dim' : ''}" style="--c:${t.color}"><span>${esc(t.name)}</span><b>${pts(t.score)}</b></div>`).join(''));
  if (!s.timer) end = 0; else if (s.timer.id !== timerId) { timerId = s.timer.id; total = s.timer.ms; end = performance.now() + total; }
  if (ballId === null) ballId = s.ball; else if (s.ball !== ballId) { ballId = s.ball; runBall('Happy New Year!'); }
  if (!P) return;
  const pb = P.buzz || {};
  if (s.fx && s.fx.id !== (P.fx || {}).id) { snd[s.fx.k] && snd[s.fx.k](); if (s.fx.k === 'big') confetti(320); }
  else if (b.winner != null && pb.winner == null) snd.buzz();
  else if (b.open && !pb.open) snd.open();
  else if (s.phase !== P.phase && (s.phase === 'clue' || s.phase === 'fclue')) snd.pick();
}
function frame() { const i = $('#bar i'); if (end) { const l = end - performance.now(); i.style.width = Math.max(0, l / total * 100) + '%'; if (l <= 0) { end = 0; snd.time(); } } else i.style.width = 0; requestAnimationFrame(frame); }
function runBall(msg) { if (counting) return; counting = true; const o = $('#over'); o.hidden = false; let n = 10; (function step() { if (n > 0) { o.style.fontSize = ''; o.textContent = n--; snd.tick(); setTimeout(step, 1000); } else { o.style.fontSize = '15vw'; o.textContent = msg; snd.big(); let k = 0; const iv = setInterval(() => { confetti(160); if (++k > 6) clearInterval(iv); }, 1200); confetti(400); setTimeout(() => { o.hidden = true; counting = false; }, 14000); } })(); }
function clock() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.ceil((m - n) / 1000), z = x => String(x).padStart(2, '0'); const eve = n.getMonth() === 11 && n.getDate() === 31; $('#clock').textContent = eve ? `${Math.floor(s / 3600)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)} until 2027` : ''; if (eve && s === 10) runBall('Hello, 2027!'); }
$('#gate form').addEventListener('submit', e => {
  e.preventDefault(); const v = $('#code').value.toUpperCase().replace(/[^A-Z]/g, ''); if (v.length !== 4) return $('#code').focus(); room = v;
  try { ac = new AudioContext(); snd.pick(); } catch (e) {} document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
  $('#gate').hidden = true; put('#stage', `<div class="full"><h1>Finding room ${esc(room)}</h1><p class="fact">If nothing happens, check the code on the MC's phone, then reload this page.</p></div>`);
  RW.connect(room, 'tv', on, n => { $('#net').hidden = n > 0; }); setInterval(clock, 1000); clock(); frame();
});
