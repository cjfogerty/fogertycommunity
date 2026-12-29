(function () {
  'use strict';
  const T = window.TRIP;
  const STORE = 'cotrip2027';
  const MAX_STOPS = 8;
  const FIELDS = [
    ['fri', 'Friday'], ['sat', 'Saturday'], ['sun', 'Sunday'], ['ticket', 'Lift tickets'],
    ['gear', 'Gear'], ['transport', 'Getting around'],
  ];

  // ---------- Plans ----------
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const text = (v, max) => (typeof v === 'string' ? v.replace(/\r/g, '').slice(0, max) : '');
  const dollars = (v) => (v !== '' && v !== null && Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.min(5000, Math.round(Number(v))) : null);
  const money = (n) => '$' + n.toLocaleString('en-US');

  function newPlan() {
    return { fri: 'night', sat: 'vail', sun: 'copper', ticket: 'advance', gear: '', lodging: '', transport: '', transportCost: null, foodCost: null, items: {}, stops: [], notes: '', updated: 0 };
  }

  // Everything read from a link, this phone or the shared store passes through here, so a bad value can't break the page.
  function clean(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.prep && !raw.updated) return null; // Only body prep progress so far, so there is no trip plan yet.
    const p = newPlan();
    for (const day of ['fri', 'sat', 'sun']) if (has(T.mountains, raw[day]) && (day === 'fri' || !T.mountains[raw[day]].friday)) p[day] = raw[day];
    if (has(T.tickets, raw.ticket)) p.ticket = raw.ticket;
    for (const f of ['gear', 'transport']) if (has(T[f], raw[f])) p[f] = raw[f];
    p.lodging = text(raw.lodging, 20); // Not used since lodging was booked. Kept so older choices aren't lost.
    p.transportCost = dollars(raw.transportCost ?? null);
    p.foodCost = dollars(raw.foodCost ?? null);
    for (const k of Object.keys(T.items)) if (T.itemChoices.includes(raw.items && raw.items[k])) p.items[k] = raw.items[k];
    for (const s of Array.isArray(raw.stops) ? raw.stops.slice(0, MAX_STOPS) : []) {
      const stop = cleanStop(s);
      if (stop && !p.stops.some((x) => x.id === stop.id)) p.stops.push(stop);
    }
    p.notes = text(raw.notes, 600);
    p.updated = Number(raw.updated) || 0;
    return p;
  }

  function cleanStop(s) {
    if (!s || !/^[a-z0-9-]{3,40}$/.test(s.id) || !text(s.title, 80).trim()) return null;
    return {
      id: s.id, title: text(s.title, 80).trim(), day: T.days.some((d) => d.id === s.day) ? s.day : 'any',
      place: text(s.place, 120).trim(), cost: dollars(s.cost ?? null), note: text(s.note, 200).trim(),
    };
  }

  const choice = (plan, field) => {
    const list = ['fri', 'sat', 'sun'].includes(field) ? T.mountains : field === 'ticket' ? T.tickets : T[field];
    return plan[field] ? list[plan[field]] : null;
  };
  const skiDays = (plan) => ['fri', 'sat', 'sun'].filter((d) => plan[d] !== 'none');
  const dayName = (id) => (T.days.find((d) => d.id === id) || { label: 'Any day' }).label;
  const known = (stop) => T.stops.find((s) => s.id === stop.id);

  function costs(plan) {
    const ski = skiDays(plan);
    const ticket = T.tickets[plan.ticket];
    const price = (d) => (T.mountains[plan[d]].friday && ticket.perDay !== 0 ? null : ticket.perDay ?? T.mountains[plan[d]].advance);
    const gear = T.gear[plan.gear];
    const lines = [['Lift tickets', ski.reduce((sum, d) => sum + (price(d) || 0), 0)]];
    if (ski.some((d) => price(d) === null)) lines.push(['Night lift ticket', null]);
    lines.push(['Gear', ski.length === 0 ? 0 : gear ? gear.flat ?? gear.perDay * ski.length : null]);
    lines.push([`Lodging, ${T.nights} nights, booked`, T.lodging.cost]);
    lines.push(['Getting around', plan.transportCost]);
    if (plan.stops.length) {
      const priced = plan.stops.filter((s) => s.cost !== null);
      lines.push(['Extra stops', priced.length ? priced.reduce((sum, s) => sum + s.cost, 0) : null]);
    }
    return { lines, total: lines.reduce((sum, l) => sum + (l[1] || 0), 0), missing: lines.filter((l) => l[1] === null).map((l) => l[0].split(',')[0].toLowerCase()) };
  }

  // ---------- Drives ----------
  function leg(from, to) {
    const [miles, minutes] = T.drives[`${from}>${to}`];
    return { from, to, miles, minutes };
  }

  function drives(plan, day) {
    if (day === 'mon') return [leg('base', 'den')];
    const hill = T.mountains[plan[day]].place || plan[day];
    if (day === 'fri') return hill === 'none' ? [leg('den', 'base')] : [leg('den', hill), leg(hill, 'base')];
    if (hill === 'none') return [];
    return [leg('base', hill), leg(hill, 'base')];
  }

  const duration = (min) => {
    const m = Math.max(5, Math.round(min / 5) * 5);
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`;
  };
  const clock = (min) => {
    const h = Math.floor(min / 60);
    return `${((h + 11) % 12) + 1}:${String(min % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  };

  function leaveBy(plan) {
    const stops = plan.stops.filter((s) => s.day === 'mon');
    const mapped = stops.filter(known);
    const timed = stops.length === 1 && mapped.length === 1 ? known(mapped[0]) : null;
    const drive = Math.round((timed ? timed.drive[0] + timed.drive[1] : T.drives['base>den'][1]) / 5) * 5;
    const at = T.flightHome.minutes - 120 - 60 - drive - (timed ? 90 : 0);
    const parts = [`${duration(drive)} of driving`, ...(timed ? ['90 minutes at the stop'] : []), 'an hour for snow or traffic', '2 hours at the airport'];
    return { at: clock(at), why: `Allows ${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]} before Casey's flight (${T.flightHome.label}).`, untimed: stops.length > 0 && !timed, note: timed ? timed.monday : '' };
  }

  const mapsUrl = (from, to) => `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}&travelmode=driving`;

  // ---------- Saved state ----------
  const state = { me: '', code: '', plans: {}, prep: {}, dirty: {}, view: 'summary', url: '', mapDay: 'all', status: '', bad: false, askCode: false, loaded: false, toured: {} };

  function readLocal() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE)) || {};
      if (T.people.includes(s.me)) state.me = s.me;
      state.code = text(s.code, 80);
      for (const p of T.people) if (s.toured && s.toured[p]) state.toured[p] = true;
      for (const p of T.people) {
        const plan = clean(s.plans && s.plans[p]);
        if (plan) state.plans[p] = plan;
        if (plan && s.dirty && s.dirty[p]) state.dirty[p] = true;
      }
    } catch { /* A blocked or damaged store just means starting fresh. */ }
  }

  function writeLocal() {
    try {
      localStorage.setItem(STORE, JSON.stringify({ me: state.me, code: state.code, plans: state.plans, dirty: state.dirty, toured: state.toured }));
      return true;
    } catch { return false; }
  }

  function setStatus(message, bad = false) {
    state.status = message; state.bad = bad;
    const node = document.getElementById('status');
    node.textContent = message; node.className = bad ? 'bad' : '';
  }

  const ERRORS = { setup: 'Shared saving has no group code set yet.', size: 'Your plan is too long to save. Shorten the notes.', person: "That name isn't on the list." };

  async function call(body) {
    // Sent as plain text so the browser doesn't make an extra check request before each save.
    const res = await fetch(state.url, { method: 'POST', body: JSON.stringify({ ...body, code: state.code }), signal: AbortSignal.timeout(20000) });
    const data = await res.json();
    if (!data.ok) throw Object.assign(new Error(data.error), { code: data.error });
    return data;
  }

  function takeShared(plans) {
    for (const p of T.people) {
      state.prep[p] = plans[p] && plans[p].prep; // The body prep page keeps its progress here. It goes back untouched with each save.
      if (state.dirty[p]) continue; // Changes that haven't reached the group yet are kept.
      const plan = clean(plans[p]);
      if (plan) state.plans[p] = plan; else delete state.plans[p];
    }
    state.loaded = true;
    state.askCode = false;
    writeLocal();
  }

  function failed(err, saving) {
    if (err.code === 'code') { state.askCode = true; setStatus(state.code ? 'That group code was not right.' : '', !!state.code); renderNotice(); return; }
    setStatus(ERRORS[err.code] || (saving ? 'Not saved to the group yet. Tap Refresh to retry.' : "Couldn't load the group's plans. Showing what's on this phone."), true);
  }

  let saving = false;
  async function sync() {
    if (!state.url || saving) return;
    if (!state.code) { state.askCode = true; setStatus(''); renderNotice(); return; }
    saving = true;
    const person = T.people.find((p) => state.dirty[p]);
    const mine = person ? state.plans[person] : null;
    try {
      setStatus(mine ? 'Saving…' : 'Loading…');
      const sent = mine && mine.updated;
      // Load once before the first save, so body prep progress is known and doesn't get dropped.
      if (mine && !state.loaded) takeShared((await call({ action: 'load' })).plans);
      const data = await call(mine ? { action: 'save', person, plan: { ...mine, prep: state.prep[person] || undefined } } : { action: 'load' });
      if (mine && state.plans[person].updated === sent) delete state.dirty[person];
      takeShared(data.plans);
      setStatus(mine ? 'Saved for the group.' : 'Up to date.');
      // Redrawing would close the keyboard, so an open field is left alone.
      if (!document.activeElement || !document.getElementById('view').contains(document.activeElement)) render(); else renderNotice();
    } catch (err) {
      failed(err, !!mine);
    } finally {
      saving = false;
    }
    offerTour();
    if (!state.bad && !state.askCode && T.people.some((p) => state.dirty[p])) queueSync();
  }

  let timer;
  function queueSync() { clearTimeout(timer); timer = setTimeout(sync, 900); }

  function change(edit, redraw = true) {
    const plan = state.plans[state.me] || newPlan();
    edit(plan);
    plan.updated = Date.now();
    state.plans[state.me] = plan;
    state.dirty[state.me] = true;
    const kept = writeLocal();
    if (state.url) { if (!state.bad) setStatus('Saving…'); queueSync(); }
    else setStatus(kept ? 'Saved on this phone.' : "This browser won't save. Use Send my plan to keep it.", !kept);
    if (redraw) render();
  }

  // ---------- Sending a plan as a link ----------
  const encode = (obj) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
  let incoming = null;

  function readHash() {
    const hash = location.hash.slice(1);
    const [key, value] = [hash.split('=')[0], hash.slice(hash.indexOf('=') + 1)];
    if (key === 'code') {
      try { state.code = decodeURIComponent(value).slice(0, 80); } catch { /* Not a valid code link. */ }
      writeLocal();
    } else if (key === 'plan') {
      try {
        const got = decode(value);
        const plan = clean(got.plan);
        if (T.people.includes(got.person) && plan) incoming = { person: got.person, plan };
      } catch { setStatus("That plan link didn't work. Ask for it again.", true); }
    } else if (T.people.includes(hash) || ['compare', 'summary'].includes(hash)) {
      state.view = hash;
      return;
    }
    if (key === 'code' || key === 'plan') history.replaceState(null, '', location.pathname + location.search);
  }

  async function copy(value, button) {
    const label = button.textContent;
    try { await navigator.clipboard.writeText(value); button.textContent = 'Copied'; }
    catch { button.textContent = "Couldn't copy"; }
    setTimeout(() => { button.textContent = label; }, 2000);
  }

  // ---------- Page building ----------
  // Text always goes in as text, never as HTML, because other people typed it.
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
  const link = (label, href) => h('a', { href, target: '_blank', rel: 'noopener' }, label);
  const links = (list) => h('div', { class: 'links' }, list.map(([label, href]) => link(label, href)));
  const spot = (name, node) => { node.dataset.tour = name; return node; }; // Lets the tour find this part of the page.
  const card = (title, ...kids) => h('section', { class: 'card' }, h('h2', {}, title), ...kids);

  function select(id, label, value, options, onpick, opts = {}) {
    const node = h('select', { id, disabled: opts.disabled, onchange: (e) => onpick(e.target.value) },
      opts.empty && h('option', { value: '' }, opts.empty), Object.entries(options).map(([k, o]) => h('option', { value: k }, o)));
    node.value = value;
    return h('div', {}, h('label', { for: id }, label), node, opts.after);
  }

  // ---------- One person's plan ----------
  function differences(plan, person) {
    const mine = state.plans[state.me];
    if (!mine || person === state.me) return null;
    const list = FIELDS.filter(([f]) => plan[f] !== mine[f]).map(([f, label]) => [label, choice(plan, f), choice(mine, f)]);
    const gap = costs(plan).total - costs(mine).total;
    return h('section', { class: 'card' }, h('h2', {}, `Different from my plan`),
      list.length ? h('ul', { class: 'lines' }, list.map(([label, theirs, yours]) => h('li', {}, h('span', {}, label),
        h('span', {}, h('span', { class: 'differs' }, theirs ? theirs.label : 'Not decided'), h('br'), h('span', { class: 'muted' }, `Mine: ${yours ? yours.label : 'not decided'}`)))))
        : h('p', {}, 'The main choices match.'),
      h('p', { class: 'muted' }, gap === 0 ? 'Same estimated cost.' : `${money(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than mine so far.`));
  }

  function planView(person) {
    const mine = person === state.me;
    // The tour needs choices to point at, so it shows the starting plan to someone who hasn't begun. Nothing is saved.
    const plan = state.plans[person] || (mine && tour.open ? newPlan() : null);
    if (!plan) {
      return [card(mine ? 'Start my plan' : `${person} hasn't started a plan`,
        mine ? h('p', {}, 'It begins with an optional Friday night at Keystone, then Vail and Copper. Change anything you like.') : h('p', { class: 'muted' }, state.me ? `It shows up here once ${person} fills it in.` : 'Pick your name above to start your own.'),
        mine && h('button', { type: 'button', class: 'btn', onclick: () => change(() => {}) }, 'Start'))];
    }
    const ro = !mine;
    const sum = costs(plan);
    const set = (field) => (v) => change((p) => { p[field] = v; });
    const labels = (obj) => Object.fromEntries(Object.entries(obj).map(([k, o]) => [k, o.label]));

    const hills = (day) => Object.fromEntries(Object.entries(T.mountains).filter(([, m]) => day === 'fri' || !m.friday).map(([k, m]) => [k, m.label]));
    const used = [...new Set(skiDays(plan).map((d) => plan[d]))];
    const gearLinks = plan.gear && T.gear[plan.gear].link ? [[`${T.gear[plan.gear].label} site`, T.gear[plan.gear].link]] : [];
    if (plan.gear === 'christy') gearLinks[0][0] = 'Christy Sports, Frisco', gearLinks.push(['Charter Sports', 'https://chartersports.com/']);
    if (plan.gear === 'amr') gearLinks[0][0] = 'Mountain Sports Outlet, Silverthorne', gearLinks.push(['Epic Mountain Rentals', 'https://www.epicmountainrentals.com/']);
    if (plan.gear === 'fly') gearLinks[0][0] = 'United ski and snowboard bags';
    if (plan.gear === 'resort') gearLinks[0][0] = 'Copper rentals';

    return [
      h('section', { class: 'card' },
        h('div', { class: 'head' }, h('h2', {}, mine ? 'My plan' : `${person}'s plan`), h('span', { class: 'muted' }, mine ? 'Changes save as you go' : 'View only')),
        spot('total', h('div', { class: 'total' }, h('strong', {}, money(sum.total)), h('span', { class: 'muted' }, 'per person, estimated, before flights and food'))),
        h('ul', { class: 'lines' }, sum.lines.map(([label, v]) => h('li', {}, h('span', {}, label), h('span', { class: v === null ? 'differs' : '' }, v === null ? 'Not counted yet' : money(v)))),
          h('li', {}, h('span', {}, 'Food budget, not in the total'), h('span', {}, plan.foodCost === null ? 'Not set' : money(plan.foodCost)))),
        h('div', { class: 'row noprint' },
          mine && !state.url && h('button', { type: 'button', class: 'btn', onclick: (e) => copy(location.href.split('#')[0] + '#plan=' + encode({ person, plan }), e.target) }, 'Copy my plan link'),
          !mine && state.me && confirmButton(state.plans[state.me] ? 'Copy this into my plan' : 'Start mine from this', state.plans[state.me] ? 'Replace my plan with this one' : null, () => {
            const from = { ...clean(plan), notes: state.plans[state.me] ? state.plans[state.me].notes : '' };
            state.plans[state.me] = from;
            state.view = state.me;
            change(() => {});
          }))),
      differences(plan, person),
      spot('ski', card('Where to ski',
        h('div', { class: 'grid' }, T.days.filter((d) => d.ski).map((d) => select(`f-${d.id}`, d.label, plan[d.id], hills(d.id), set(d.id), { disabled: ro })),
          select('f-ticket', 'Lift tickets', plan.ticket, labels(T.tickets), set('ticket'), { disabled: ro })),
        h('p', { class: 'muted' }, 'Epic Day Passes and Ikon Session Passes are off sale for this season.'),
        plan.fri === 'night' && h('p', { class: 'muted' }, 'In past seasons, Keystone ran night skiing until 8 PM on many Fridays, with night tickets valid from 4 PM. Check that it is open on Feb 26 before you buy.'),
        used.length > 0 && links(used.map((m) => [m === 'night' ? 'Keystone night skiing' : `${T.mountains[m].label} tickets`, T.mountains[m].link])))),
      spot('lodging', card('Lodging',
        lodgingDetails())),
      spot('gear', card('Gear',
        select('f-gear', 'Rent or bring my own', plan.gear, Object.fromEntries(Object.entries(T.gear).map(([k, o]) => [k, o.perDay ? `${o.label}, about ${money(o.perDay)} a day` : o.flat ? `${o.label}, about ${money(o.flat)} round trip` : o.label])), set('gear'), { empty: 'Not decided', disabled: ro }),
        gearLinks.length > 0 && links(gearLinks),
        plan.gear === 'fly' && h('p', { class: 'muted' }, "Based on United's $45 first checked bag each way, paid online ahead of time. A snowboard bag and a boot bag usually count as one. Check United's weight limits, and note that other airlines differ. A bag to carry the board is extra if you need one."),
        h('div', { class: 'grid' }, Object.entries(T.items).map(([k, label]) => select(`f-item-${k}`, label, plan.items[k] || '', Object.fromEntries(T.itemChoices.map((c) => [c, c])),
          (v) => change((p) => { if (v) p.items[k] = v; else delete p.items[k]; }), { empty: 'Not decided', disabled: ro }))))),
      card('Getting around',
        h('div', { class: 'grid' }, select('f-transport', 'How', plan.transport, labels(T.transport), set('transport'), { empty: 'Not decided', disabled: ro }),
          h('div', {}, h('label', { for: 'f-tcost' }, 'My share, if you have a price ($)'), h('input', { id: 'f-tcost', type: 'number', min: 0, max: 5000, inputmode: 'numeric', disabled: ro, value: plan.transportCost ?? '', onchange: (e) => change((p) => { p.transportCost = dollars(e.target.value); }) }))),
        links(T.transportLinks)),
      card('Food', h('label', { for: 'f-food' }, 'My food budget for the trip ($)'),
        h('input', { id: 'f-food', type: 'number', min: 0, max: 5000, inputmode: 'numeric', disabled: ro, value: plan.foodCost ?? '', onchange: (e) => change((p) => { p.foodCost = dollars(e.target.value); }) })),
      spot('drives', drivesCard(plan)),
      spot('stops', stopsCard(plan, ro)),
      card('Notes', ro ? h('p', { class: 'note' }, plan.notes || 'None.') : [h('label', { for: 'f-notes' }, 'Anything else the group should know'),
        h('textarea', { id: 'f-notes', rows: 3, maxlength: 600, value: plan.notes, oninput: (e) => change((p) => { p.notes = e.target.value; }, false) })]),
    ];
  }

  function lodgingDetails() {
    const l = T.lodging;
    return [h('p', {}, h('strong', {}, `Booked: ${l.name}. `), `${l.place}. ${T.nights} nights, Fri Feb 26 to Mon Mar 1, at ${money(l.cost)} each.`),
      h('p', {}, l.address),
      h('p', { class: 'muted' }, `Check-in is ${l.checkin} on Friday. Check-out is ${l.checkout} on Monday. The resort says it runs a free shuttle to Vail Mountain.`),
      links([['Map', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.name}, ${l.address}`)}`], ['Resort website', l.link]])];
  }

  // Asks in place before replacing or removing something.
  function confirmButton(label, sure, action) {
    const box = h('span', { class: 'row' });
    const first = () => box.replaceChildren(h('button', { type: 'button', class: 'quiet', onclick: () => {
      if (!sure) return action();
      box.replaceChildren(h('button', { type: 'button', class: 'btn', onclick: action }, sure), h('button', { type: 'button', class: 'quiet', onclick: first }, 'Cancel'));
    } }, label));
    first();
    return box;
  }

  function dayLines(plan, day) {
    const legs = drives(plan, day);
    const out = legs.map((l) => h('p', {}, `${T.places[l.from].label} to ${T.places[l.to].label}: ${Math.round(l.miles)} mi, ${duration(l.minutes)}. `,
      link('Live traffic', mapsUrl(T.places[l.from].query, T.places[l.to].query))));
    for (const s of plan.stops.filter((x) => x.day === day)) {
      out.push(h('p', {}, `Stop: ${s.title}. `, s.place && link('Directions', mapsUrl(T.places.base.query, s.place))));
    }
    if (day === 'mon') {
      const l = leaveBy(plan);
      out.push(h('p', {}, h('strong', {}, `Leave ${T.places.base.label} by ${l.at}.`)), h('p', { class: 'muted' }, `${l.why} Check-out is ${T.lodging.checkout}.`));
      if (l.note) out.push(h('p', { class: 'muted' }, l.note));
      if (l.untimed) out.push(h('p', { class: 'differs' }, "This doesn't include time for the Monday stops. Leave earlier."));
    }
    return out.length ? out : [h('p', {}, 'No driving planned.')];
  }

  const TRAFFIC = { fri: 'I-70 west is busiest from about 2 to 7 PM.', sun: 'I-70 east is busiest from about 3 to 6 PM.' };

  let map = null;
  function drivesCard(plan) {
    const box = h('div', { class: 'map', role: 'img', 'aria-label': 'Map of the places in this plan. The drives are listed below it.' });
    const pick = select('map-day', 'Show on the map', state.mapDay, { all: 'All days', ...Object.fromEntries(T.days.map((d) => [d.id, d.label])) }, (v) => { state.mapDay = v; drawMap(box, plan); });
    setTimeout(() => drawMap(box, plan));
    return card('Drives', pick, box,
      h('p', { class: 'muted' }, 'Map lines are simplified. Times are for clear roads from West Vail. Snow can add a lot, and traction rules can apply.'),
      T.days.map((d) => h('div', { class: 'day' }, h('h3', {}, d.label), dayLines(plan, d.id), TRAFFIC[d.id] && h('p', { class: 'muted' }, TRAFFIC[d.id]))));
  }

  function shape(from, to) {
    const forward = T.shapes[`${from}>${to}`];
    const back = T.shapes[`${to}>${from}`];
    return [T.places[from].at, ...(forward || [...(back || [])].reverse()), T.places[to].at];
  }

  function drawMap(box, plan) {
    if (map) { map.remove(); map = null; }
    if (!window.L || !box.isConnected) return;
    const touch = matchMedia('(pointer: coarse)').matches;
    // One finger scrolls the page on a phone; two fingers move the map.
    map = L.map(box, { scrollWheelZoom: false, dragging: !touch, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    const bounds = L.latLngBounds([]);
    const mark = (at, label, color, side = 'top') => {
      bounds.extend(at);
      L.circleMarker(at, { radius: 8, color: '#fff', weight: 2, fillColor: color, fillOpacity: 1 }).addTo(map).bindTooltip(h('span', {}, label), { permanent: true, direction: side, offset: { top: [0, -6], bottom: [0, 6], left: [-6, 0], right: [6, 0] }[side] });
    };
    const shown = new Map();
    for (const d of T.days.filter((x) => state.mapDay === 'all' || state.mapDay === x.id)) {
      const mapped = plan.stops.filter((s) => s.day === d.id && known(s)).map((s) => known(s));
      for (const l of drives(plan, d.id)) {
        L.polyline(shape(l.from, l.to), { color: '#1d4ed8', weight: 4, opacity: 0.8 }).addTo(map);
        shown.set(l.from, true); shown.set(l.to, true);
      }
      for (const s of mapped) mark(s.at, s.title, '#d97706');
    }
    if (!shown.size) shown.set('base', true);
    for (const key of shown.keys()) mark(T.places[key].at, T.places[key].label, key === 'base' ? '#059669' : '#1d4ed8', { base: 'left', copper: 'bottom', keystone: 'right' }[key]);
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 11 });
  }

  // ---------- Stops ----------
  function allStops() {
    const list = new Map(T.stops.map((s) => [s.id, { ...cleanStop(s), people: [] }]));
    for (const person of T.people) for (const s of state.plans[person] ? state.plans[person].stops : []) {
      if (!list.has(s.id)) list.set(s.id, { ...s, people: [] });
      list.get(s.id).people.push(person);
    }
    return [...list.values()];
  }

  function stopsCard(plan, ro) {
    const inPlan = (s) => plan.stops.some((x) => x.id === s.id);
    const list = allStops().filter((s) => !ro || inPlan(s));
    const full = plan.stops.length >= MAX_STOPS;
    const rows = list.map((shared) => {
      const s = plan.stops.find((x) => x.id === shared.id) || shared;
      const info = known(s);
      return h('div', { class: 'stop' }, h('h3', {}, s.title),
        h('p', { class: 'muted' }, [inPlan(s) ? dayName(s.day) : null, s.cost !== null ? `about ${money(s.cost)} each` : null, shared.people.length ? `In: ${shared.people.join(', ')}` : 'Nobody yet'].filter(Boolean).join(' · ')),
        s.note && h('p', { class: 'note' }, s.note), info && h('p', { class: 'muted' }, info.monday),
        h('div', { class: 'links' }, s.place && link('Map', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.place)}`), info && link('Website', info.link)),
        !ro && (inPlan(s)
          ? h('div', { class: 'grid' }, select(`stop-day-${s.id}`, 'Day', s.day, { any: 'Any day', ...Object.fromEntries(T.days.map((d) => [d.id, d.label])) }, (v) => change((p) => { p.stops.find((x) => x.id === s.id).day = v; })),
            h('div', { class: 'row' }, confirmButton('Take out of my plan', shared.people.length === 1 && !info ? 'Remove for everyone' : null, () => change((p) => { p.stops = p.stops.filter((x) => x.id !== s.id); }))))
          : h('button', { type: 'button', class: 'quiet', disabled: full, onclick: () => change((p) => { p.stops.push(cleanStop(s)); }) }, 'Add to my plan')));
    });
    return card('Extra stops and ideas',
      ro ? (list.length ? null : h('p', { class: 'muted' }, 'None in this plan.')) : h('p', { class: 'muted' }, full ? `That's the most one plan can hold (${MAX_STOPS}).` : 'Add one to your plan, or make up your own. The others can then add it too.'),
      rows, !ro && !full && stopForm());
  }

  function stopForm() {
    const field = (id, label, props) => h('div', {}, h('label', { for: id }, label), h('input', { id, ...props }));
    const error = h('p', { class: 'differs', role: 'alert' });
    const form = h('form', { onsubmit: (e) => {
      e.preventDefault();
      const v = (id) => form.querySelector('#' + id).value;
      const stop = cleanStop({ id: 'x-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, '0')).join(''), title: v('n-title'), day: v('n-day'), place: v('n-place'), cost: v('n-cost') === '' ? null : v('n-cost'), note: v('n-note') });
      if (!stop) { error.textContent = 'Give it a name first.'; return; }
      change((p) => { p.stops.push(stop); });
    } },
    h('div', { class: 'grid' },
      field('n-title', 'What is it?', { maxlength: 80, placeholder: 'Hot springs, brewery, tubing…' }),
      select('n-day', 'Day', 'any', { any: 'Any day', ...Object.fromEntries(T.days.map((d) => [d.id, d.label])) }, () => {}),
      field('n-place', 'Place or address (optional)', { maxlength: 120 }),
      field('n-cost', 'Cost each in $ (optional)', { type: 'number', min: 0, max: 5000, inputmode: 'numeric' }),
      field('n-note', 'Note (optional)', { maxlength: 200 })),
    error, h('button', { type: 'submit', class: 'btn' }, 'Add stop'));
    return h('details', {}, h('summary', {}, 'Add my own stop or idea'), form);
  }

  // ---------- Compare ----------
  const started = () => T.people.filter((p) => state.plans[p]);

  function tally(field) {
    const counts = new Map();
    for (const p of started()) {
      const c = choice(state.plans[p], field);
      const label = c ? c.label : null;
      if (label) counts.set(label, [...(counts.get(label) || []), p]);
    }
    return [...counts.entries()].sort((a, b) => b[1].length - a[1].length);
  }

  function verdict(field) {
    const t = tally(field);
    const n = started().length;
    if (!t.length) return { text: 'Nobody has picked', cls: 'split', pick: null };
    const [label, people] = t[0];
    if (people.length === T.people.length) return { text: 'All four agree', cls: 'agree', pick: label };
    if (t.length === 1) return { text: people.length === n && n > 1 ? (n === 2 ? 'Both agree so far' : `All ${n} agree so far`) : `${people.length} picked so far`, cls: 'agree', pick: label };
    if (t[1][1].length === people.length) return { text: 'Tied', cls: 'split', pick: null };
    return { text: `${people.length} of ${t.reduce((s, x) => s + x[1].length, 0)} picked ${label}`, cls: 'split', pick: label };
  }

  function costCard() {
    return card('Cost per person', h('ul', { class: 'lines' }, T.people.map((p) => {
      const plan = state.plans[p];
      if (!plan) return h('li', {}, h('span', {}, p), h('span', { class: 'muted' }, 'Not started'));
      const c = costs(plan);
      return h('li', {}, h('span', {}, p), h('span', {}, h('strong', {}, money(c.total)), c.missing.length > 0 && [h('br'), h('span', { class: 'muted' }, `Not counting ${c.missing.join(', ')}`)]));
    })), h('p', { class: 'muted' }, 'Rough planning estimates, before flights and food. Check real prices before you book.'));
  }

  function compareView() {
    if (!started().length) return [card('Compare', h('p', {}, 'Nobody has started a plan yet. Pick your name above and start yours.'))];
    return [costCard(), FIELDS.map(([f, label]) => {
      const v = verdict(f);
      return h('section', { class: 'card' }, h('div', { class: 'head' }, h('h2', {}, label), h('span', { class: v.cls }, v.text)),
        h('ul', { class: 'lines' }, T.people.map((p) => {
          const c = state.plans[p] && choice(state.plans[p], f);
          return h('li', {}, h('span', {}, p), h('span', { class: c ? (v.pick && c.label !== v.pick ? 'differs' : '') : 'muted' }, c ? c.label : state.plans[p] ? 'Not decided' : 'Not started'));
        })));
    }), stopsSummary()];
  }

  function stopsSummary() {
    const list = allStops().filter((s) => s.people.length).sort((a, b) => b.people.length - a.people.length);
    return card('Extra stops', list.length ? h('ul', { class: 'lines' }, list.map((s) => h('li', {}, h('span', {}, s.title, h('br'), h('span', { class: 'muted' }, [dayName(s.day), s.place].filter(Boolean).join(' · '))), h('span', {}, s.people.join(', '))))) : h('p', { class: 'muted' }, 'None picked yet.'));
  }

  // ---------- Summary ----------
  // The group plan takes the most popular choice. A tie stays open instead of being settled by the page.
  function groupPlan() {
    const plan = newPlan();
    for (const [f] of FIELDS) {
      const pick = verdict(f).pick;
      const list = ['fri', 'sat', 'sun'].includes(f) ? T.mountains : f === 'ticket' ? T.tickets : T[f];
      const key = Object.keys(list).find((k) => list[k].label === pick);
      if (key) plan[f] = key; else if (['gear', 'transport'].includes(f)) plan[f] = '';
    }
    plan.stops = allStops().filter((s) => s.people.length > started().length / 2).map(cleanStop);
    return plan;
  }

  function summaryText(plan) {
    const lines = ['Fogerty Bros Colorado trip, Feb 26 to Mar 1, 2027', '', 'Where the group is leaning:'];
    for (const [f, label] of FIELDS) { const v = verdict(f); lines.push(`- ${label}: ${v.pick || 'open'} (${v.text.toLowerCase()})`); }
    lines.push(`- Lodging: ${T.lodging.name}, ${T.lodging.address} (booked, ${money(T.lodging.cost)}, check-in ${T.lodging.checkin} Friday, check-out ${T.lodging.checkout} Monday)`);
    lines.push('', 'Cost per person so far, before flights and food:');
    for (const p of T.people) {
      const c = state.plans[p] && costs(state.plans[p]);
      lines.push(`- ${p}: ${c ? money(c.total) + (c.missing.length ? ` (not counting ${c.missing.join(', ')})` : '') : 'not started'}`);
    }
    const stops = allStops().filter((s) => s.people.length);
    if (stops.length) lines.push('', 'Extra stops:', ...stops.map((s) => `- ${s.title} (${s.people.join(', ')})`));
    lines.push('', `Monday: leave ${T.places.base.label} by ${leaveBy(plan).at}.`, location.href.split('#')[0]);
    return lines.join('\n');
  }

  function summaryView() {
    const n = started().length;
    const plan = groupPlan();
    const open = FIELDS.filter(([f]) => !verdict(f).pick).map(([, label]) => label);
    const waiting = T.people.filter((p) => !state.plans[p]);
    const buy = started().map((p) => [p, Object.keys(T.items).filter((k) => state.plans[p].items[k] === 'Buy').map((k) => T.items[k].toLowerCase())]).filter((x) => x[1].length);
    const notes = started().filter((p) => state.plans[p].notes.trim());
    return [
      h('section', { class: 'card' }, h('h2', {}, 'Trip summary'),
        h('p', {}, n === 0 ? 'No plans yet. Pick your name above to start yours.' : `Built from ${n} of 4 plans, using the most popular choice for each part.`),
        waiting.length > 0 && n > 0 && h('p', { class: 'muted' }, `Still waiting on ${waiting.join(', ')}.`),
        n > 0 && h('ul', { class: 'lines' }, FIELDS.map(([f, label]) => { const v = verdict(f); return h('li', {}, h('span', {}, label), h('span', {}, v.pick || 'Open', h('br'), h('span', { class: v.cls }, v.text))); })),
        n > 0 && h('div', { class: 'row noprint' }, h('button', { type: 'button', class: 'btn', onclick: (e) => copy(summaryText(plan), e.target) }, 'Copy for the group chat'), h('button', { type: 'button', class: 'quiet', onclick: () => print() }, 'Print or save as PDF'))),
      card('Flights', h('p', {}, 'Out: Fri Feb 26, UA 2167, St. Louis 8:53 AM to Denver 10:25 AM.'), h('p', {}, 'Home: Mon Mar 1, UA 1422, Denver 5:50 PM to St. Louis 8:54 PM.'), h('p', { class: 'muted' }, "These are Casey's. The other three are booked separately, at about the same times.")),
      card('Lodging', lodgingDetails()),
      n > 0 && card('Day by day', ['fri', 'sat', 'sun'].some((d) => !verdict(d).pick) && h('p', { class: 'differs' }, 'Days that are tied show the original plan for now.'),
        T.days.map((d) => h('div', { class: 'day' }, h('h3', {}, d.ski ? `${d.label}: ${T.mountains[plan[d.id]].label}` : `${d.label}: fly home`), dayLines(plan, d.id), TRAFFIC[d.id] && h('p', { class: 'muted' }, TRAFFIC[d.id]))),
        h('p', { class: 'muted' }, 'Stops appear here once more than half of the plans include them.')),
      n > 0 && costCard(), n > 0 && stopsSummary(),
      buy.length > 0 && card('Still to buy', h('ul', { class: 'lines' }, buy.map(([p, what]) => h('li', {}, h('span', {}, p), h('span', {}, what.join(', ')))))),
      notes.length > 0 && card('Notes', notes.map((p) => h('div', { class: 'day' }, h('h3', {}, p), h('p', { class: 'note' }, state.plans[p].notes)))),
      card('To settle and book', n > 0 && h('p', {}, open.length ? `Still open: ${open.join(', ')}.` : 'Every main choice has a favorite.'),
        h('h3', {}, 'Lift tickets'), links(['keystone', 'vail', 'copper'].map((m) => [T.mountains[m].label, T.mountains[m].link])),
        h('h3', {}, 'Getting there'), links(T.transportLinks),
        h('h3', {}, 'ClickUp tasks (members only)'), links(T.tasks)),
    ];
  }

  // ---------- Frame ----------
  function renderTabs() {
    document.getElementById('tabs').replaceChildren(...[...T.people, 'compare', 'summary'].map((v) => h('button', {
      type: 'button', class: T.people.includes(v) ? '' : 'wide', 'aria-current': state.view === v ? 'page' : null, 'data-view': v,
      onclick: () => { state.view = v; history.replaceState(null, '', '#' + v); render(); scrollTo(0, 0); },
    }, T.people.includes(v) ? v : v === 'compare' ? 'Compare' : 'Summary')));
  }

  function renderNotice() {
    const box = document.getElementById('notice');
    const out = [];
    if (incoming) {
      const { person, plan } = incoming;
      const own = person === state.me;
      const done = () => { incoming = null; render(); };
      out.push(h('div', { class: 'notice' }, h('p', {}, own ? 'This link has a saved copy of my plan. Opening it replaces what is on this phone.' : `Someone sent ${person}'s plan.`),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => {
          state.plans[person] = plan;
          if (own) state.dirty[person] = true;
          writeLocal(); state.view = person; done(); if (own) queueSync();
        } }, own ? 'Replace mine' : `Add ${person}'s plan`), h('button', { type: 'button', class: 'quiet', onclick: done }, 'Ignore'))));
    }
    if (state.url && state.askCode) {
      const input = h('input', { id: 'code', autocomplete: 'off', autocapitalize: 'none', maxlength: 80 });
      out.push(h('form', { class: 'notice ph-no-capture', onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; state.code = input.value.trim(); state.bad = false; writeLocal(); sync(); } },
        h('label', { for: 'code' }, 'Group code'), h('p', { class: 'muted' }, "Ask Casey for it. You only enter it once on each phone, and it opens everyone's plans."), input, h('button', { type: 'submit', class: 'btn' }, 'Open plans')));
    }
    if (!state.url && state.configRead) {
      out.push(h('p', { class: 'notice' }, "Shared saving isn't on yet, so plans stay on this phone. To share yours, open your plan and tap Copy my plan link."));
    }
    if (!state.me) out.push(h('p', { class: 'muted' }, 'Pick your name to make or change your plan.'));
    box.replaceChildren(...out);
  }

  function render() {
    const keep = document.activeElement && document.activeElement.id;
    renderTabs();
    renderNotice();
    document.getElementById('refresh').hidden = !state.url;
    document.getElementById('tour').hidden = !state.me;
    const view = state.view === 'compare' ? compareView() : state.view === 'summary' ? summaryView() : planView(state.view);
    if (map) { map.remove(); map = null; }
    document.getElementById('view').replaceChildren(...view.flat(3).filter(Boolean));
    // Redrawing replaces the control that was just used, so put the focus back on it.
    const again = keep && document.getElementById(keep);
    if (again && again !== document.activeElement) again.focus({ preventScroll: true });
    tour.place();
  }

  // ---------- Tour ----------
  const tour = window.TRIP_TOUR;

  function startTour(offer) {
    const fresh = !state.plans[state.me];
    tour.start({
      offer, name: state.me, finish: fresh ? 'Start my plan' : 'Done',
      show: (view) => { state.view = view === 'me' ? state.me : view; render(); },
      closed: (finished) => {
        state.toured[state.me] = true;
        state.view = state.me;
        writeLocal();
        if (finished && fresh && !state.plans[state.me]) change(() => {}); else render();
        scrollTo(0, 0);
      },
    });
  }

  // Offered once to each person, after the page has settled and never while they are filling something in.
  function offerTour() {
    const ready = state.configRead && !state.askCode && !incoming && (!state.url || state.loaded);
    const busy = document.getElementById('view').contains(document.activeElement);
    if (state.me && !state.toured[state.me] && ready && !busy && !tour.open) startTour(true);
  }

  // ---------- Usage stats (PostHog 1.467.13) ----------
  // Links to this page can carry the group code or a whole plan after the #, so that part never leaves the phone.
  function withoutSecrets(value) {
    if (typeof value === 'string') return value.replace(/#(code|plan)=[^\s"']*/gi, '');
    if (Array.isArray(value)) return value.map(withoutSecrets);
    if (value && Object.getPrototypeOf(value) === Object.prototype) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withoutSecrets(v)]));
    return value;
  }

  // Visits are listed under the name picked on the page. Changing the name starts a new visit, so two people on one phone stay apart.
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
      const { posthog } = await import('./vendor/posthog/posthog.js');
      posthog.init(key, {
        api_host: host, defaults: '2026-08-30', person_profiles: 'identified_only',
        disable_capture_url_hashes: true, before_send: withoutSecrets,
        disable_surveys: true, enable_recording_console_log: false,
        // Recordings leave out what people type, their notes, and every request, because requests to save a plan contain the group code.
        session_recording: { maskAllInputs: true, selectMaskingFn: () => 'unmasked', maskTextSelector: '.note', maskCapturedNetworkRequestFn: () => null, recordBody: false, recordHeaders: false,
          compress_events: false }, // Uncompressed so withoutSecrets can check recordings too. Requests are still compressed.
      });
      stats = posthog;
      nameVisitor();
      document.getElementById('recorded').hidden = false;
    } catch { /* The planner works the same without stats. */ }
  }

  async function start() {
    readLocal();
    if (state.me) state.view = state.me;
    readHash();
    const who = document.getElementById('who');
    who.replaceChildren(h('option', { value: '' }, 'Pick a name'), ...T.people.map((p) => h('option', { value: p }, p)));
    who.value = state.me;
    who.addEventListener('change', () => { state.me = who.value; if (state.me) state.view = state.me; writeLocal(); nameVisitor(); render(); offerTour(); });
    document.getElementById('tour').addEventListener('click', () => startTour(false));
    document.getElementById('refresh').addEventListener('click', () => { state.bad = false; sync(); });
    addEventListener('hashchange', () => { readHash(); render(); if (state.url) sync(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { state.bad = false; sync(); } });
    render();
    try {
      const res = await fetch('config.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('config');
      const { url, posthog } = await res.json();
      if (typeof url === 'string' && url.startsWith('https://')) state.url = url;
      state.configRead = true;
      startStats(posthog);
    } catch { setStatus("Couldn't check for the group's plans. Reload to try again.", true); }
    render();
    if (!state.url) offerTour();
    sync();
  }
  start();
})();
