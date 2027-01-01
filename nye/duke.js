/* The Duke show: this page, on the TV, is the whole game. It reads questions, runs buzzers, judges typed answers and keeps score. */
const { esc, store, pts } = RW, $ = s => document.querySelector(s), Q = window.SHOW, C = window.CLIPS, FAST = +(new URLSearchParams(location.search).get('fast') || 1);
/* Player names come from the link (after the #, so they never reach a server), then from this browser, then the house list. */
const HOUSE = [['Ben', 'Micah', 'Casey', 'Peter'], ['Jess', 'Melissa', 'Alyssa', 'Mariglenn']];
const clean = p => Array.isArray(p) ? [0, 1].map(i => (p[i] || []).map(n => String(n).trim().slice(0, 16)).filter(Boolean).slice(0, 12)) : null;
const fromLink = () => { const m = location.hash.match(/players=([^&]+)/); if (!m) return null; try { return clean(JSON.parse(decodeURIComponent(m[1]))); } catch (e) { return null; } };
let ROSTER = fromLink() || clean(store.get('roster')) || (location.hash === '#new' ? [[], []] : HOUSE);
const uid = () => Date.now() + Math.floor(Math.random() * 900), any = (p, n) => p + (1 + Math.floor(Math.random() * n));
let G, players = {}, net, ac, voice, src, an, gain, seq = 0, epoch = 0, html = {}, pend = null, end = 0, total = 1, counting = false, bits = [];
const fresh = () => ({ room: RW.rid(4), game: uid(), phase: 'lobby', stage: '', round: 0, used: [], drops: [], teams: [['Boys', '#74c8f0'], ['Girls', '#ff7257']].map(([name, color], id) => ({ id, name, color, score: 0 })), picker: Math.random() < .5 ? 0 : 1, cur: null, buzz: null, typed: null, miss: [], ch: null, timer: null, paused: false, fw: {}, fa: {}, ri: -1, rs: {}, video: false });
const R = () => Q.rounds[G.round], T = id => G.teams[id], clue = () => R().cats[G.cur.k].c[G.cur.r];
function hide(i) { const d = []; while (d.length < Q.rounds[i].drops) { const k = Math.floor(Math.random() * 5); if (!d.some(x => +x[0] === k)) d.push(k + '-' + (1 + Math.floor(Math.random() * 4))); } return d; }

/* ---------- what phones and the TV may see: no answer until it is revealed ---------- */
function pub() {
  const o = { auto: true, seq: seq = Math.max(seq + 1, Date.now()), game: G.game, phase: G.phase, stage: G.stage, paused: G.paused, video: G.video, teams: G.teams.map((t, i) => ({ ...t, roster: ROSTER[i] })), picker: G.picker, players: Object.values(players).map(({ name, team }) => ({ name, team })), timer: G.timer, buzz: G.buzz || { id: 0, open: false, winner: null, out: [] }, typed: G.typed, miss: ['clue', 'board', 'freveal'].includes(G.phase) && G.stage !== 'open' && G.stage !== 'type' ? G.miss : [], ch: G.ch };
  if (['board', 'intro'].includes(G.phase)) o.board = { cats: R().cats.map(c => c.name), values: R().values, used: G.used };
  if (G.phase === 'drop') o.cur = { cat: R().cats[G.cur.k].name, team: G.picker, max: Math.max(...R().values) };
  if (G.phase === 'clue') o.cur = { cat: R().cats[G.cur.k].name, val: G.cur.val, drop: G.cur.drop, team: G.cur.drop ? G.picker : null, q: clue().q, ...(G.stage === 'reveal' ? { answer: clue().a, fact: clue().f } : {}) };
  if (G.phase === 'fcat') { o.cur = { cat: Q.final.cat }; o.bets = { 0: G.fw[0] != null, 1: G.fw[1] != null }; }
  if (G.phase === 'fclue') { o.cur = { cat: Q.final.cat, q: Q.final.q }; o.ans = { 0: G.fa[0] != null, 1: G.fa[1] != null }; }
  if (G.phase === 'freveal') { o.cur = { answer: Q.final.a, fact: Q.final.f }; if (G.ri >= 0) o.reveal = { team: G.ri, a: G.fa[G.ri] || '', w: G.fw[G.ri] || 0, ok: G.rs[G.ri] ?? null }; }
  return o;
}
function sync() { store.set('duke', G); store.set('dukep', players); const s = pub(); net && net.send(s); draw(s); }

/* ---------- time: everything waits through until(), so pausing and skipping always work ---------- */
class Stop extends Error {}
async function until(cond, ms = 1e9) { const ep = epoch; let left = ms / FAST, last = performance.now(); for (;;) { if (ep !== epoch) throw new Stop(); if (!G.paused && cond()) return true; const n = performance.now(); if (!G.paused) left -= n - last; last = n; if (left <= 0) return false; await new Promise(r => setTimeout(r, 40)); } }
const wait = ms => until(() => false, ms);
function timer(ms) { G.timer = ms ? { id: uid(), ms: ms / FAST } : null; if (ms) { total = ms / FAST; end = performance.now() + total; } else end = 0; }
function hush() { if (src) { try { src.stop(); } catch (e) {} src = null; } }
function speak(id) { hush(); const c = C[id]; if (!c) return 0; if (ac && voice) { src = ac.createBufferSource(); src.buffer = voice; src.connect(an); src.start(0, c[0], c[1]); } return c[1] * 1000; }
const say = id => wait(speak(id) + 120);
function run(f) { epoch++; hush(); pend = null; f().catch(e => { if (!(e instanceof Stop)) { console.error(e); setTimeout(() => run(board), 1500); } }); }

/* ---------- the show ---------- */
async function show() { G.video = false; G.phase = 'intro'; G.round = 0; G.used = []; G.drops = hide(0); sync(); music(0); await say('welcome'); await board(); }
async function sideB() { G.round = 1; G.used = []; G.drops = hide(1); G.phase = 'intro'; G.stage = ''; G.cur = null; G.miss = []; G.picker = T(0).score <= T(1).score ? 0 : 1; timer(0); sync(); snd.big(); await say('sideb'); await board(); }
async function settle() { // a team says the judge got it wrong; the other team decides
  if (!G.ch) return; const c = G.ch; sync(); await say('chal' + (c.other)); await until(() => c.res != null, 20000);
  if (c.res) { T(c.team).score += c.val * 2; if (!c.someoneGotIt) G.picker = c.team; } G.miss = G.miss.filter(m => m.id !== c.id); G.ch = null; sync(); if (c.res) snd.right(); await say(c.res ? 'allowed' : 'denied');
}
async function board() {
  for (;;) {
    if (G.used.length >= 25) return G.round ? final() : sideB();
    G.phase = 'board'; G.stage = ''; G.cur = null; G.typed = null; G.buzz = null; G.pick = null; timer(0); sync();
    speak((Math.random() < .5 ? 'board' : 'pick') + G.picker);
    while (!G.pick) { if (!await until(() => G.pick || G.ch, 40000)) speak('nudge'); if (G.ch) { G.pick = null; await settle(); } }
    await tile(G.pick);
  }
}
async function tile(id) {
  hush(); const [k, r] = id.split('-').map(Number), key = JUDGE.KEY[G.round][k][r], cid = `${G.round}${k}${r}`; G.used.push(id); G.miss = []; G.typed = null;
  G.cur = { k, r, val: R().values[r], drop: G.drops.includes(id) }; let got = false;
  if (G.cur.drop) {
    G.phase = 'drop'; G.bet = null; sync(); snd.big(); confetti(260); await say('drop' + (G.picker)); timer(45000); sync(); await until(() => G.bet != null, 45000); G.cur.val = G.bet ?? R().values[0];
    G.phase = 'clue'; G.stage = 'read'; timer(0); G.buzz = { id: uid(), open: false, winner: null, out: [] }; sync(); await say(cid + 'q');
    G.stage = 'type'; G.answer = null; timer(30000); sync(); await until(() => G.answer != null, 31000); got = await verdict(G.picker, '', key, false);
  } else {
    G.phase = 'clue'; G.stage = 'read'; timer(0); G.buzz = { id: uid(), open: false, winner: null, out: [] }; sync(); snd.pick(); await say(cid + 'q');
    while (G.buzz.out.length < 2 && !got) {
      const steal = G.buzz.out.length > 0; G.typed = null; G.stage = 'open'; pend = null; G.buzz = { id: uid(), open: true, winner: null, name: '', pid: '', out: G.buzz.out }; timer(12000); sync(); snd.open();
      if (!await until(() => G.buzz.winner != null, 12400)) { G.buzz.open = false; timer(0); sync(); snd.time(); await say(any('none', 2)); break; }
      G.stage = 'type'; G.answer = null; timer(20000); sync(); snd.buzz(); speak('n_' + G.buzz.name.toLowerCase().replace(/[^a-z]/g, ''));
      await until(() => G.answer != null, 21000); got = await verdict(G.buzz.winner, G.buzz.name, key, steal);
      if (!got) { G.buzz.out.push(G.buzz.winner); if (G.buzz.out.length < 2) await say('steal' + (1 - G.buzz.winner)); }
    }
  }
  G.miss.forEach(m => { m.someoneGotIt = got; }); G.stage = 'reveal'; timer(0); sync(); await say(cid + 'a'); await until(() => G.ch, G.miss.length ? 3500 : 1200); await settle();
}
async function verdict(team, name, key, steal) {
  const text = G.answer || ''; await until(() => src === null || !text, 700); hush(); const ok = JUDGE.judge(key, text); timer(0); G.stage = 'judged'; G.typed = { team, name, text, ok }; sync(); await wait(650);
  T(team).score += ok ? G.cur.val : -G.cur.val; if (ok) { G.picker = team; snd.right(); } else { snd.wrong(); if (text) G.miss.push({ id: uid(), team, val: G.cur.val, text, a: clue().a }); } sync();
  await say(ok ? (steal ? 'stole' : any('right', 6)) : text ? any('wrong', 5) : any('time', 2)); return ok;
}
async function final() {
  G.phase = 'fcat'; G.stage = ''; G.cur = null; G.miss = []; G.ch = null; G.buzz = null; G.typed = null; G.fw = {}; G.fa = {}; G.rs = {}; G.ri = -1; timer(0); sync(); snd.big(); await say('final'); timer(60000); sync(); music(.12); await until(() => G.fw[0] != null && G.fw[1] != null, 60000);
  for (const i of [0, 1]) G.fw[i] ??= 0; G.phase = 'fclue'; timer(0); sync(); music(0); await say('finalq'); if (!(G.fa[0] != null && G.fa[1] != null)) { timer(45000); sync(); music(.2); await until(() => G.fa[0] != null && G.fa[1] != null, 46000); }
  G.phase = 'freveal'; timer(0); music(0); sync(); await say('finala');
  for (const i of T(0).score <= T(1).score ? [0, 1] : [1, 0]) { G.ri = i; sync(); await say('said' + (i)); await wait(900); const ok = JUDGE.judge(JUDGE.FINAL, G.fa[i]); G.rs[i] = ok; T(i).score += (ok ? 1 : -1) * G.fw[i]; if (!ok && G.fa[i] && G.fw[i]) G.miss.push({ id: uid(), team: i, val: G.fw[i], text: G.fa[i], a: Q.final.a }); sync(); ok ? snd.right() : snd.wrong(); await say(ok ? any('right', 6) : any('wrong', 5)); await wait(700); }
  while (G.miss.length && await until(() => G.ch, 7000)) await settle();
  G.phase = 'done'; G.miss = []; sync(); snd.big(); confetti(420); const d = T(0).score - T(1).score; await say(d ? 'win' + (d > 0 ? 0 : 1) : 'tie'); music(.35); for (let i = 0; i < 6; i++) { await wait(1500); confetti(140); }
}

/* ---------- messages from phones ---------- */
function on(m) {
  if (typeof m.pid !== 'string' || !T(m.team)) return; const name = String(m.name || (players[m.pid] || {}).name || '').slice(0, 16);
  if (m.t === 'hi') { const p = players[m.pid], chg = !p || p.name !== name || p.team !== m.team; players[m.pid] = { name, team: m.team }; if (chg) sync(); return; }
  if (m.t === 'start' && G.phase === 'lobby') return run(show);
  if (m.t === 'howto' && G.phase === 'lobby') return film(!G.video);
  if (m.t === 'host') return host(m);
  if (G.paused) return;
  if (m.t === 'pick' && G.phase === 'board' && m.team === G.picker && !G.pick && !G.ch && /^[0-4]-[0-4]$/.test(m.v) && !G.used.includes(m.v)) G.pick = m.v;
  if (m.t === 'bet' && G.phase === 'drop' && m.team === G.picker && G.bet == null) G.bet = Math.min(Math.max(T(m.team).score, ...R().values), Math.max(0, Math.round(+m.v) || 0));
  if (m.t === 'buzz' && G.stage === 'open' && G.buzz.open && m.id === G.buzz.id && !G.buzz.out.includes(m.team)) {
    // Phones time their own reactions. Wait a beat, then the quickest thumb wins, so slow wifi doesn't decide it.
    const x = { team: m.team, name, pid: m.pid, rt: Math.max(0, +m.rt || 0) }; if (pend) return void pend.push(x); const l = pend = [x], id = m.id;
    setTimeout(() => { if (pend !== l || !G.buzz || G.buzz.id !== id || !G.buzz.open) return; l.sort((a, b) => a.rt - b.rt); Object.assign(G.buzz, { open: false, winner: l[0].team, name: l[0].name, pid: l[0].pid }); }, 350);
  }
  if (m.t === 'ans' && G.stage === 'type' && m.id === G.buzz.id && G.answer == null && (G.cur.drop ? m.team === G.picker : m.pid === G.buzz.pid)) G.answer = String(m.v).slice(0, 60);
  if (m.t === 'chal' && !G.ch) { const x = G.miss.find(q => q.id === m.id && q.team === m.team); if (x && (G.stage === 'reveal' || ['board', 'freveal'].includes(G.phase))) { G.ch = { ...x, other: 1 - m.team, res: null }; sync(); } }
  if (m.t === 'rule' && G.ch && m.team === G.ch.other && G.ch.res == null) G.ch.res = !!m.v;
  if (m.t === 'fw' && G.phase === 'fcat' && G.fw[m.team] == null) { G.fw[m.team] = Math.min(Math.max(T(m.team).score, 500), Math.max(0, Math.round(+m.v) || 0)); sync(); }
  if (m.t === 'fa' && G.phase === 'fclue' && G.fa[m.team] == null) { G.fa[m.team] = String(m.v).slice(0, 80); sync(); }
}
function togglePause() { G.paused = !G.paused; if (ac) G.paused ? ac.suspend() : ac.resume(); if (!G.paused && G.timer) { G.timer = { id: uid(), ms: Math.max(1000, G.left || 1000) }; total = G.timer.ms; end = performance.now() + total; } else G.left = Math.max(0, end - performance.now()); sync(); }
function film(on) { // play or stop the how-to video; a game in progress waits, then picks up where it was
  if (on === G.video || (on && counting)) return; G.video = on;
  if (on) { G.filmPause = G.phase !== 'lobby' && !G.paused; if (G.filmPause) return togglePause(); } else if (G.filmPause) { G.filmPause = false; if (G.paused) return togglePause(); }
  sync();
}
function host(m) {
  if (m.c === 'video') return film(!G.video);
  if (G.video && m.c !== 'score') { const waiting = G.filmPause; film(false); if (m.c === 'pause' && waiting) return; }
  if (m.c === 'pause') return togglePause();
  if (m.c === 'score' && T(m.to) && Math.abs(m.d) === 100) { T(m.to).score += m.d; return sync(); }
  if (m.c === 'midnight') return ball();
  if (m.c === 'new') { store.set('duke', null); store.set('dukep', null); return location.reload(); }
  if (G.phase === 'lobby') return; if (G.paused) { G.paused = false; ac && ac.resume(); } G.ch = null;
  if (m.c === 'skip' && ['clue', 'drop', 'board', 'intro'].includes(G.phase)) run(board); if (m.c === 'sideb') run(sideB); if (m.c === 'final') run(final);
}

/* ---------- the picture ---------- */
const url = () => RW.page('duke.html').replace('duke.html', '') + '?room=' + G.room;
function stage(S) {
  const c = S.cur, b = S.buzz;
  if (S.paused) return '<div class="full"><h1>Paused</h1></div>';
  if (S.ch) return `<div class="full"><div class="tag">Challenge!</div><p class="fact">${esc(T(S.ch.team).name)} typed</p><div class="ans" style="color:var(--cream)">${esc(S.ch.text)}</div><p class="q" style="font-size:calc(var(--u)*3)">${esc(T(S.ch.other).name)}, do you allow it?</p></div>`;
  if (S.phase === 'lobby') return `<div class="full"><div class="join">${RW.qr(url())}<div><p>Point your phone's camera at the square, or go to</p><p style="font-weight:800">${esc(url().replace(/^https?:\/\//, '').replace(/\?.*/, ''))}</p><p style="margin-top:3vh">Room code</p><div class="code">${esc(G.room)}</div></div></div><div class="who" style="width:100%">${S.teams.map(t => { const inn = S.players.filter(p => p.team === t.id).map(p => p.name), w = t.roster.filter(n => !inn.includes(n)); return `<div style="--c:${t.color}"><b>${esc(t.name)}</b>${inn.map(esc).join(', ') || 'Nobody yet'}${w.length ? `<br><span style="color:var(--soft)">Waiting for ${w.map(esc).join(', ')}</span>` : ''}</div>`; }).join('')}</div></div>`;
  if (S.phase === 'board' || S.phase === 'intro') return `<div class="board">${S.board.cats.map(n => `<div class="cat">${esc(n)}</div>`).join('')}${S.board.values.map((v, r) => S.board.cats.map((_, k) => S.board.used.includes(k + '-' + r) ? '<div class="tape used"><span class="reels"><i></i><i></i></span></div>' : `<div class="tape">${v}</div>`).join('')).join('')}</div>`;
  if (S.phase === 'drop') return `<div class="full"><h1 style="color:var(--gold)">Confetti Drop</h1><p class="q">${esc(T(c.team).name)}, how much will you risk?</p><p class="fact">${esc(c.cat)}</p></div>`;
  if (S.phase === 'clue') {
    const tag = `<div class="tag">${esc(c.cat)}, ${c.drop ? pts(c.val) + ' at risk' : c.val}</div>`;
    if (S.stage === 'reveal') return `<div class="full">${tag}<p class="fact">${esc(c.q)}</p><div class="ans">${esc(c.answer)}</div><p class="fact">${esc(c.fact)}</p></div>`;
    if (S.stage === 'judged') return `<div class="full">${tag}<p class="fact">${esc(c.q)}</p><div class="msg" style="background:${T(S.typed.team).color};color:var(--dark)">${esc(S.typed.name ? S.typed.name + ', ' : '')}${esc(T(S.typed.team).name)}</div><div class="ans" style="color:var(${S.typed.ok ? '--mint' : '--coral'})">${esc(S.typed.text || 'Out of time')}</div></div>`;
    const w = S.stage === 'type' ? T(c.drop ? c.team : b.winner) : null;
    return `<div class="full">${tag}<div class="q">${esc(c.q)}</div><div class="msg" style="${w ? `background:${w.color};color:var(--dark)` : ''}">${w ? esc(c.drop ? w.name + ': typing…' : (b.name || w.name) + ' is typing…') : S.stage === 'open' ? (b.out.length ? esc(T(1 - b.out[0]).name) + ', steal it!' : 'Buzz now!') : '&nbsp;'}</div></div>`;
  }
  if (S.phase === 'fcat') return `<div class="full"><div class="tag">The Midnight Question</div><h1>${esc(c.cat)}</h1><p class="q" style="font-size:calc(var(--u)*2.8)">Bet on your phones</p><p class="fact">${S.teams.map(t => esc(t.name) + (S.bets[t.id] ? ': locked in' : ': deciding')).join('. ')}</p></div>`;
  if (S.phase === 'fclue') return `<div class="full"><div class="tag">The Midnight Question: ${esc(c.cat)}</div><div class="q">${esc(c.q)}</div><p class="fact">${S.teams.map(t => esc(t.name) + (S.ans[t.id] ? ': answered' : ': thinking')).join('. ')}</p></div>`;
  if (S.phase === 'freveal') { const r = S.reveal; if (!r) return `<div class="full"><div class="tag">The answer</div><div class="ans">${esc(c.answer)}</div><p class="fact">${esc(c.fact)}</p></div>`; const t = T(r.team); return `<div class="full"><div class="msg" style="background:${t.color};color:var(--dark)">${esc(t.name)} said</div><div class="ans" style="color:var(--cream)">${esc(r.a || 'Nothing!')}</div>${r.ok == null ? '' : `<p class="q" style="color:var(${r.ok ? '--mint' : '--coral'})">${r.ok ? 'Right! Plus ' : 'Not quite. Minus '}${pts(r.w)}</p>`}</div>`; }
  if (S.phase === 'done') { const top = Math.max(...S.teams.map(t => t.score)), w = S.teams.filter(t => t.score === top); return `<div class="full"><div class="tag">${w.length > 1 ? "It's a tie" : 'Your 2026 champions'}</div><h1 style="color:${w[0].color}">${w.map(t => esc(t.name)).join(' and ')}</h1><p class="q">${pts(top)} points</p></div>`; }
  return '';
}
function put(id, h) { if (html[id] !== h) { html[id] = h; $(id).innerHTML = h; } }
function draw(S) {
  put('#stage', stage(S)); const f = S.phase === 'clue' ? (S.stage === 'type' ? (S.cur.drop ? S.cur.team : S.buzz.winner) : null) : ['board', 'drop'].includes(S.phase) ? S.picker : null;
  put('#scores', S.phase === 'lobby' ? '' : S.teams.map(t => `<div class="team ${t.id === f ? 'on' : ''} ${S.phase === 'clue' && S.stage !== 'reveal' && S.buzz.out.includes(t.id) ? 'dim' : ''}" style="--c:${t.color}"><span>${esc(t.name)}</span><b>${pts(t.score)}</b></div>`).join(''));
  const v = $('#vid'); if (S.video && v.hidden) { v.hidden = false; v.currentTime = 0; music(0); v.play().catch(() => film(false)); } else if (!S.video && !v.hidden) { v.hidden = true; v.pause(); if (S.phase === 'lobby') music(.16); }
}
$('#vid').onended = () => film(false);
function tone(f, at, len, type = 'triangle', vol = .16) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); }
const snd = { pick() { tone(330, 0, .12); tone(494, .09, .2); }, open() { tone(880, 0, .14, 'sine', .25); }, buzz() { tone(196, 0, .18, 'square', .09); tone(392, .06, .25, 'square', .09); }, right() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .08, .35)); }, wrong() { tone(185, 0, .3, 'sawtooth', .09); tone(139, .22, .5, 'sawtooth', .09); }, time() { [0, .2, .4].forEach(t => tone(247, t, .15, 'square', .08)); }, tick() { tone(660, 0, .09, 'sine'); }, big() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .1, .9)); } };
const mus = new Audio('duke/music.mp3'); mus.loop = true; let musT;
function music(v) { clearInterval(musT); if (v && ac) mus.play().catch(() => {}); musT = setInterval(() => { const d = v - mus.volume; if (Math.abs(d) < .02) { mus.volume = v; clearInterval(musT); if (!v) mus.pause(); } else mus.volume = Math.min(1, Math.max(0, mus.volume + Math.sign(d) * .02)); }, 50); }
mus.volume = 0;
const cv = $('#fx'), cx = cv.getContext('2d');
function confetti(n) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; if (cv.width !== innerWidth) { cv.width = innerWidth; cv.height = innerHeight; } const c = ['#ff7257', '#ffbd3d', '#62d6a8', '#74c8f0', '#f7edd8'], idle = !bits.length; for (let i = 0; i < n; i++) bits.push({ x: Math.random() * cv.width, y: -Math.random() * cv.height * .7, v: 2 + Math.random() * 4, w: 6 + Math.random() * 9, r: Math.random() * 6, s: (Math.random() - .5) * .25, d: Math.random() * 6, c: c[i % 5] }); if (idle) fall(); }
function fall() { cx.clearRect(0, 0, cv.width, cv.height); bits = bits.filter(b => b.y < cv.height + 20); for (const b of bits) { b.y += b.v; b.r += b.s; b.d += .04; cx.save(); cx.translate(b.x + Math.sin(b.d) * 26, b.y); cx.rotate(b.r); cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.w / 4, b.w, b.w / 2); cx.restore(); } if (bits.length) requestAnimationFrame(fall); }
function ball() { // ten-second countdown; the game waits
  if (counting) return; counting = true; const was = G.paused; if (!was) host({ c: 'pause' }); ac && ac.resume(); hush(); if (G.video) film(false); const o = $('#over'); o.hidden = false; let n = 10;
  (function step() { if (n > 0) { o.style.fontSize = ''; o.textContent = n--; snd.tick(); setTimeout(step, 1000); } else { o.style.fontSize = '15vw'; o.textContent = 'Happy New Year!'; speak('newyear'); snd.big(); music(.4); confetti(400); let k = 0; const iv = setInterval(() => { confetti(160); if (++k > 7) clearInterval(iv); }, 1200); setTimeout(() => { o.hidden = true; counting = false; music(G.phase === 'lobby' ? .16 : 0); if (!was && G.paused) host({ c: 'pause' }); }, 15000); } })();
}
function clock() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.ceil((m - n) / 1000), z = x => String(x).padStart(2, '0'), eve = n.getMonth() === 11 && n.getDate() === 31; $('#clock').textContent = eve ? `${Math.floor(s / 3600)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)} until 2027` : ''; if (eve && s === 10) ball(); }
const buf = new Uint8Array(512);
function frame(t) { let lv = 0; if (an) { an.getByteTimeDomainData(buf); let q = 0; for (const x of buf) q += (x - 128) ** 2; lv = Math.min(1, Math.max(0, Math.sqrt(q / 512) / 128 * 5 - .08)); } FACE.draw(t / 1000, lv); const i = $('#bar i'); if (end && !G.paused) i.style.width = Math.max(0, (end - performance.now()) / total * 100) + '%'; else if (!end) i.style.width = 0; requestAnimationFrame(frame); }

/* ---------- start ---------- */
G = Object.assign(fresh(), store.get('duke') || {}); players = store.get('dukep') || {}; G.paused = false; G.video = false; G.filmPause = false; G.ch = null; G.timer = null;
const bytes = fetch('duke/voice.mp3').then(r => r.arrayBuffer()); bytes.then(() => { $('#load').textContent = 'Duke is ready.'; }, () => { $('#load').textContent = "Duke's voice didn't load. Reload the page."; });
FACE.init($('#duke canvas'));
for (const i of [0, 1]) $('#tp' + i).value = ROSTER[i].join(', ');
if (G.phase !== 'lobby') $('#resume').hidden = false;
const readForm = () => clean([0, 1].map(i => $('#tp' + i).value.split(/[,\n]/)));
function adopt() { const n = readForm(); if (JSON.stringify(n) === JSON.stringify(ROSTER)) return; ROSTER = n; store.set('roster', n); if (G.phase === 'lobby') players = {}; }
$('#copy').addEventListener('click', async () => { const l = RW.page('duke.html') + '#players=' + encodeURIComponent(JSON.stringify(readForm())); try { await navigator.clipboard.writeText(l); $('#copy').textContent = 'Link copied'; } catch (e) { prompt('Copy this link', l); } setTimeout(() => { $('#copy').textContent = 'Copy a link with these names'; }, 3000); });
$('#gate form').addEventListener('submit', async e => {
  e.preventDefault(); adopt(); $('#go').disabled = true; $('#load').textContent = 'Warming up…'; try { ac = new AudioContext(); await ac.resume(); an = ac.createAnalyser(); an.fftSize = 512; gain = ac.createGain(); gain.gain.value = 1.15; an.connect(gain).connect(ac.destination); voice = await ac.decodeAudioData(await bytes); } catch (err) { console.error(err); }
  document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); $('#gate').hidden = true;
  net = RW.connect(G.room, 'mc', on, (n, list) => { $('#net').hidden = n > 0; if (location.hash === '#debug') console.log(list.join(', ')); window.LINKS = list; }); net.onup = () => net.send(pub());
  setInterval(clock, 1000); clock(); requestAnimationFrame(frame);
  if (G.phase === 'lobby') { sync(); music(.16); } else if (['clue', 'drop'].includes(G.phase)) { G.used.pop(); run(board); } else if (G.phase === 'done') sync(); else if (G.phase.startsWith('f')) run(final); else run(board);
});
