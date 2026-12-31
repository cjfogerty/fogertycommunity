const { esc, store, pts } = RW, $ = s => document.querySelector(s), app = $('#app');
let me = store.get('me') || { pid: RW.rid(10), name: '' }, room = (new URLSearchParams(location.search).get('room') || '').toUpperCase(), S = null, net = null, html = '', t0 = 0, openId = 0, early = 0, sent = 0, mine = { w: null, a: null }, timerId = 0, autoT;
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
  if (s.timer && s.timer.id !== timerId) { timerId = s.timer.id; clearTimeout(autoT); if (s.phase === 'fclue') autoT = setTimeout(() => { const i = $('#fa'); if (i && i.value.trim()) submit(); }, s.timer.ms - 400); }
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
function draw() { const h = view(); if (h === html) return; html = h; app.innerHTML = h; $('#foot').hidden = !!(S && me.ready); }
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
  if (a === 'rew') { mine.w = null; draw(); } if (a === 'rea') { mine.a = null; draw(); } if (a === 'fa') submit();
});
if (me.room !== room) { me.ready = false; me.team = null; me.game = null; }
draw(); if (room) join();
