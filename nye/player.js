const { esc, store, pts } = RW, $ = s => document.querySelector(s), app = $('#app');
let me = store.get('me') || { pid: RW.rid(10), name: '' }, room = (new URLSearchParams(location.search).get('room') || '').toUpperCase(), S = null, net = null, html = '', t0 = 0, openId = 0, early = 0, sent = 0, mine = { w: null, a: null }, timerId = 0, autoT;
const answering = () => S && S.auto && S.phase === 'clue' && S.stage === 'type' && (S.cur.drop ? S.cur.team === me.team : S.buzz.pid === me.pid);
let typedFor = 0, betFor = 0, tools = false, taps = [], endAt = 0;
const team = () => S && S.teams.find(t => t.id === me.team);
function join() {
  store.set('me', me);
  net = RW.connect(room, 'player', on, n => { $('#net').hidden = n > 0; });
  net.onup = hello; setInterval(hello, 15000);
}
function hello() { if (me.name && me.team != null && S && me.room === room) net.send({ t: 'hi', pid: me.pid, name: me.name, team: me.team }); }
function on(s) {
  const first = !S; S = s;
  if (s.game !== me.game) { me.game = s.game; me.team = null; mine = { w: null, a: null }; }
  if (first) hello();
  if (s.buzz && s.buzz.open && s.buzz.id !== openId) { openId = s.buzz.id; t0 = performance.now(); if (navigator.vibrate) navigator.vibrate(40); }
  if (!s.timer) endAt = 0;
  if (s.timer && s.timer.id !== timerId) { timerId = s.timer.id; clearTimeout(autoT); endAt = Date.now() + s.timer.ms; if (s.auto && s.stage === 'type') autoT = setTimeout(() => { const i = $('#ta'); if (i && answering() && i.value.trim()) sendTyped(); }, s.timer.ms - 500); if (s.phase === 'fclue') autoT = setTimeout(() => { const i = $('#fa'); if (i && i.value.trim()) submit(); }, s.timer.ms - 400); }
  draw();
}
function view() {
  if (!room) return `<h1>The Big Rewind 2026</h1><p>Type the four letters on the TV.</p><div><label for="code">Room code</label><input id="code" maxlength="4" autocapitalize="characters" autocomplete="off" style="font-size:34px;letter-spacing:.2em;text-align:center"></div><button class="go" data-a="code">Join the game</button>`;
  if (!S) return `<div class="mid"><h2>Finding room ${esc(room)}</h2><p>If this takes more than a few seconds, check the code with your MC.</p><button class="quiet" data-a="leave">Try another code</button></div>`;
  const t = team();
  const names = S.teams.flatMap(x => x.roster || []);
  if ((!t || !me.ready) && names.length && !me.other) return `<h1>Tap your name</h1>${S.teams.map(x => `<div><label style="color:${x.color}">${esc(x.name)}</label><div class="teams">${(x.roster || []).map(n => `<button style="--c:${x.color}" data-a="iam" data-v="${x.id}" data-n="${esc(n)}">${esc(n)}${S.players.some(p => p.name === n && p.team === x.id) ? ' (in)' : ''}</button>`).join('')}</div></div>`).join('')}<button class="quiet" data-a="other">I'm not on the list</button>`;
  if (!t || !me.ready) return `<h1>Who's playing?</h1><div><label for="nm">Your name</label><input id="nm" maxlength="16" autocomplete="off" value="${esc(me.name)}"></div><div><label>Your team</label><div class="teams">${S.teams.map(x => `<button style="--c:${x.color}" data-a="team" data-v="${x.id}" aria-pressed="${x.id === me.team}">${esc(x.name)}</button>`).join('')}</div></div><button class="go" data-a="ready">I'm in</button>`;
  const head = `<div class="me" style="--c:${t.color}"><span>${esc(me.name)}, ${esc(t.name)}</span><span>${pts(t.score)}</span></div>`;
  if (S.auto) return auto(t, head);
  const mid = (h, p) => head + `<div class="mid"><h2>${h}</h2><p>${p}</p></div>`, b = S.buzz, pick = S.teams.find(x => x.id === S.picker);
  switch (S.phase) {
    case 'lobby': return head + `<div class="mid"><h2>You're in</h2><p>Keep this page open. It turns into your buzzer when the show starts.</p><button class="quiet" data-a="edit">Change name or team</button></div>`;
    case 'board': return mid(pick ? (pick.id === t.id ? 'Your team picks' : esc(pick.name) + ' picks') : 'Get ready', 'Call out a category and a number.');
    case 'drop': return mid('Confetti Drop', S.cur.team === t.id ? 'Only your team plays this one. Tell the MC how much you want to risk.' : 'One team, one question. Sit back and heckle.');
    case 'clue': {
      const q = `<p class="q">${esc(S.cur.q)}</p>`;
      if (S.cur.answer) return mid(esc(S.cur.answer), esc(S.cur.fact));
      if (S.cur.drop) return head + q + `<div class="mid"><p>${S.cur.team === t.id ? 'This one is all yours. Answer out loud.' : 'No buzzing on a Confetti Drop.'}</p></div>`;
      let cls = '', txt = 'Wait for it<small>The buzzer wakes up when the MC finishes reading</small>';
      if (b.winner != null) { if (b.pid === me.pid) { cls = 'mine'; txt = "You're up!<small>Say your answer out loud</small>"; } else { const w = S.teams.find(x => x.id === b.winner); txt = esc(w.id === t.id ? b.name || 'Your team' : w.name) + ' got it'; } }
      else if (b.out.includes(t.id)) txt = 'Out for this one';
      else if (b.open) { if (sent === b.id) txt = 'Checking…'; else { cls = 'open'; txt = 'BUZZ'; } }
      return head + q + `<button id="buzz" class="${cls}" style="--c:${t.color}">${txt}</button>`;
    }
    case 'fcat': { const max = Math.max(t.score, 500);
      return head + `<div class="mid"><p>Midnight Question category</p><h2>${esc(S.cur.cat)}</h2></div>` + (mine.w != null ? `<div class="mid"><h2>${pts(mine.w)} on the line</h2><button class="quiet" data-a="rew">Change it</button></div>` : `<div><label for="fw">Risk how much? Up to ${pts(max)}</label><input id="fw" type="number" inputmode="numeric" min="0" max="${max}"></div><button class="go" data-a="fw">Lock it in</button><p style="color:var(--soft)">One per team. If two of you send one, the last one counts.</p>`); }
    case 'fclue': return head + `<p class="q">${esc(S.cur.q)}</p>` + (mine.a != null ? `<div class="mid"><p>Your answer is in</p><h2>${esc(mine.a)}</h2><button class="quiet" data-a="rea">Change it</button></div>` : `<div><label for="fa">Your team's answer</label><input id="fa" maxlength="80" autocomplete="off"></div><button class="go" data-a="fa">Send answer</button>`);
    case 'freveal': return mid('Eyes on the TV', 'The answers are coming out.');
    case 'done': { const top = Math.max(...S.teams.map(x => x.score)); return mid(t.score === top ? 'You won!' : "That's a wrap", t.score === top ? 'Collect your bragging rights for all of 2027.' : 'There is always next year.'); }
  }
  return head;
}
function auto(t, head) {
  const mid = (h, p, x = '') => head + `<div class="mid"><h2>${h}</h2><p>${p}</p>${x}</div>`, T = id => S.teams.find(x => x.id === id), mineT = S.picker === t.id, b = S.buzz;
  if (tools) return head + `<h2 style="font-size:30px">Host tools</h2><p style="color:var(--soft)">Anyone can open this by tapping their name bar five times.</p><button data-a="h" data-v="pause">${S.paused ? 'Resume the game' : 'Pause the game'}</button><button data-a="h" data-v="skip">Skip this question</button><button data-a="h" data-v="video">${S.video ? 'Stop the how-to video' : 'Play the how-to video on the TV'}</button><a class="btn" href="duke/how-to-play.mp4?v=4" target="_blank" rel="noopener">Watch it on this phone instead</a>${S.teams.map(x => `<div><label>${esc(x.name)}: ${pts(x.score)}</label><div class="teams"><button data-a="h" data-v="score" data-t="${x.id}" data-d="-100">Take away 100</button><button data-a="h" data-v="score" data-t="${x.id}" data-d="100">Add 100</button></div></div>`).join('')}<button data-a="h" data-v="sideb">Jump to Side B</button><button data-a="h" data-v="final">Jump to the Midnight Question</button><button data-a="h" data-v="midnight">Run an early midnight countdown</button><button class="no" data-a="h" data-v="new" data-sure="1">Start a brand-new game</button><button class="go" data-a="tools">Close</button>`;
  if (S.video && S.phase !== 'lobby') return mid('How to play', 'Eyes on the TV. The game picks up right after.');
  if (S.paused) return mid('Paused', 'Duke is adjusting his bow tie.');
  if (S.ch) { if (S.ch.team === t.id) return mid('Challenge sent', `Waiting for ${esc(T(S.ch.other).name)} to decide.`); return head + `<div class="mid"><p>${esc(T(S.ch.team).name)} typed</p><h2>${esc(S.ch.text)}</h2><p>The answer was ${esc(S.ch.a)}. Should it count?</p><button class="yes" data-a="rule" data-v="1">Allow it</button><button class="no" data-a="rule" data-v="0">No way</button></div>`; }
  const miss = (S.miss || []).filter(m => m.team === t.id), chal = miss.map(m => `<button class="quiet" data-a="chal" data-v="${m.id}">Challenge: "${esc(m.text)}" was right</button>`).join('');
  switch (S.phase) {
    case 'lobby': return mid("You're in", 'Keep this page open. It turns into your buzzer.', `<button class="go" data-a="start">Everyone's here. Start the show!</button><button class="quiet" data-a="howto">${S.video ? 'Stop the video' : 'Watch how to play'}</button><button class="quiet" data-a="edit">Change name or team</button>`);
    case 'intro': return mid('Here we go', 'Eyes on Duke.');
    case 'board': return mineT ? head + `<h2 style="font-size:30px">Pick a tile</h2><div class="pick">${S.board.cats.map((c, k) => `<div><b>${esc(c)}</b><span>${S.board.values.map((v, r) => { const id = k + '-' + r, u = S.board.used.includes(id); return `<button ${u ? 'disabled' : ''} data-a="pick" data-v="${id}">${u ? '' : v}</button>`; }).join('')}</span></div>`).join('')}</div>${chal}` : mid('Now picking: ' + esc(T(S.picker).name), 'Get those thumbs ready.', chal);
    case 'drop': { const max = Math.max(t.score, S.cur.max); return S.cur.team === t.id ? head + `<div class="mid"><h2>Confetti Drop!</h2><p>Only your team plays this one.</p></div><div><label for="dw">Risk how much? Up to ${pts(max)}</label><input id="dw" type="number" inputmode="numeric" min="0" max="${max}"></div><button class="go" data-a="dw">Bet it</button>` : mid('Confetti Drop', 'This one is all theirs. Heckle freely.'); }
    case 'clue': {
      const q = `<p class="q">${esc(S.cur.q)}</p>`;
      if (S.stage === 'reveal') return mid(esc(S.cur.answer), esc(S.cur.fact), chal);
      if (S.stage === 'judged') return head + q + `<div class="mid"><p>${esc(T(S.typed.team).name)} said</p><h2 style="color:var(${S.typed.ok ? '--mint' : '--coral'})">${esc(S.typed.text || 'nothing')}</h2></div>`;
      if (answering()) return head + q + (typedFor === S.buzz.id ? '<div class="mid"><h2>Sent!</h2></div>' : `<div><label for="ta">Your answer <span id="cd"></span></label><input id="ta" maxlength="60" autocomplete="off" autocapitalize="off" enterkeyhint="send" style="font-size:26px;padding:20px"></div><button class="go" data-a="ta">Send answer</button><p style="color:var(--soft)">Close spelling counts.</p>`);
      if (S.stage === 'type') return head + q + `<div class="mid"><h2>${S.cur.drop ? esc(T(S.cur.team).name) + ': typing…' : esc(b.name || T(b.winner).name) + ' is typing…'}</h2></div>`;
      if (S.cur.drop) return head + q + `<div class="mid"><p>${S.cur.team === t.id ? 'Listen up. You can type in a moment.' : 'No buzzing on a Confetti Drop.'}</p></div>`;
      let cls = '', txt = 'Wait for it<small>The buzzer wakes up when Duke finishes</small>';
      if (b.out.includes(t.id)) txt = 'Out for this one'; else if (S.stage === 'open' && b.open) { if (sent === b.id) txt = 'Checking…'; else { cls = 'open'; txt = 'BUZZ'; } }
      return head + q + `<button id="buzz" class="${cls}" style="--c:${t.color}">${txt}</button>`;
    }
    case 'fcat': { const max = Math.max(t.score, 500); return head + `<div class="mid"><p>Midnight Question category</p><h2>${esc(S.cur.cat)}</h2></div>` + (S.bets[t.id] ? '<div class="mid"><h2>Your bet is in</h2></div>' : `<div><label for="fw">Risk how much? Up to ${pts(max)}</label><input id="fw" type="number" inputmode="numeric" min="0" max="${max}"></div><button class="go" data-a="afw">Lock it in</button><p style="color:var(--soft)">One bet per team, so agree first.</p>`); }
    case 'fclue': return head + `<p class="q">${esc(S.cur.q)}</p>` + (S.ans[t.id] ? '<div class="mid"><h2>Your answer is in</h2></div>' : `<div><label for="fa">Your team's answer <span id="cd"></span></label><input id="fa" maxlength="80" autocomplete="off"></div><button class="go" data-a="fa">Send answer</button><p style="color:var(--soft)">One answer per team, so agree first.</p>`);
    case 'freveal': return mid('Eyes on the TV', 'The answers are coming out.', chal);
    case 'done': { const top = Math.max(...S.teams.map(x => x.score)); return mid(t.score === top ? 'You won!' : "That's a wrap", t.score === top ? 'Collect your bragging rights for all of 2027.' : 'There is always next year.'); }
  }
  return head;
}
function sendTyped() { const v = $('#ta').value.trim(); if (!v || !answering()) return; typedFor = S.buzz.id; net.send({ t: 'ans', pid: me.pid, team: me.team, id: S.buzz.id, v }); draw(); }
function draw() {
  const h = view(); if (h === html) return; const f = document.activeElement, id = f && f.id, val = id && f.matches('input') ? f.value : null;
  html = h; app.innerHTML = h; $('#foot').hidden = !!(S && me.ready);
  const n = val != null && document.getElementById(id); if (n) { n.value = val; n.focus({ preventScroll: true }); } else { const ta = $('#ta'); if (ta) ta.focus(); }
}
setInterval(() => { const c = $('#cd'); if (c && endAt) c.textContent = '(' + Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) + ' seconds)'; }, 250);
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ta') sendTyped(); });
app.addEventListener('click', e => { if (S && S.auto && e.target.closest('.me')) { const n = Date.now(); taps = taps.filter(x => n - x < 2500).concat(n); if (taps.length >= 5) { taps = []; tools = true; draw(); } } });
function submit() { const v = $('#fa').value.trim(); if (!v) return; mine.a = v; net.send({ t: 'fa', pid: me.pid, team: me.team, v }); draw(); }
app.addEventListener('pointerdown', e => {
  const z = e.target.closest('#buzz'); if (!z || !S || !S.buzz) return; e.preventDefault();
  const b = S.buzz, now = performance.now();
  if (b.open && b.winner == null && !b.out.includes(me.team) && sent !== b.id && now > early) { sent = b.id; net.send({ t: 'buzz', pid: me.pid, name: me.name, team: me.team, id: b.id, rt: Math.round(now - t0) }); if (navigator.vibrate) navigator.vibrate(80); draw(); }
  else if (!b.open && b.winner == null) early = now + 500; // jumping the gun costs half a second
});
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'code') { const v = $('#code').value.toUpperCase().replace(/[^A-Z]/g, ''); if (v.length !== 4) return $('#code').focus(); const u = new URL(location.href); u.searchParams.set('room', v); location.href = u; }
  if (a === 'leave') { const u = new URL(location.href); u.searchParams.delete('room'); location.href = u; }
  if (a === 'team') { me.name = $('#nm').value; me.team = +b.dataset.v; draw(); }
  if (a === 'ready') { const n = $('#nm').value.trim(); if (!n) return $('#nm').focus(); if (!team()) { b.textContent = 'Pick a team first'; return; } me.name = n; me.room = room; me.ready = true; store.set('me', me); hello(); draw(); }
  if (a === 'iam') { me.name = b.dataset.n; me.team = +b.dataset.v; me.room = room; me.ready = true; store.set('me', me); hello(); draw(); }
  if (a === 'other') { me.other = true; draw(); }
  if (a === 'edit') { me.ready = false; me.other = false; draw(); }
  if (a === 'fw') { const max = Math.max(team().score, 500), v = Math.round(+$('#fw').value); if ($('#fw').value === '' || !(v >= 0 && v <= max)) return $('#fw').focus(); mine.w = v; net.send({ t: 'fw', pid: me.pid, team: me.team, v }); draw(); }
  const say = m => net.send({ pid: me.pid, team: me.team, name: me.name, ...m });
  if (a === 'start') say({ t: 'start' }); if (a === 'howto') say({ t: 'howto' }); if (a === 'pick') say({ t: 'pick', v: b.dataset.v }); if (a === 'ta') sendTyped(); if (a === 'chal') say({ t: 'chal', id: +b.dataset.v }); if (a === 'rule') say({ t: 'rule', v: +b.dataset.v });
  if (a === 'tools') { tools = false; draw(); }
  if (a === 'h') { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Tap again to erase everything'; return; } say({ t: 'host', c: b.dataset.v, to: +b.dataset.t, d: +b.dataset.d }); if (!['score', 'pause', 'video'].includes(b.dataset.v)) { tools = false; draw(); } }
  if (a === 'dw' || a === 'afw') { const i = $(a === 'dw' ? '#dw' : '#fw'), v = Math.round(+i.value); if (i.value === '' || !(v >= 0 && v <= +i.max)) return i.focus(); say({ t: a === 'dw' ? 'bet' : 'fw', v }); b.textContent = 'Sending…'; }
  if (a === 'rew') { mine.w = null; draw(); } if (a === 'rea') { mine.a = null; draw(); } if (a === 'fa') submit();
});
if (me.room !== room) { me.ready = false; me.team = null; me.game = null; }
draw(); if (room) join();
