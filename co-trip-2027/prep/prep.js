(function () {
  'use strict';
  const P = window.PREP;
  const SHARED = 'cotrip2027'; // The planner's own storage: who you are and the group code live there.
  const STORE = 'cotrip2027-prep';
  const TABS = { train: 'Train', moves: 'Moves', progress: 'Progress', plan: 'The plan' };
  const REST = 45;
  const WEEKS = P.weeks.length;
  const need = (w) => (w === P.tripWeek ? 1 : 3);
  const level = (w) => P.weeks[w - 1];
  const day = (y, m, d) => new Date(y, m, d);
  const monday = (w) => day(P.firstMonday[0], P.firstMonday[1], P.firstMonday[2] + 7 * (w - 1));
  const short = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const daysTo = (d) => { const n = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
  const thisWeek = () => Math.max(1, Math.min(WEEKS, Math.floor(-daysTo(monday(1)) / 7) + 1));

  // ---------- Saved progress ----------
  // Everything read from this phone or the group passes through here, so a bad value can't break the page.
  function clean(raw) {
    const out = { weeks: {} };
    if (!raw || typeof raw !== 'object') return out;
    for (let w = 1; w <= WEEKS; w++) {
      const r = raw.weeks && raw.weeks[w];
      if (!r || typeof r !== 'object') continue;
      const week = { s: [0, 1, 2].map((i) => (r.s && r.s[i] ? 1 : 0)), at: Number(r.at) || 0 };
      if (P.feels[r.f]) week.f = Number(r.f);
      const t = {};
      for (const k of Object.keys(P.tests)) { const n = Math.round(Number(r.t && r.t[k])); if (n > 0 && n < 1000) t[k] = n; }
      if (Object.keys(t).length) week.t = t;
      out.weeks[w] = week;
    }
    if (raw.ride && typeof raw.ride === 'object') out.ride = { on: raw.ride.on ? 1 : 0, at: Number(raw.ride.at) || 0 };
    return out;
  }
  // Week by week, the newer entry wins. Two phones can then never wipe each other's weeks.
  function merge(a, b) {
    const out = { weeks: {} };
    for (let w = 1; w <= WEEKS; w++) { const [x, y] = [a.weeks[w], b.weeks[w]]; const pick = !x ? y : !y ? x : y.at > x.at ? y : x; if (pick) out.weeks[w] = pick; }
    const ride = !a.ride ? b.ride : !b.ride ? a.ride : b.ride.at > a.ride.at ? b.ride : a.ride;
    if (ride) out.ride = ride;
    return out;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  const state = { me: '', code: '', prep: {}, dirty: {}, kit: 'body', sarge: true, music: true, tab: 'train', week: thisWeek(), session: 0, url: '', bad: false, askCode: false };
  for (const p of P.people) state.prep[p] = clean(null);

  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  function readLocal() {
    const shared = read(SHARED), own = read(STORE);
    if (P.people.includes(shared.me)) state.me = shared.me;
    if (typeof shared.code === 'string') state.code = shared.code.slice(0, 80);
    if (P.kits[own.kit]) state.kit = own.kit;
    state.sarge = own.sarge !== false; state.music = own.music !== false;
    for (const p of P.people) { state.prep[p] = clean(own.prep && own.prep[p]); if (own.dirty && own.dirty[p]) state.dirty[p] = true; }
  }
  function writeLocal() {
    try {
      localStorage.setItem(STORE, JSON.stringify({ kit: state.kit, sarge: state.sarge, music: state.music, prep: state.prep, dirty: state.dirty }));
      localStorage.setItem(SHARED, JSON.stringify({ ...read(SHARED), me: state.me, code: state.code }));
      return true;
    } catch { return false; }
  }

  function setStatus(message, bad = false) {
    state.bad = bad;
    const n = document.getElementById('status');
    n.textContent = message; n.className = bad ? 'bad' : '';
    document.getElementById('refresh').hidden = !bad;
  }

  async function call(body) {
    // Sent as plain text so the browser doesn't make an extra check request first.
    const res = await fetch(state.url, { method: 'POST', body: JSON.stringify({ ...body, code: state.code }), signal: AbortSignal.timeout(20000) });
    const data = await res.json();
    if (!data.ok) throw Object.assign(new Error(data.error), { code: data.error });
    return data.plans;
  }

  // Progress is stored inside each person's saved trip plan. The plan is read right before each save and sent back untouched.
  function take(plans) {
    for (const p of P.people) {
      const theirs = clean(plans[p] && plans[p].prep);
      if (p === state.me || state.dirty[p]) {
        state.prep[p] = merge(theirs, state.prep[p]);
        if (same(state.prep[p], theirs)) delete state.dirty[p]; else state.dirty[p] = true;
      } else state.prep[p] = theirs;
    }
    state.askCode = false;
    writeLocal();
  }

  let saving = false, timer;
  async function sync() {
    if (!state.url || saving) return;
    if (!state.code) { state.askCode = true; setStatus(state.me ? 'Saved on this phone only.' : ''); notice(); return; }
    saving = true;
    let ok = false;
    try {
      let plans = await call({ action: 'load' });
      take(plans);
      for (const p of P.people.filter((x) => state.dirty[x])) {
        plans = await call({ action: 'save', person: p, plan: { ...(plans[p] || {}), prep: state.prep[p] } });
        take(plans);
      }
      ok = true;
      setStatus(state.me ? 'Saved for the group.' : 'Up to date.');
    } catch (err) {
      if (err.code === 'code') { state.askCode = true; setStatus('That group code was not right.', true); }
      else if (err.code === 'size') setStatus('Too much saved text. Shorten the notes in your trip plan.', true);
      else setStatus(state.me ? "Saved on this phone. Couldn't reach the group yet." : "Couldn't load the group's progress.", true);
    } finally { saving = false; }
    const typing = document.activeElement && document.activeElement.matches('#view input, #notice input');
    if (typing) { if (ok) notice(); } else render();
    if (ok && P.people.some((p) => state.dirty[p])) queue();
  }
  function queue() { clearTimeout(timer); timer = setTimeout(sync, 900); }

  function edit(fn, redraw = true) {
    if (!state.me) return;
    fn(state.prep[state.me]);
    state.dirty[state.me] = true;
    const kept = writeLocal();
    setStatus(!kept ? "This browser won't save on this phone." : state.code ? 'Saving…' : 'Saved on this phone only.', !kept);
    queue();
    if (redraw) render();
  }
  const editWeek = (w, fn, redraw) => edit((d) => { const x = d.weeks[w] || { s: [0, 0, 0], at: 0 }; fn(x); x.at = Date.now(); d.weeks[w] = x; }, redraw);
  const weekOf = (p, w) => state.prep[p].weeks[w];
  const count = (p, w) => { const x = weekOf(p, w); return x ? Math.min(need(w), x.s[0] + x.s[1] + x.s[2]) : 0; };

  // ---------- Sound ----------
  // One player each for the Sarge and the music. Phones only allow sound on players that a tap has started.
  const sound = (() => {
    let voice, music, playing = '', shown = null;
    const ready = () => {
      if (voice) return;
      voice = new Audio(); music = new Audio('audio/loop.mp3'); music.loop = true; music.preload = 'none';
      voice.onended = voice.onpause = () => { playing = ''; duck(); paint(); };
    };
    const duck = () => { if (music) music.volume = playing ? 0.35 : 1; };
    const paint = () => { for (const b of document.querySelectorAll('[data-clip]')) { const on = b.dataset.clip === playing; b.replaceChildren(icon(on ? 'stop' : 'play')); b.setAttribute('aria-label', on ? 'Stop' : b.dataset.label); } };
    return {
      say(id) {
        ready();
        voice.src = `audio/${id}.mp3`;
        const p = voice.play(); playing = id; duck(); paint();
        p.catch((e) => { if (e.name === 'AbortError') return; playing = ''; duck(); paint(); });
      },
      toggle(id) { if (playing === id) this.hush(); else this.say(id); },
      hush() { if (voice) voice.pause(); },
      musicOn() { ready(); music.play().catch(() => {}); duck(); },
      musicOff() { if (music) music.pause(); },
      paint, get playing() { return playing; }, set shown(v) { shown = v; }, get shown() { return shown; },
      beep(high) {
        try {
          this.ctx = this.ctx || new AudioContext();
          const o = this.ctx.createOscillator(), g = this.ctx.createGain();
          o.frequency.value = high ? 990 : 660; g.gain.setValueAtTime(0.25, this.ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + (high ? 0.5 : 0.15));
          o.connect(g).connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + 0.5);
        } catch { /* The timer still shows on screen. */ }
      },
    };
  })();

  // ---------- Page building ----------
  function h(tag, props, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (k === 'class') node.className = v;
      else if (k === 'value') node.value = v;
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(3)) if (kid !== null && kid !== undefined && kid !== false) node.append(kid);
    return node;
  }
  function icon(name) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', name === 'play' ? 'M7 4v16l13-8z' : 'M6 6h12v12H6z'); s.append(p); return s;
  }
  const link = (label, href) => h('a', { href, target: '_blank', rel: 'noopener' }, label);
  const card = (title, ...kids) => h('section', { class: 'card' }, title && h('h2', {}, title), ...kids);
  const btn = (label, onclick, props = {}) => h('button', { type: 'button', class: 'btn', onclick, ...props }, label);
  const clip = (id, label) => { const on = sound.playing === id; return h('button', { type: 'button', class: 'play', id: `clip-${id}`, 'data-clip': id, 'data-label': label, 'aria-label': on ? 'Stop' : label, onclick: () => sound.toggle(id) }, icon(on ? 'stop' : 'play')); };

  // A move as it looks with the equipment picked: gym and dumbbell versions can replace any part of it.
  function move(id) {
    const m = P.moves[id], k = m.kit[state.kit];
    return { ...m, fig: id, clip: id, ...(typeof k === 'string' ? { note: k } : k) };
  }
  const picture = (m) => window.PREP_FIGURE.make(m.fig, state.kit);
  const setsOf = (m, w) => (m.rounds ? m.rounds[level(w).level] : Math.min(level(w).sets, m.maxSets || 9));
  function dose(id, w) {
    const m = move(id), L = level(w), n = m.amount[L.level], sets = setsOf(m, w);
    if (m.rounds) return `${sets} rounds: ${n} sec hard, ${m.easy} sec easy`;
    return `${sets} ${sets === 1 ? 'set' : 'sets'} of ${n}${m.timed ? ' sec' : ''}${m.each ? ' each side' : ''}`;
  }
  function steps(i, w) {
    const L = level(w), list = [{ t: 'warm' }];
    P.sessions[i].moves.forEach((id, n) => {
      const m = move(id), amount = m.amount[L.level], sets = setsOf(m, w);
      for (let s = 1; s <= sets; s++) {
        for (const side of m.each && m.timed ? ['First side', 'Other side'] : [null]) list.push({ t: 'work', id, n, s, sets, side, amount, first: s === 1 && side !== 'Other side' });
        list.push({ t: 'rest', secs: m.rounds && s < sets ? m.easy : REST, easy: !!m.rounds && s < sets, id });
      }
    });
    list.pop();
    return list;
  }
  const minutes = (i, w) => Math.round((240 + steps(i, w).reduce((sum, x) => {
    if (x.t === 'rest') return sum + x.secs;
    if (x.t !== 'work') return sum;
    const m = move(x.id);
    return sum + (m.timed ? x.amount + 4 : x.amount * m.pace * (m.each ? 2 : 1));
  }, 0)) / 60);

  const kitPicker = () => h('div', { class: 'seg', role: 'group', 'aria-label': 'Equipment you have' }, Object.entries(P.kits).map(([k, o]) =>
    h('button', { type: 'button', id: `kit-${k}`, 'aria-pressed': String(state.kit === k), onclick: () => { state.kit = k; writeLocal(); render(); } }, o.label)));

  // ---------- Train ----------
  function sargeCard() {
    const w = thisWeek(), n = state.me ? count(state.me, w) : 0;
    const begun = state.me && Object.keys(state.prep[state.me].weeks).length > 0;
    const id = state.me && n >= need(w) ? 'week' : begun && n === 0 && new Date().getDay() % 6 !== 1 ? 'slack' : 'intro';
    const title = { week: 'The Sarge is proud', slack: 'The Sarge has noticed', intro: 'Meet Sergeant Thunderfist' }[id];
    return h('section', { class: 'card sarge' }, h('div', { class: 'row' }, clip(id, 'Play the Sarge'), h('div', {}, h('h2', {}, title), h('p', { class: 'muted' }, 'Sound on. Not for the office.'))),
      h('details', {}, h('summary', {}, 'Read it instead'), h('p', { class: 'words' }, P.lines[id])),
      h('div', { class: 'row' }, clip('anthem', 'Play Thunder Thighs'), h('div', {}, h('h3', {}, 'Thunder Thighs'), h('p', { class: 'muted' }, 'Your official 50 second training anthem.'))));
  }

  function trainView() {
    const w = state.week, L = level(w), now = thisWeek(), mine = state.me && weekOf(state.me, w);
    const end = new Date(monday(w)); end.setDate(end.getDate() + (w === P.tripWeek ? 3 : 6));
    const go = (d) => () => { state.week = w + d; render(); };
    return [
      sargeCard(),
      h('section', { class: 'card' },
        h('div', { class: 'row weeknav' },
          h('button', { type: 'button', class: 'quiet', id: 'prev', 'aria-label': 'Earlier week', disabled: w === 1, onclick: go(-1) }, '‹'),
          h('div', {}, h('h2', {}, w === P.tripWeek ? 'Trip week' : `Week ${w} of 8`), h('p', { class: 'muted' }, `${short(monday(w))} to ${short(end)} · ${L.phase}${w === now ? ' · now' : ''}`)),
          h('button', { type: 'button', class: 'quiet', id: 'next', 'aria-label': 'Later week', disabled: w === WEEKS, onclick: go(1) }, '›')),
        h('p', {}, L.goal),
        kitPicker(), h('p', { class: 'muted' }, P.kits[state.kit].note),
        P.sessions.map((s, i) => {
          const did = !!(mine && mine.s[i]);
          return h('div', { class: `session${did ? ' did' : ''}` },
            h('div', {}, h('h3', {}, s.name), h('p', { class: 'muted' }, s.line)), h('span', { class: 'muted' }, `about ${minutes(i, w)} min`),
            h('div', { class: 'strip' }, s.moves.map((id) => { const m = move(id); return h('button', { type: 'button', 'aria-label': `See how to do: ${m.name}`, onclick: () => openMove(id) }, h('span', {}, picture(m)), h('span', {}, m.name)); })),
            h('div', { class: 'row' }, btn(did ? 'Do it again' : 'Start', () => run(i, w), { id: `start-${i}`, 'aria-label': `Start ${s.name}` }),
              state.me && w <= now && h('button', { type: 'button', class: 'quiet', id: `did-${i}`, 'aria-pressed': String(did), 'aria-label': `${s.name} done`, onclick: () => editWeek(w, (x) => { x.s[i] = did ? 0 : 1; }) }, did ? 'Done ✓' : 'Mark done')));
        }),
        h('p', { class: 'muted' }, w === P.tripWeek ? 'Pick just one this week.' : 'Leave a day between Legs and Stay upright. Any days work.')),
      checkIn(w),
    ];
  }

  function checkIn(w) {
    if (w > thisWeek()) return null;
    if (!state.me) return card('Weekly check-in', h('p', {}, 'Pick your name at the top to log your week.'));
    const x = weekOf(state.me, w) || { s: [0, 0, 0] };
    return card('Weekly check-in',
      h('p', { class: 'muted' }, 'Once a week, about a minute. Everything here is optional, and your brothers can see it.'),
      // ph-no-capture keeps this part out of the visit stats and recordings. How someone's body feels is for the brothers only.
      h('div', { class: 'private ph-no-capture' }, h('h3', {}, 'How do your legs feel?'),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'How your legs feel' }, P.feels.map((f, i) => h('button', { type: 'button', id: `feel-${i}`, 'aria-pressed': String(x.f === i), onclick: () => editWeek(w, (e) => { if (e.f === i) delete e.f; else e.f = i; }) }, f))),
      x.f === 2 && h('p', {}, 'Take an extra rest day and stop a few reps early next time.'),
      x.f === 3 && h('p', {}, 'Skip whatever causes it and use the easier version. Sharp pain, swelling, or pain that lasts more than a week is worth a doctor or physical therapist.')),
      h('h3', {}, 'Your best this week'),
      h('div', { class: 'checks ph-no-capture' }, Object.entries(P.tests).map(([k, t]) => h('div', { class: 'check' },
        h('label', { for: `t-${k}` }, t.name), h('input', { id: `t-${k}`, type: 'number', inputmode: 'numeric', min: 1, max: 999, placeholder: t.unit, value: x.t && x.t[k] ? String(x.t[k]) : '',
          onchange: (e) => { const n = Math.round(Number(e.target.value)); editWeek(w, (d) => { d.t = d.t || {}; if (n > 0 && n < 1000) d.t[k] = n; else delete d.t[k]; if (!Object.keys(d.t).length) delete d.t; }, false); } }),
        h('span', { class: 'muted' }, `Trip goal: ${t.marks[2]} ${t.unit}`)))),
      h('p', { class: 'muted' }, 'Stop a test when your form goes, not when you collapse.'));
  }

  // ---------- Moves ----------
  function openMove(id) {
    state.session = P.sessions.findIndex((s) => s.moves.includes(id));
    state.tab = 'moves'; render();
    document.getElementById(`move-${id}`).scrollIntoView();
  }
  function moveCard(id) {
    const m = move(id);
    return h('section', { class: 'card move', id: `move-${id}` },
      h('div', { class: 'head' }, h('div', {}, h('h2', {}, m.name), h('p', { class: 'muted' }, m.works)), clip(m.clip, `Hear the Sarge explain: ${m.name}`)),
      h('div', { class: 'pic' }, picture(m)),
      h('p', { class: 'dose' }, `This week: ${dose(id, state.week)}`),
      h('dl', {},
        h('div', {}, h('dt', {}, 'Why it matters on a board'), h('dd', {}, m.why)),
        h('div', {}, h('dt', {}, 'How'), h('dd', {}, h('ol', { class: 'list' }, m.how.map((s) => h('li', {}, s))))),
        h('div', {}, h('dt', {}, P.kits[state.kit].label), h('dd', {}, m.note)),
        m.alt && h('div', {}, h('dt', {}, 'Or do this instead'), h('dd', {}, m.alt)),
        h('div', {}, h('dt', {}, 'Easier version'), h('dd', {}, m.easier))));
  }
  const movesView = () => [
    h('section', { class: 'card' }, h('h2', {}, '15 moves'), h('p', {}, 'Orange shows the muscles doing the work.'), kitPicker(),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Session' }, P.sessions.map((s, i) => h('button', { type: 'button', id: `ses-${i}`, 'aria-pressed': String(state.session === i), onclick: () => { state.session = i; render(); } }, s.name)))),
    P.sessions[state.session].moves.map(moveCard)];

  // ---------- Progress ----------
  function progressView() {
    const now = thisWeek();
    const nums = (p, k) => { const list = []; for (let w = 1; w <= WEEKS; w++) { const x = weekOf(p, w); if (x && x.t && x.t[k]) list.push(x.t[k]); } return list; };
    return [
      card('Sessions done', h('div', { class: 'scroll' }, h('table', {},
        h('thead', {}, h('tr', {}, h('td', { style: 'background:none' }), P.weeks.map((_, i) => h('th', { scope: 'col', class: i + 1 === now ? 'now' : '' }, i + 1 === P.tripWeek ? 'Trip' : String(i + 1))))),
        h('tbody', {}, P.people.map((p) => h('tr', {}, h('th', { scope: 'row' }, p), P.weeks.map((_, i) => {
          const n = count(p, i + 1), full = n >= need(i + 1);
          return h('td', { class: n ? `s${full ? 3 : n}` : '', 'aria-label': `${n} of ${need(i + 1)}` }, i + 1 > now && !n ? '' : String(n));
        })))))),
      h('p', { class: 'muted' }, 'By week. Three is a full week, and one is plenty in trip week.'),
      h('ul', { class: 'steps' }, P.people.map((p) => {
        const x = weekOf(p, now), ride = state.prep[p].ride;
        const bits = [`${count(p, now)} of ${need(now)} this week`, x && x.f !== undefined && P.feels[x.f].toLowerCase(), ride && ride.on && 'practice ride done'].filter(Boolean);
        return h('li', { class: 'ph-no-capture' }, h('strong', {}, p), ` ${bits.join(', ')}`);
      }))),
      card('Are we ready?', h('p', {}, 'Four numbers that match what the mountain will ask for. The white line is where each person started.'),
        Object.entries(P.tests).map(([k, t]) => h('div', { class: 'target' }, h('h3', {}, t.name),
          h('p', { class: 'muted' }, `Fair start ${t.marks[0]}, halfway ${t.marks[1]}, trip ready ${t.marks[2]} ${t.unit}. Buys you: ${t.buys.toLowerCase()}.`),
          P.people.map((p) => {
            const list = nums(p, k), last = list[list.length - 1], goal = t.marks[2], pct = (n) => Math.min(100, Math.round(n / goal * 100));
            return h('div', { class: 'meter ph-no-capture' }, h('span', {}, p), h('span', { class: 'track' }, last && h('i', { class: last >= goal ? 'done' : '', style: `width:${pct(last)}%` }), list.length > 1 && h('b', { style: `left:min(${pct(list[0])}%, calc(100% - 2px))` })), h('span', { class: last ? '' : 'muted' }, last ? `${last} ${t.unit}` : 'Not yet'));
          }))),
        h('p', { class: 'muted' }, 'These goals are sensible coaching targets for this trip, not medical cutoffs. Beating your own start matters more than hitting them.')),
    ];
  }

  // ---------- The plan ----------
  function planView() {
    const ride = state.me && state.prep[state.me].ride && state.prep[state.me].ride.on;
    return [
      card('Why this works', h('p', {}, 'Most day-after soreness comes from muscles working while they lengthen, like your thighs holding you back on every downhill turn. Muscles adapt to that quickly. When you have done it recently, the same work hurts less.'),
        h('p', {}, 'In one small study of 12 untrained adults, thigh soreness after downhill running dropped by about 70% after 10 practice sessions. Five sessions was not clearly enough. This plan gives you 24 before the trip, each with some slow leg work.'),
        h('p', {}, 'Expect to be tired and a bit sore after day one anyway. The aim is good legs on days two and three.')),
      card('Eight weeks', h('ol', { class: 'steps' },
        [['Weeks 1 and 2: Wake up', 'Learn the moves. Light enough to finish wanting more.'], ['Weeks 3 to 5: Build', 'A third set, longer holds, slower lowering.'], ['Weeks 6 and 7: Peak', 'The hardest stretch, close enough to the trip that it still counts.'], ['Week 8: Sharpen', 'Fewer sets. Last hard leg session by Friday, Feb 19.'], ['Trip week: Rest up', 'One easy session by Wednesday. Arrive fresh.']].map(([a, b]) => h('li', {}, h('h3', {}, a), h('p', { class: 'muted' }, b)))),
        h('p', {}, 'Missed a week? Pick up where you left off instead of doubling up.')),
      card('Practice ride', h('p', {}, 'Nothing prepares you for snowboarding like snowboarding. One local day wakes up the right muscles and gets the worst falls out of the way.'),
        h('h3', {}, 'Best weekends'), h('ul', { class: 'list' }, h('li', {}, 'First pick: Jan 30 or 31. Four weeks out leaves time to heal and time to go twice.'), h('li', {}, 'Backup: Feb 6 or 7.'), h('li', {}, 'Avoid Feb 13 to 15. Presidents’ Day weekend will be busy.')),
        h('h3', {}, 'Hidden Valley, Wildwood, MO'), h('p', {}, 'Near St. Louis. Opened Dec 26, then paused from Dec 29 to Jan 1. Usual hours are Saturday 9 AM to 10 PM and Sunday 9 AM to 8 PM. Weather can close it, so check hours the day before. Tickets are cheaper online and can sell out.'),
        h('div', { class: 'links' }, link('Hidden Valley hours', 'https://www.hiddenvalleyski.com/explore-the-resort/about-the-resort/hours-of-operation.aspx'), link('Rentals', 'https://www.hiddenvalleyski.com/plan-your-trip/rentals/winter-equipment.aspx'), link('Lessons', 'https://www.hiddenvalleyski.com/plan-your-trip/ski-and-ride-lessons.aspx')),
        h('h3', {}, 'Closer to Moline'), h('p', {}, 'Chestnut Mountain in Galena, IL and Sundown Mountain in Dubuque, IA both planned openings in mid December. Snowstar near Andalusia is not running skiing or snowboarding this winter.'),
        h('div', { class: 'links' }, link('Sundown Mountain', 'https://sundownmtn.com/'), link('Opening news for both', 'https://cbs2iowa.com/news/local/ski-season-opens-this-week-at-sundown-mountain-and-chestnut-mountain')),
        h('p', { class: 'muted' }, 'Hill details checked Dec 28, 2026.'),
        state.me ? h('button', { type: 'button', class: 'quiet', id: 'ride', 'aria-pressed': String(!!ride), onclick: () => edit((d) => { d.ride = { on: ride ? 0 : 1, at: Date.now() }; }) }, ride ? 'Practice ride done ✓' : 'I did a practice ride') : null),
      card('Fewer injuries', h('ul', { class: 'list' },
        h('li', {}, h('strong', {}, 'Wear wrist guards. '), 'Wrists are one of the most common snowboard injuries, usually from falling backward. In a published review, riders wearing guards were half as likely to hurt a wrist.'),
        h('li', {}, h('strong', {}, 'Learn to fall. '), 'Make fists, and land on forearms or your backside and roll. Do not reach back with an open hand.'),
        h('li', {}, h('strong', {}, 'Wear a helmet. '), 'Add padded shorts if you value your tailbone.'),
        h('li', {}, h('strong', {}, 'Quit while it is fun. '), 'Tired legs make sloppy turns. Skip the "one last run."'))),
      card('Day one on the mountain', h('ol', { class: 'list' }, h('li', {}, 'Do the 4 minute warm-up in the parking lot. Yes, in front of people.'), h('li', {}, 'Start with two or three easy green runs, even if you used to ride blacks.'), h('li', {}, 'Drink more water than usual and go easy on beer the first night. The altitude is real.'), h('li', {}, 'Stop for a proper lunch, and finish early.'), h('li', {}, 'That evening, walk for 10 minutes instead of melting into the couch.'))),
      card('Where this comes from', h('ul', { class: 'list' },
        h('li', {}, link('Soreness after repeated downhill running, 12 untrained adults', 'https://researchonline.ljmu.ac.uk/id/eprint/24976/')),
        h('li', {}, link('Protection from light lowering work lasted 2 weeks, not 3', 'https://pubmed.ncbi.nlm.nih.gov/21611825/'), '. That is why the plan runs right up to the trip.'),
        h('li', {}, link('Review of snowboard injuries and wrist guards', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6188004'))),
        h('p', { class: 'muted' }, 'The moves, numbers and goals are general fitness advice, not medical advice. If you have a heart condition, a recent injury or a bad joint, check with a doctor first.')),
    ];
  }

  // ---------- Guided session ----------
  let live = null;
  function run(i, w) {
    if (live) return;
    sound.hush();
    const box = h('div', { class: 'run', role: 'dialog', 'aria-modal': 'true', 'aria-label': `${P.sessions[i].name} session` });
    live = { i, w, box, list: steps(i, w), at: 0, tick: 0, lock: null };
    for (const n of document.querySelectorAll('.top, .tabs, main')) n.inert = true;
    document.body.classList.add('busy');
    document.body.append(box);
    history.pushState({ run: true }, '');
    if (state.music) sound.musicOn();
    awake();
    step();
  }
  async function awake() { try { const lock = await navigator.wakeLock.request('screen'); if (live) live.lock = lock; else lock.release(); } catch { /* The screen may dim. */ } }
  function endRun() {
    if (!live) return;
    clearInterval(live.tick);
    sound.hush(); sound.musicOff();
    if (live.lock) live.lock.release().catch(() => {});
    live.box.remove();
    const id = `start-${live.i}`;
    live = null;
    document.body.classList.remove('busy');
    for (const n of document.querySelectorAll('.top, .tabs, main')) n.inert = false;
    render();
    const back = document.getElementById(id); if (back) back.focus();
  }
  const leave = () => history.back(); // The phone's back button does the same thing.
  addEventListener('popstate', () => { if (live) endRun(); });

  function step(to = live.at) {
    clearInterval(live.tick);
    live.at = to;
    if (to >= live.list.length) return finish();
    const s = live.list[to], next = () => step(to + 1);
    const total = P.sessions[live.i].moves.length, n = s.n === undefined ? -1 : s.n;
    const title = (label) => h('h2', { tabindex: -1 }, label);
    let body;
    if (s.t === 'warm') {
      body = [title('Warm up'), h('p', { class: 'muted' }, 'About 4 minutes. Cold muscles get cranky.'), h('div', { class: 'pic' }, window.PREP_FIGURE.make('engine')), h('ol', { class: 'list' }, P.warmup.map((x) => h('li', {}, x))), btn("I'm warm", next, { class: 'btn main' })];
    } else if (s.t === 'rest') {
      const up = live.list[to + 1], m = move(up.id), isNew = up.id !== s.id;
      const clock = h('p', { class: `big${s.easy ? ' easy' : ''}` }, String(s.secs));
      const over = () => { if (state.sarge && !s.easy && !isNew && up.s === 2 && up.n % 2 === 0) sound.say('rest'); next(); };
      body = [title(s.easy ? 'Go easy' : 'Rest'), h('div', { class: 'pic rest' }, clock), h('p', {}, s.easy ? 'Keep moving gently. ' : '', `Next: ${m.name}, ${m.rounds ? 'round' : 'set'} ${up.s} of ${up.sets}.`), btn(s.easy ? 'Go hard now' : 'Skip rest', next, { class: 'btn main' })];
      setTimeout(() => count_(s.secs, clock, over));
    } else {
      const m = move(s.id);
      const clock = m.timed && h('p', { class: 'big' }, String(s.amount));
      const start = () => { action.hidden = true; count_(s.amount, clock, next); };
      const action = m.timed ? btn('Start timer', start, { class: 'btn main' }) : btn('Set done', next, { class: 'btn main' });
      body = [title(m.name), h('p', { class: 'dose' }, `${m.rounds ? 'Round' : 'Set'} ${s.s} of ${s.sets}: ${s.amount}${m.timed ? ' seconds' : ''}${s.side ? `, ${s.side.toLowerCase()}` : m.each ? ' each side' : ' reps'}`.replace('seconds reps', 'seconds')),
        h('div', { class: 'pic' }, picture(m)), clock,
        h('ul', { class: 'list' }, m.how.map((x) => h('li', {}, x))), h('p', { class: 'muted' }, `${m.note}${m.alt ? ` Or: ${m.alt}` : ''} Easier: ${m.easier}`), action];
      if (s.first && state.sarge) sound.say(m.clip); else if (sound.playing !== 'rest') sound.hush();
      if (m.rounds && s.s > 1) setTimeout(start);
    }
    show(body, h('div', { class: 'pips', role: 'img', 'aria-label': `Move ${Math.max(1, n + 1)} of ${total}` }, P.sessions[live.i].moves.map((_, k) => { const cur = s.t === 'rest' ? P.sessions[live.i].moves.indexOf(s.id) : n; return h('i', { class: k <= cur ? 'on' : '' }); })), to);
  }

  function count_(secs, clock, done) {
    if (!live || !clock.isConnected) return;
    clearInterval(live.tick);
    const end = Date.now() + secs * 1000;
    let last = secs;
    live.tick = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (left === last) return;
      last = left;
      clock.textContent = String(left);
      if (left > 0 && left <= 3) sound.beep(false);
      if (left === 0) { clearInterval(live.tick); sound.beep(true); if (navigator.vibrate) navigator.vibrate(200); done(); }
    }, 150);
  }

  function show(body, pips, to) {
    const quit = h('button', { type: 'button', class: 'quiet', onclick: () => { if (quit.dataset.sure) leave(); else { quit.dataset.sure = '1'; quit.textContent = 'Tap again to quit'; } } }, 'Quit');
    const flip = (key, on, off, act) => h('button', { type: 'button', class: 'quiet', 'aria-pressed': String(state[key]), style: 'background:none;color:inherit;border-color:var(--line)', onclick: (e) => { state[key] = !state[key]; writeLocal(); act(state[key]); e.currentTarget.textContent = state[key] ? on : off; e.currentTarget.setAttribute('aria-pressed', String(state[key])); } }, state[key] ? on : off);
    live.box.replaceChildren(h('div', { class: 'run-in' }, pips, body,
      h('div', { class: 'foot' }, flip('sarge', 'Sarge: on', 'Sarge: off', (v) => { if (!v) sound.hush(); }), flip('music', 'Music: on', 'Music: off', (v) => (v ? sound.musicOn() : sound.musicOff())),
        to > 0 && h('button', { type: 'button', class: 'quiet', onclick: () => step(to - 1) }, 'Back'), quit)));
    live.box.scrollTop = 0;
    live.box.querySelector('h2').focus({ preventScroll: true });
  }

  function finish() {
    const { i, w } = live, when = Math.min(w, thisWeek());
    const log = () => editWeek(when, (x) => { x.s[i] = 1; }, false);
    const line = h('p', { class: 'words' });
    const said = () => { const id = state.me && count(state.me, when) >= need(when) ? 'week' : 'done'; line.textContent = P.lines[id]; return id; };
    if (state.me) log();
    const id = said();
    const names = !state.me && h('div', { class: 'row' }, P.people.map((p) => btn(p, () => { setMe(p); log(); names.replaceWith(h('p', {}, `Logged for ${p}.`)); })));
    live.box.replaceChildren(h('div', { class: 'run-in' }, h('h2', { tabindex: -1 }, id === 'week' ? 'Full week. Done.' : 'Session complete'), h('div', { class: 'pic' }, window.PREP_FIGURE.make('ride')), line,
      state.me ? h('p', {}, `Logged for ${state.me}, ${when === P.tripWeek ? 'trip week' : `week ${when}`}.`) : [h('p', {}, 'Who should get credit?'), names], btn('Finish', leave, { class: 'btn main' })));
    live.box.querySelector('h2').focus({ preventScroll: true });
    sound.musicOff();
    if (state.sarge) sound.say(id);
  }

  // ---------- Frame ----------
  function setMe(name) { state.me = P.people.includes(name) ? name : ''; document.getElementById('who').value = state.me; writeLocal(); nameVisitor(); if (state.url) queue(); }

  function notice() {
    const box = document.getElementById('notice');
    if (box.contains(document.activeElement) && state.askCode) return;
    if (!state.askCode) { box.replaceChildren(); return; }
    const input = h('input', { id: 'code', autocomplete: 'off', autocapitalize: 'none', maxlength: 80 });
    box.replaceChildren(h('form', { class: 'notice', onsubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) return; input.blur(); state.code = v; state.askCode = false; writeLocal(); notice(); sync(); } },
      h('label', { for: 'code' }, 'Enter the group code to see and share progress'), h('div', { class: 'row' }, input, h('button', { type: 'submit', class: 'btn' }, 'Connect')),
      h('p', { class: 'muted' }, 'It is the same code as the trip planner. You can train without it.')));
  }

  function render() {
    const had = document.activeElement && document.activeElement.id;
    document.getElementById('tabs').replaceChildren(...Object.entries(TABS).map(([k, label]) => h('button', { type: 'button', id: `tab-${k}`, 'aria-current': state.tab === k && 'page', onclick: () => { state.tab = k; render(); scrollTo(0, Math.min(scrollY, document.querySelector('.top').offsetHeight)); } }, label)));
    const view = { train: trainView, moves: movesView, progress: progressView, plan: planView }[state.tab]();
    document.getElementById('view').replaceChildren(...view.flat(3).filter(Boolean));
    notice();
    const back = had && document.getElementById(had);
    if (back && back !== document.activeElement && !live) back.focus({ preventScroll: true });
  }

  function countdown() {
    const n = daysTo(day(...P.firstChair));
    document.getElementById('countdown').replaceChildren(...(n > 0 ? [h('strong', {}, `${n} ${n === 1 ? 'day' : 'days'}`), ' until the first chairlift. 3 sessions a week, 15 to 35 minutes each.'] : ['Go ride. You earned it.']));
  }

  // ---------- Usage stats ----------
  // Same PostHog setup as the trip planner, under the same visitor name. See ../app.js.
  // A link to this page can carry the group code after the #, so that part never leaves the phone.
  function withoutSecrets(value) {
    if (typeof value === 'string') return value.replace(/#(code|plan)=[^\s"']*/gi, '');
    if (Array.isArray(value)) return value.map(withoutSecrets);
    if (value && Object.getPrototypeOf(value) === Object.prototype) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withoutSecrets(v)]));
    return value;
  }
  let stats = null;
  function nameVisitor() {
    if (!stats || !state.me) return;
    const id = `trip-${state.me.toLowerCase()}`;
    if (stats.get_distinct_id() === id) return;
    if (stats.get_distinct_id().startsWith('trip-')) stats.reset();
    stats.identify(id, { name: state.me });
  }
  async function startStats({ key, host } = {}) {
    if (!/^phc_\w+$/.test(key) || !/^https:\/\/(us|eu)\.i\.posthog\.com$/.test(host)) return;
    try {
      const { posthog } = await import('../vendor/posthog/posthog.js');
      posthog.init(key, {
        api_host: host, defaults: '2026-08-30', person_profiles: 'identified_only',
        disable_capture_url_hashes: true, before_send: withoutSecrets,
        disable_surveys: true, enable_recording_console_log: false,
        session_recording: { maskAllInputs: true, selectMaskingFn: () => 'unmasked', maskCapturedNetworkRequestFn: () => null, recordBody: false, recordHeaders: false, compress_events: false },
      });
      stats = posthog;
      nameVisitor();
      document.getElementById('recorded').hidden = false;
    } catch { /* The page works the same without stats. */ }
  }

  async function start() {
    readLocal();
    const [key, ...rest] = location.hash.slice(1).split('=');
    if (key === 'code' && rest.length) { try { state.code = decodeURIComponent(rest.join('=')).slice(0, 80); writeLocal(); } catch { /* Not a valid code link. */ } history.replaceState(null, '', location.pathname); }
    else if (TABS[key]) state.tab = key;
    const who = document.getElementById('who');
    who.replaceChildren(h('option', { value: '' }, 'Pick a name'), ...P.people.map((p) => h('option', { value: p }, p)));
    who.value = state.me;
    who.addEventListener('change', () => { setMe(who.value); render(); });
    document.getElementById('refresh').addEventListener('click', sync);
    document.getElementById('rider').append(window.PREP_FIGURE.make('ride'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; countdown(); if (live) awake(); else sync(); });
    countdown();
    render();
    try {
      const res = await fetch('../config.json', { cache: 'no-cache' });
      const { url, posthog } = await res.json();
      if (typeof url === 'string' && url.startsWith('https://')) state.url = url;
      startStats(posthog);
    } catch { setStatus("Couldn't reach the group. Your progress is kept on this phone.", true); }
    sync();
  }
  start();
})();
