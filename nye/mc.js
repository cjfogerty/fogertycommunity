const { esc, store, pts } = RW, $ = s => document.querySelector(s), Q = window.SHOW;
const COLORS = ['#74c8f0', '#ff7257', '#ffbd3d', '#62d6a8'], NAMES = ['Boys', 'Girls', 'Gold Team', 'Mint Team'];
const ROSTER = [['Ben', 'Micah', 'Casey', 'Peter'], ['Jess', 'Melissa', 'Alyssa', 'Mariglenn'], [], []];
let G, hist = [], players = {}, pend = null, closeT, timerEnd = 0, seq = 0;
const T = id => G.teams.find(t => t.id === id), R = () => Q.rounds[G.round], clue = () => R().cats[G.k].c[G.r], uid = () => Date.now() + Math.floor(Math.random() * 900);
function fresh() { return { v: 2, room: RW.rid(4), game: uid(), phase: 'lobby', round: 0, used: [], drops: [], teams: [0, 1].map(i => ({ id: i, name: NAMES[i], color: COLORS[i], score: 0 })), picker: 0, buzz: null, timer: null, k: 0, r: 0, val: 0, drop: false, shown: false, minus: true, fw: {}, fa: {}, ri: -1, rs: {}, ball: 0, fx: null }; }
function hide(round) { const n = Q.rounds[round].drops, d = new Set(); while (d.size < n) { const k = Math.floor(Math.random() * 5); if (![...d].some(x => x[0] == k)) d.add(k + '-' + (1 + Math.floor(Math.random() * 4))); } return [...d]; }
const order = () => [...G.teams].sort((a, b) => a.base - b.base);
function pub() { // what the TV and phones may see: never an answer before it is revealed
  const o = { seq: seq = Math.max(seq + 1, Date.now()), game: G.game, phase: G.phase, teams: G.teams.map(({ id, name, color, score }) => ({ id, name, color, score, ...(G.phase === 'lobby' || G.phase === 'board' ? { roster: ROSTER[id] } : {}) })), picker: G.picker, ball: G.ball, fx: G.fx, timer: G.timer, buzz: G.buzz || { id: 0, open: false, winner: null, out: [] }, players: Object.values(players).map(({ name, team }) => ({ name, team })) };
  if (G.phase === 'board') o.board = { cats: R().cats.map(c => c.name), values: R().values, used: G.used };
  if (G.phase === 'drop') o.cur = { cat: R().cats[G.k].name, team: G.picker };
  if (G.phase === 'clue') o.cur = { cat: R().cats[G.k].name, val: G.val, q: clue().q, drop: G.drop, team: G.drop ? G.picker : null, ...(G.shown ? { answer: clue().a, fact: clue().f } : {}) };
  if (G.phase === 'fcat') o.cur = { cat: Q.final.cat };
  if (G.phase === 'fclue') o.cur = { cat: Q.final.cat, q: Q.final.q };
  if (G.phase === 'freveal' && G.ri >= 0) { const t = order()[G.ri]; o.reveal = { team: t.id, a: G.fa[t.id] || '', w: G.fw[t.id] || 0, ok: G.rs[t.id] ?? null }; }
  if (G.phase === 'done') o.cur = G.rs && Object.keys(G.rs).length ? { answer: Q.final.a, fact: Q.final.f } : {};
  return o;
}
function sync() { store.set('mc', G); store.set('mcp', players); net && net.send(pub()); draw(); }
function act(f) { hist.push(JSON.stringify(G)); if (hist.length > 40) hist.shift(); G.fx = null; f(); sync(); }
function timer(ms) { G.timer = ms ? { id: uid(), ms } : null; timerEnd = ms ? Date.now() + ms : 0; clearTimeout(closeT); }
function openBuzz() { pend = null; G.buzz = { id: uid(), open: true, winner: null, name: '', pid: '', out: (G.buzz && G.buzz.out) || [] }; timer(15000); const id = G.buzz.id; closeT = setTimeout(() => { if (G.buzz && G.buzz.id === id && G.buzz.open) { G.buzz.open = false; G.timer = null; sync(); } }, 15300); }
function win(team, name, pid) { Object.assign(G.buzz, { open: false, winner: team, name: name || '', pid: pid || '' }); timer(12000); }
function fx(k) { G.fx = { id: uid(), k }; }
function on(m) {
  const team = T(m.team); if (!team || typeof m.pid !== 'string') return;
  if (m.t === 'hi') { const p = players[m.pid], name = String(m.name).slice(0, 16), chg = !p || p.name !== name || p.team !== m.team; players[m.pid] = { name, team: m.team, at: Date.now() }; if (chg) sync(); }
  if (m.t === 'buzz' && G.buzz && G.buzz.open && m.id === G.buzz.id && !G.buzz.out.includes(m.team)) {
    // Each phone times its own reaction. Wait a beat, then take the fastest, so slow wifi doesn't decide it.
    const x = { team: m.team, name: String(m.name).slice(0, 16), pid: m.pid, rt: Math.max(0, +m.rt || 0) };
    if (pend) { pend.push(x); return; } const id = m.id, list = pend = [x];
    setTimeout(() => { if (pend !== list) return; pend = null; if (!G.buzz || G.buzz.id !== id || !G.buzz.open) return; list.sort((a, b) => a.rt - b.rt); act(() => win(list[0].team, list[0].name, list[0].pid)); }, 350);
  }
  if (m.t === 'fw' && G.phase === 'fcat') { G.fw[m.team] = clampW(team, m.v); sync(); }
  if (m.t === 'fa' && (G.phase === 'fclue')) { G.fa[m.team] = String(m.v).slice(0, 80); sync(); }
}
const clampW = (t, v) => Math.min(Math.max(t.score, 500), Math.max(0, Math.round(+v) || 0));
const say = (t, label = 'Read aloud') => `<div class="say"><small>${label}</small><p>${esc(t)}</p></div>`;
const ans = c => `<div class="ans"><b>${esc(c.a)}</b>${c.ok ? `<p>Also accept: ${esc(c.ok)}</p>` : ''}</div>`;
const btn = (a, t, c = '', v = '') => `<button class="${c}" data-a="${a}" data-v="${v}">${t}</button>`;
const joinUrl = () => RW.page('index.html').replace('index.html', '') + '?room=' + G.room;
function view() {
  const extras = `<details id="more"><summary>More controls</summary><div class="row">${btn('ball', 'Run a midnight countdown on the TV', 'quiet')}${G.phase === 'lobby' ? '' : btn('skip', G.round === 0 && !G.phase.startsWith('f') && G.phase !== 'done' ? 'Skip to Side B' : 'Skip to the Midnight Question', 'quiet')}</div><div class="row"><div class="qr">${RW.qr(joinUrl())}</div><div><p class="soft">Late arrivals can scan this or use room</p><div class="code">${G.room}</div></div></div>${btn('new', 'Start a brand-new game', 'quiet')}</details>`;
  if (G.phase === 'lobby') return `<div class="row" style="align-items:center"><div><p class="soft">Room code</p><div class="code">${G.room}</div></div><div class="qr">${RW.qr(joinUrl())}</div></div>
    <p>On the TV or the laptop you're casting, open <b>${esc(RW.page('tv.html').replace(/^https?:\/\//, ''))}</b> and enter the code. Players scan the square on the TV. Keep this screen to yourself: it has the answers.</p>
    <div><label>Teams</label><div style="display:grid;gap:8px">${G.teams.map(t => `<div class="inrow" style="--c:${t.color}"><i></i><input id="tn${t.id}" data-n="${t.id}" aria-label="Team ${t.id + 1} name" maxlength="18" value="${esc(t.name)}"></div>`).join('')}</div><div class="row" style="margin-top:10px">${G.teams.length < 4 ? btn('addteam', 'Add a team', 'quiet') : ''}${G.teams.length > 2 ? btn('delteam', 'Remove last team', 'quiet') : ''}</div></div>
    <label class="chk"><input type="checkbox" id="minus" ${G.minus ? 'checked' : ''}>Wrong answers lose points</label>
    <p><b>${Object.keys(players).length} joined.</b> <span class="soft">${Object.values(players).map(p => esc(p.name)).join(', ')}</span></p>${say(Q.rounds[0].intro, 'Your opening')}${btn('start', 'Start the show', 'go big')}${extras}`;
  if (G.phase === 'board') { const left = 25 - G.used.length, r = R();
    return (left === 25 && G.round ? say(r.intro, 'Your Side B opening') : '') + `<div><p class="soft" style="margin-bottom:8px">Who picks?</p><div class="row">${G.teams.map(t => `<button class="t ${t.id === G.picker ? 'pick' : ''}" style="--c:${t.color};flex-basis:90px" data-a="picker" data-v="${t.id}">${esc(t.name)}</button>`).join('')}</div></div>
    <div class="grid">${r.cats.map(c => `<span>${esc(c.name)}</span>`).join('')}${r.values.map((v, i) => r.cats.map((_, k) => { const id = k + '-' + i, u = G.used.includes(id); return `<button ${u ? 'disabled' : ''} class="${u ? 'used' : G.drops.includes(id) ? 'drop' : ''}" data-a="tile" data-v="${id}">${v}</button>`; }).join('')).join('')}</div>
    <p class="soft">Gold tiles hide a Confetti Drop. Only you can see them.</p>${left === 0 ? btn('skip', G.round ? 'Go to the Midnight Question' : 'Flip to Side B', 'go big') : ''}${extras}`; }
  if (G.phase === 'drop') { const t = T(G.picker), max = Math.max(t.score, Math.max(...R().values)); return say(`Confetti Drop! ${t.name}, this question is yours alone. You can risk anything up to ${pts(max)}. What will it be?`) + `<div><label for="wg">${esc(t.name)}'s wager, up to ${pts(max)}</label><input id="wg" type="number" inputmode="numeric" min="0" max="${max}"></div>` + btn('wager', 'Show the question', 'go big'); }
  if (G.phase === 'clue') { const c = clue(), b = G.buzz, w = G.drop ? T(G.picker) : b.winner != null ? T(b.winner) : null;
    const head = `<p class="soft">${esc(R().cats[G.k].name)}, ${pts(G.val)}${G.drop ? ' wagered' : ''}</p>` + (c.mc ? `<p class="note">${esc(c.mc)}</p>` : '');
    if (G.shown) return head + ans(c) + say(c.f, 'Then tell them') + btn('back', 'Back to the board', 'go big');
    let ctl = '';
    if (w) ctl = `<p style="font-size:22px;font-weight:800;color:${w.color}">${esc(b.name ? b.name + ', ' : '')}${esc(w.name)}</p><div class="row">${btn('right', 'Right<br>+' + pts(G.val), 'yes big')}${btn('wrong', 'Wrong' + (G.minus || G.drop ? '<br>−' + pts(G.val) : ''), 'no big')}</div>`;
    else ctl = (b.open ? `<button class="big" disabled>Buzzers are live</button>` : btn('open', b.id ? 'Open the buzzers again' : 'Open the buzzers', 'go big')) + `<div><p class="soft" style="margin-bottom:8px">No phones? Tap whoever answered first.</p><div class="row">${G.teams.filter(t => !b.out.includes(t.id)).map(t => `<button class="t" style="--c:${t.color};flex-basis:90px" data-a="manual" data-v="${t.id}">${esc(t.name)}</button>`).join('')}</div></div>` + btn('reveal', 'Nobody has it, show the answer', 'quiet');
    return head + say(c.q) + ans(c) + ctl; }
  if (G.phase === 'fcat') return say(Q.final.intro) + say(`The category is ${Q.final.cat}.`) + `<div><label>Wagers</label><p class="soft" style="margin-bottom:8px">These fill in from the phones. Type one yourself if a team needs it.</p><div style="display:grid;gap:8px">${G.teams.map(t => `<div class="inrow" style="--c:${t.color}"><i></i><input id="fw${t.id}" data-fw="${t.id}" type="number" inputmode="numeric" aria-label="${esc(t.name)} wager" placeholder="${esc(t.name)}, up to ${pts(Math.max(t.score, 500))}" value="${G.fw[t.id] ?? ''}"></div>`).join('')}</div></div>` + btn('fshow', 'Show the question', 'go big') + extras;
  if (G.phase === 'fclue') return say(Q.final.q) + ans(Q.final) + `<div><label>Answers</label><div style="display:grid;gap:8px">${G.teams.map(t => `<div class="inrow" style="--c:${t.color}"><i></i><input id="fa${t.id}" data-fa="${t.id}" aria-label="${esc(t.name)} answer" placeholder="${esc(t.name)}: waiting" value="${esc(G.fa[t.id] || '')}"></div>`).join('')}</div></div>` + btn('freveal', 'Start revealing answers', 'go big');
  if (G.phase === 'freveal') { const o = order(); if (G.ri < 0) return say("Pencils down. Let's see what you wrote, starting with the team in last place.") + btn('fnext', `Reveal ${esc(o[0].name)}`, 'go big'); const t = o[G.ri], done = G.rs[t.id] != null;
    return ans(Q.final) + `<p style="font-size:22px;font-weight:800;color:${t.color}">${esc(t.name)} said: ${esc(G.fa[t.id] || 'nothing')}</p><p class="soft">Risked ${pts(G.fw[t.id] || 0)}</p>` + (done ? btn('fnext', G.ri + 1 < o.length ? `Reveal ${esc(o[G.ri + 1].name)}` : 'Crown the champions', 'go big') : `<div class="row">${btn('fright', 'Right', 'yes big')}${btn('fwrong', 'Wrong', 'no big')}</div>`); }
  if (G.phase === 'done') { const top = Math.max(...G.teams.map(t => t.score)), w = G.teams.filter(t => t.score === top); return (w.length > 1 ? `<p class="note">It's a tie. Use the tiebreaker, then tap the winner's score below to add a point.</p>` + say(Q.tie.q, 'Tiebreaker') + ans(Q.tie) : say(`Ladies and gentlemen, your champions of 2026: ${w[0].name}, with ${pts(top)} points! Thank you all for playing, and happy New Year.`)) + extras; }
}
let html = '', barHtml = '';
function draw() {
  const h = view(); if (h !== html) { html = h; const f = document.activeElement, id = f && f.id, open = $('#more') && $('#more').open, pos = id && f.matches('input:not([type=number]):not([type=checkbox])') ? f.selectionStart : null, keep = id === 'wg' ? f.value : null;
    $('#app').innerHTML = h; if (open && $('#more')) $('#more').open = true; const n = id && document.getElementById(id); if (n && n.matches('input')) { n.focus({ preventScroll: true }); if (pos != null) n.setSelectionRange(pos, pos); if (keep != null) n.value = keep; } }
  const b = G.phase === 'lobby' ? '' : G.teams.map(t => `<button style="--c:${t.color}" data-a="score" data-v="${t.id}" aria-label="Adjust ${esc(t.name)} score">${esc(t.name)}<b>${pts(t.score)}</b></button>`).join(''); if (b !== barHtml) { barHtml = b; $('#bar').innerHTML = b; } $('#bar').hidden = !b; $('#undo').disabled = !hist.length;
}
function startRound(i) { G.round = i; G.used = []; G.drops = hide(i); G.phase = 'board'; if (i) G.picker = [...G.teams].sort((a, b) => a.score - b.score)[0].id; timer(0); G.buzz = null; }
function ask(html, yes) { const d = $('#dlg'); d.innerHTML = html; d.onclick = e => { const b = e.target.closest('button'); if (!b) return; d.close(); if (b.dataset.y != null) yes(b.dataset.y); }; d.showModal(); }
const A = {
  undo() { if (!hist.length) return; const ball = G.ball; G = JSON.parse(hist.pop()); G.ball = ball; G.fx = null; if (G.buzz && G.buzz.open) { G.buzz.open = false; } timer(0); pend = null; sync(); },
  start() { act(() => startRound(0)); },
  addteam() { act(() => { const i = G.teams.length; G.teams.push({ id: i, name: NAMES[i], color: COLORS[i], score: 0 }); }); },
  delteam() { act(() => { const t = G.teams.pop(); for (const p in players) if (players[p].team === t.id) delete players[p]; }); },
  picker(v) { act(() => { G.picker = +v; }); },
  tile(v) { act(() => { const [k, r] = v.split('-').map(Number); G.k = k; G.r = r; G.val = R().values[r]; G.used.push(v); G.shown = false; G.buzz = { id: 0, open: false, winner: null, name: '', pid: '', out: [] }; G.drop = G.drops.includes(v); G.phase = G.drop ? 'drop' : 'clue'; if (G.drop) fx('big'); }); },
  wager() { const t = T(G.picker), max = Math.max(t.score, Math.max(...R().values)), i = $('#wg'), v = Math.round(+i.value); if (i.value === '' || !(v >= 0 && v <= max)) return i.focus(); act(() => { G.val = v; G.phase = 'clue'; timer(30000); }); },
  open() { act(openBuzz); }, manual(v) { act(() => win(+v)); },
  right() { act(() => { const t = T(G.drop ? G.picker : G.buzz.winner); t.score += G.val; G.picker = t.id; G.shown = true; timer(0); fx('right'); }); },
  wrong() { act(() => { const t = T(G.drop ? G.picker : G.buzz.winner); if (G.minus || G.drop) t.score -= G.val; if (G.drop) { G.shown = true; timer(0); } else { G.buzz.out.push(t.id); if (G.buzz.out.length >= G.teams.length) { G.shown = true; G.buzz.winner = null; timer(0); } else openBuzz(); } fx('wrong'); }); },
  reveal() { act(() => { G.shown = true; G.buzz.open = false; timer(0); }); },
  back() { act(() => { G.phase = 'board'; G.buzz = null; timer(0); }); },
  skip() { const toB = G.round === 0 && !G.phase.startsWith('f') && G.phase !== 'done', go = () => act(() => { if (toB) startRound(1); else { G.phase = 'fcat'; G.fw = {}; G.fa = {}; G.rs = {}; G.ri = -1; G.buzz = null; timer(0); } }); if (G.phase === 'board' && G.used.length === 25) go(); else ask(`<p>${toB ? 'Leave Side A and go to Side B?' : 'Go to the Midnight Question now?'}</p><div class="row"><button data-y>Yes, go</button><button>Stay here</button></div>`, go); },
  fshow() { act(() => { G.phase = 'fclue'; G.teams.forEach(t => G.fw[t.id] = clampW(t, G.fw[t.id])); timer(45000); }); },
  freveal() { act(() => { G.teams.forEach(t => t.base = t.score); G.phase = 'freveal'; G.ri = -1; timer(0); }); },
  fnext() { act(() => { if (G.ri + 1 < G.teams.length) G.ri++; else { G.phase = 'done'; fx('big'); } }); },
  fright() { act(() => { const t = order()[G.ri]; t.score += G.fw[t.id] || 0; G.rs[t.id] = true; fx('right'); }); },
  fwrong() { act(() => { const t = order()[G.ri]; t.score -= G.fw[t.id] || 0; G.rs[t.id] = false; fx('wrong'); }); },
  score(v) { const t = T(+v); ask(`<p>Adjust ${esc(t.name)}, now at ${pts(t.score)}</p><div class="row">${[-500, -100, -1, 1, 100, 500].map(n => `<button data-y="${n}" style="flex-basis:90px">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}</div><div class="row"><button>Cancel</button></div>`, n => act(() => { t.score = T(+v).score; T(+v).score += +n; })); },
  ball() { ask(`<p>This fills the TV with a ten-second countdown and confetti. Good for an early midnight. Run it?</p><div class="row"><button data-y>Run it</button><button>Not yet</button></div>`, () => { G.ball = uid(); sync(); }); },
  new() { ask(`<p>This erases all scores and makes a new room code. The TV and every phone will have to rejoin.</p><div class="row"><button data-y>Erase and restart</button><button>Keep playing</button></div>`, () => { store.set('mc', null); store.set('mcp', null); location.reload(); }); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset.v); });
document.addEventListener('change', e => { const i = e.target; if (i.id === 'minus') { G.minus = i.checked; sync(); } });
let deb; document.addEventListener('input', e => { const d = e.target.dataset; if (d.n != null) T(+d.n).name = e.target.value.trim() || NAMES[d.n]; else if (d.fw != null) { if (e.target.value === '') delete G.fw[d.fw]; else G.fw[d.fw] = clampW(T(+d.fw), e.target.value); } else if (d.fa != null) G.fa[d.fa] = e.target.value; else return; clearTimeout(deb); deb = setTimeout(() => { store.set('mc', G); net.send(pub()); }, 400); });
setInterval(() => { const l = Math.ceil((timerEnd - Date.now()) / 1000), e = $('#tm'); e.hidden = !(G.timer && l > -4); e.textContent = l > 0 ? l + ' seconds left' : "Time's up"; }, 250);
G = store.get('mc') || fresh(); players = store.get('mcp') || {}; if (G.phase === 'lobby' && G.v !== 2) { G.teams = fresh().teams; G.picker = 0; G.v = 2; players = {}; } if (G.buzz && G.buzz.open) G.buzz.open = false; G.timer = null;
let net = RW.connect(G.room, 'mc', on, (n, list) => { const e = $('#net'); e.className = 'dot' + (n ? '' : ' off'); e.textContent = location.hash === '#debug' ? list.join(', ') : n ? `Live, ${n} link${n > 1 ? 's' : ''}` : 'Reconnecting…'; }); net.onup = () => net.send(pub()); sync();
