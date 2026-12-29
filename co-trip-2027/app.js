(function () {
  'use strict';
  const T = window.TRIP;
  const STORE = 'cotrip2027';
  const MAX_STOPS = 8;
  const VIEWS = { trip: 'Our trip', gear: 'Gear', summary: 'Summary' };

  // ---------- Saved data ----------
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const text = (v, max) => (typeof v === 'string' ? v.replace(/\r/g, '').slice(0, max) : '');
  const dollars = (v) => (v !== '' && v !== null && Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.min(5000, Math.round(Number(v))) : null);
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const pick = (list) => (v) => (typeof v === 'string' && has(list, v) ? v : undefined);
  const amount = (v) => (v === null ? null : dollars(v) ?? undefined);

  // The choices everyone shares. Each check returns undefined for a value that can't be used.
  const GROUP = {
    fri: pick(T.mountains),
    sat: (v) => (v === 'night' ? undefined : pick(T.mountains)(v)),
    sun: (v) => (v === 'night' ? undefined : pick(T.mountains)(v)),
    ticket: pick(T.tickets), ticketCost: amount,
    car: pick(T.cars), carCost: amount,
    brewery: pick(T.breweries), pickup: pick(T.pickups), gearDeal: (v) => (v === null ? null : dollars(v) === null ? undefined : Math.min(60, dollars(v))),
    groceries: (v) => (typeof v === 'string' ? text(v, 600) : undefined),
    ...Object.fromEntries(T.meals.map((m) => [`meal-${m.id}`, (v) => (v === '' || (pick(T.mealChoices)(v) && T.mealChoices[v][m.kind] !== undefined) ? v : undefined)])),
  };
  const checkGroup = (key, v) => {
    if (has(GROUP, key)) return GROUP[key](v);
    if (/^stop:[a-z0-9-]{3,40}$/.test(key)) return v === null ? null : cleanStop({ ...v, id: key.slice(5) }) || undefined;
    return undefined;
  };

  // One entry per person: their gear and notes, plus the shared choices they made, each with the time they made it.
  // The newest choice wins, so everyone sees one plan although each phone only ever saves its own entry.
  function newPlan() {
    return { gear: '', gearCost: null, items: {}, itemCosts: {}, notes: '', group: {}, updated: 0 };
  }

  // From when everyone had a separate plan. Kept as they were, and used until someone makes a shared choice.
  const OLD_TEXT = ['fri', 'sat', 'sun', 'ticket', 'lodging', 'transport'];
  const OLD_COSTS = ['transportCost', 'foodCost'];

  // Everything read from this phone or the shared store passes through here, so a bad value can't break the page.
  function clean(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.prep && !raw.updated) return null; // Only body prep progress so far, so there is no trip plan yet.
    const p = newPlan();
    if (has(T.gear, raw.gear)) p.gear = raw.gear;
    p.gearCost = dollars(raw.gearCost ?? null);
    for (const k of Object.keys(T.items)) {
      if (T.itemChoices.includes(raw.items && raw.items[k])) p.items[k] = raw.items[k];
      const cost = dollars((raw.itemCosts && raw.itemCosts[k]) ?? null);
      if (cost !== null) p.itemCosts[k] = cost;
    }
    p.notes = text(raw.notes, 600);
    for (const [key, entry] of Object.entries(raw.group && typeof raw.group === 'object' ? raw.group : {}).slice(0, 80)) {
      if (!Array.isArray(entry) || !(Number(entry[1]) > 0)) continue;
      const v = checkGroup(key, entry[0]);
      if (v !== undefined) p.group[key] = [v, Number(entry[1])];
    }
    for (const f of OLD_TEXT) if (typeof raw[f] === 'string') p[f] = raw[f].slice(0, 20);
    for (const f of OLD_COSTS) if (dollars(raw[f] ?? null) !== null) p[f] = dollars(raw[f]);
    const stops = (Array.isArray(raw.stops) ? raw.stops.slice(0, MAX_STOPS) : []).map(cleanStop).filter(Boolean);
    if (stops.length) p.stops = stops;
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

  const people = () => T.people.filter((p) => state.plans[p]);

  // The newest shared choice for a key: its value, who made it and when.
  function shared(key) {
    let best = null;
    for (const p of people()) {
      const entry = has(state.plans[p].group, key) ? state.plans[p].group[key] : null;
      if (entry && (!best || entry[1] > best.at)) best = { v: entry[0], by: p, at: entry[1] };
    }
    return best;
  }

  // What most of the earlier separate plans had. Nobody ahead means no answer.
  function earlier(read) {
    const counts = new Map();
    for (const p of people()) { const v = read(state.plans[p]); if (v !== undefined) counts.set(v, (counts.get(v) || 0) + 1); }
    const ranked = [...counts].sort((a, b) => b[1] - a[1]);
    return ranked.length && (ranked.length === 1 || ranked[0][1] > ranked[1][1]) ? ranked[0][0] : undefined;
  }

  // The one group plan, worked out from everyone's entries.
  function trip() {
    const g = { by: {} };
    const start = { fri: 'night', sat: 'vail', sun: 'copper', ticket: 'advance', ticketCost: null, car: '', carCost: null, brewery: '', pickup: '', gearDeal: null, groceries: '' };
    for (const key of Object.keys(GROUP)) {
      const s = shared(key);
      if (s) { g[key] = s.v; g.by[key] = s.by; } else g[key] = start[key] ?? (key in start ? null : '');
    }
    // The night session replaced the full Friday that every earlier plan started with.
    for (const key of ['fri', 'sat', 'sun', 'ticket']) if (!g.by[key]) g[key] = earlier((p) => (key === 'fri' && p.fri === 'keystone' ? 'night' : GROUP[key](p[key]))) || g[key];
    if (!g.by.brewery) g.brewery = earlier((p) => ((p.stops || []).find((s) => s.day === 'mon' && has(T.breweries, s.id)) || {}).id) || '';

    if (!g.by.pickup) g.pickup = earlier((p) => (has(T.pickups, p.gear) ? p.gear : undefined)) || '';

    const stops = new Map();
    for (const p of people()) for (const s of state.plans[p].stops || []) if (!T.oldStops.includes(s.id)) stops.set(s.id, s);
    for (const p of people()) for (const key of Object.keys(state.plans[p].group)) {
      if (!key.startsWith('stop:')) continue;
      const s = shared(key);
      if (s.v) stops.set(s.v.id, s.v); else stops.delete(key.slice(5));
    }
    g.ideas = [...stops.values()];
    const beer = T.breweries[g.brewery];
    g.stops = [...(beer && beer.drive ? [{ id: g.brewery, title: beer.label, day: 'mon', place: beer.place, cost: null, note: '' }] : []), ...g.ideas];
    return g;
  }

  const skiDays = (g) => ['fri', 'sat', 'sun'].filter((d) => g[d] !== 'none');
  const dayName = (id) => (T.days.find((d) => d.id === id) || { label: 'Any day' }).label;
  const known = (stop) => (has(T.breweries, stop.id) ? T.breweries[stop.id] : undefined);
  const DAY_OPTIONS = { any: 'Any day', ...Object.fromEntries(T.days.map((d) => [d.id, d.label])) };

  // ---------- Costs ----------
  // Each line is [label, dollars per person]. null means nobody has a number for it yet.
  function groupCosts(g) {
    const lines = [['Lift tickets', g.ticketCost ?? ticketPrice(g)], ['Lodging', T.lodging.cost]];
    const car = carTotal(g);
    lines.push(['Car, split four ways', car === null ? null : car / T.people.length]);
    const extras = T.carExtras.gas + T.carExtras.parking;
    if (g.car && T.cars[g.car].perDay) lines.push(['Gas and parking, split four ways', extras / T.people.length]);
    const meals = T.meals.map((m) => mealCost(g, m));
    lines.push(['Food', meals.every((c) => c === null) ? null : meals.reduce((sum, c) => sum + (c || 0), 0)]);
    if (g.ideas.length) {
      const priced = g.ideas.filter((s) => s.cost !== null);
      lines.push(['Other stops', priced.length ? priced.reduce((sum, s) => sum + s.cost, 0) : null]);
    }
    return lines;
  }
  function ticketPrice(g) {
    const ticket = T.tickets[g.ticket];
    // The window price is for full days, so it doesn't apply to the night session.
    return skiDays(g).reduce((sum, d) => sum + (ticket.perDay === undefined || (ticket.perDay && T.mountains[g[d]].friday) ? T.mountains[g[d]].advance : ticket.perDay), 0);
  }
  const carPrice = (g) => (g.car && T.cars[g.car].perDay ? T.cars[g.car].perDay * T.rentalDays : null);
  const carTotal = (g) => g.carCost ?? carPrice(g);
  const mealCost = (g, m) => (g[`meal-${m.id}`] ? T.mealChoices[g[`meal-${m.id}`]][m.kind] : null);

  function gearCost(plan, g) {
    if (!plan) return null;
    const base = plan.gearCost ?? shopPrice(plan, g);
    const extras = Object.keys(T.items).map((k) => itemCost(plan, g, k)).filter((c) => c !== null);
    return base === null && !extras.length ? null : (base || 0) + extras.reduce((sum, c) => sum + c, 0);
  }

  // Typical rent for this many days, less any discount the group was given.
  const rentFor = (perDay, g) => Math.round(perDay * skiDays(g).length * (1 - (g.gearDeal || 0) / 100));
  const rents = (plan, k) => !['Own', 'Buy'].includes(plan.items[k]);
  const isRental = (plan) => Boolean(T.gear[plan.gear] && T.gear[plan.gear].perDay);

  // What the chosen shop usually costs. Its daily price covers a board and boots, so someone with their own board pays for boots alone.
  function shopPrice(plan, g) {
    const shop = T.gear[plan.gear];
    if (!shop) return null;
    if (!shop.perDay) return shop.flat ?? 0;
    return rents(plan, 'board') ? rentFor(shop.perDay, g) : rents(plan, 'boots') ? rentFor(T.items.boots.rent, g) : 0;
  }

  // Boards and boots are rented as a set, so neither is counted twice.
  const included = (plan, k) => plan.items[k] === 'Rent' && ((k === 'board' && isRental(plan)) || (k === 'boots' && (isRental(plan) || plan.items.board === 'Rent')));
  function itemPrice(plan, g, k) {
    if (included(plan, k)) return 0;
    if (plan.items[k] === 'Buy') return T.items[k].buy;
    return plan.items[k] === 'Rent' && T.items[k].rent ? rentFor(T.items[k].rent, g) : null;
  }
  const itemCost = (plan, g, k) => (!['Rent', 'Buy'].includes(plan.items[k]) ? null : has(plan.itemCosts, k) ? plan.itemCosts[k] : itemPrice(plan, g, k));

  function costs(person, g) {
    const lines = [...groupCosts(g), ['Gear', gearCost(state.plans[person], g)]];
    return { lines, total: lines.reduce((sum, l) => sum + (l[1] || 0), 0), missing: lines.filter((l) => l[1] === null).map((l) => l[0].split(',')[0].toLowerCase()) };
  }

  // ---------- Drives ----------
  function leg(from, to) {
    const [miles, minutes] = T.drives[`${from}>${to}`];
    return { from, to, miles, minutes };
  }

  function drives(g, day) {
    if (day === 'mon') return [leg('base', 'den')];
    const hill = T.mountains[g[day]].place || g[day];
    if (day === 'fri') {
      const shop = g.pickup && T.pickups[g.pickup].at;
      const route = ['den', ...(shop ? [shop] : []), ...(hill === 'none' ? [] : [hill]), 'base'];
      return route.slice(1).map((to, i) => [route[i], to]).filter(([from, to]) => from !== to).map(([from, to]) => leg(from, to));
    }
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

  // Friday from landing to the first run: each step with its time, and how long is left to ride.
  function friday(g) {
    const f = T.friday;
    const hill = T.mountains[g.fri];
    const stop = T.pickups[g.pickup] || T.pickups.none;
    const legs = drives(g, 'fri');
    if (g.fri !== 'none') legs.pop(); // The drive back to the condo comes after riding.
    const steps = [];
    let now = f.landing;
    const add = (minutes, label) => { now += minutes; steps.push([clock(Math.round(now / 5) * 5), label]); };
    add(0, "Casey's flight lands");
    add(f.airport, 'Leave the airport with bags and the car');
    const lunch = g['meal-fri-l'] === 'out' ? f.lunch : 0;
    let slack = lunch + f.snow;
    legs.forEach((l) => {
      const atShop = stop.at === l.to;
      add(l.minutes + slack, `Reach ${T.places[l.to].label}`);
      slack = 0;
      if (atShop) add(f.pickup, `Leave ${stop.label.split(',')[0]} with the gear`);
    });
    if (g.pickup === 'other') { steps.pop(); add(stop.detour + f.pickup, `Reach ${T.places[legs[legs.length - 1].to].label}, after picking up gear on the way`); }
    if (g.pickup === 'resort') add(f.pickup, 'Gear picked up');
    const left = g.fri === 'none' ? null : Math.max(0, (hill.closes || 16 * 60) - Math.max(now, hill.opens || 9 * 60));
    const allows = [`${f.airport} minutes for bags and the car`, ...(lunch ? [`${lunch} for lunch`] : []), ...(g.pickup && g.pickup !== 'none' ? [`${f.pickup} to get the gear`] : []), `${f.snow} for snow or traffic`];
    return { steps, left, allows: `Allows ${allows.slice(0, -1).join(', ')} and ${allows[allows.length - 1]}.` };
  }

  // "3 hr of riding", or that there is none.
  const riding = (left) => (left < 5 ? 'no time to ride' : `${duration(left)} of riding`);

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
  const state = { me: '', code: '', plans: {}, prep: {}, dirty: {}, view: 'trip', url: '', mapDay: 'all', status: '', bad: false, askCode: false, loaded: false, toured: {} };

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

  const ERRORS = { setup: 'Shared saving has no group code set yet.', size: 'Your plan is too long to save. Shorten your notes or the grocery list.', person: "That name isn't on the list." };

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
      const plan = clean(plans[p]);
      if (state.dirty[p]) { // Changes that haven't reached the group yet are kept, next to newer shared choices from this person's other devices.
        const mine = state.plans[p].group;
        for (const [key, entry] of Object.entries(plan ? plan.group : {})) if (!has(mine, key) || entry[1] > mine[key][1]) mine[key] = entry;
        continue;
      }
      if (plan) state.plans[p] = plan; else delete state.plans[p];
    }
    state.loaded = true;
    state.askCode = false;
    writeLocal();
  }

  function failed(err, saving) {
    if (err.code === 'code') { state.askCode = true; setStatus(state.code ? 'That group code was not right.' : '', !!state.code); renderNotice(); return; }
    setStatus(ERRORS[err.code] || (saving ? 'Not saved to the group yet. Tap Refresh to retry.' : "Couldn't load the group's plan. Showing what's on this phone."), true);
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
    else setStatus(kept ? 'Saved on this phone.' : "This browser won't save your changes.", !kept);
    if (redraw) render();
  }

  // Changes one shared choice. The time is always later than the choice it replaces, even if a phone's clock is off.
  function setGroup(key, value, redraw = true) {
    const last = shared(key);
    change((p) => { p.group[key] = [value, Math.max(Date.now(), last ? last.at + 1 : 0)]; }, redraw);
  }

  function readHash() {
    const hash = location.hash.slice(1);
    if (hash.startsWith('code=')) {
      try { state.code = decodeURIComponent(hash.slice(5)).slice(0, 80); } catch { /* Not a valid code link. */ }
      writeLocal();
      history.replaceState(null, '', location.pathname + location.search);
    } else if (has(VIEWS, hash)) state.view = hash;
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

  const names = (obj) => Object.fromEntries(Object.entries(obj).map(([k, o]) => [k, o.label]));
  const madeBy = (g, key) => g.by[key] && h('p', { class: 'by' }, `Picked by ${g.by[key]}`);
  const groupSelect = (g, key, label, options, opts = {}) => select(`g-${key}`, label, g[key], options, (v) => setGroup(key, v), { disabled: !state.me, after: madeBy(g, key), ...opts });
  // Filled in with the typical price until someone types their own. An empty box goes back to the typical price.
  const costInput = (id, label, value, typical, onchange, disabled) => h('div', {}, h('label', { for: id }, label),
    h('input', { id, type: 'number', min: 0, max: 5000, inputmode: 'numeric', disabled, value: value ?? typical ?? '', onchange: (e) => { const v = dollars(e.target.value); onchange(v === typical ? null : v); } }),
    (value !== null || typical !== null) && h('p', { class: 'by' }, value === null ? 'Typical price' : typical === null ? 'Your price' : `Your price. Clear it for the typical ${money(typical)}.`));
  const placeLink = (name) => [name, `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, West Vail, CO`)}`];

  // ---------- Our trip ----------
  function tripView() {
    const g = trip();
    const lines = groupCosts(g);
    const ro = !state.me;
    const hills = (day) => Object.fromEntries(Object.entries(T.mountains).filter(([, m]) => day === 'fri' || !m.friday).map(([k, m]) => [k, m.label]));
    const used = [...new Set(skiDays(g).map((d) => g[d]))];
    return [
      h('section', { class: 'card' },
        h('div', { class: 'head' }, h('h2', {}, 'Our trip'), h('span', { class: 'muted' }, ro ? 'Pick your name to make changes' : 'Anyone can change this')),
        spot('total', h('div', { class: 'total' }, h('strong', {}, money(lines.reduce((sum, l) => sum + (l[1] || 0), 0))), h('span', { class: 'muted' }, 'each, estimated, before flights and your own gear'))),
        h('ul', { class: 'lines' }, lines.map(costLine))),
      card('Lodging', lodgingDetails()),
      spot('ski', card('Mountains and lift tickets',
        h('div', { class: 'grid' }, T.days.filter((d) => d.ski).map((d) => groupSelect(g, d.id, d.label, hills(d.id))),
          groupSelect(g, 'ticket', 'Lift tickets for all of us', names(T.tickets)),
          costInput('g-ticketCost', 'Price each for all days ($)', g.ticketCost, ticketPrice(g), (v) => setGroup('ticketCost', v), ro)),
        h('p', {}, h('strong', {}, 'Buy Vail and Keystone tickets by Jan 29. '), 'Vail Resorts takes up to 30% off the window price when you buy at least four weeks ahead.'),
        h('p', { class: 'muted' }, "There's no posted group rate for four people: Copper's starts at 20 (smaller groups can call 970-968-2882). If someone riding with you has an Epic Pass, they can buy the rest of you tickets at half the window price for Vail and Keystone."),
        h('p', { class: 'muted' }, "Ticket prices are high-end estimates, not prices for our dates. Vail runs about $209 to $259 online, but up to $374 at the window, so buy ahead. Copper lists $279, plus $5 for a new card, and its online price needs at least a day's notice."),
        h('p', { class: 'muted' }, 'Epic Day Passes and Ikon Session Passes are off sale for this season.'),
        g.fri === 'night' && h('p', { class: 'muted' }, 'Night skiing is listed for Fridays from January through March, 4 to 7 PM from River Run, with the last gondola down at 6:30. Tickets were about $155 on Dec 28 and can sell out. Check with Keystone before you buy.'),
        used.length > 0 && links(used.map((m) => [m === 'night' ? 'Keystone night skiing' : `${T.mountains[m].label} tickets`, T.mountains[m].link])))),
      fridayCard(g),
      spot('car', card('Rental car',
        h('div', { class: 'grid' },
          groupSelect(g, 'car', 'What to rent', Object.fromEntries(Object.entries(T.cars).map(([k, c]) => [k, c.perDay ? `${c.label}, about ${money(c.perDay * T.rentalDays)} total` : c.label])), { empty: 'Not decided' }),
          costInput('g-carCost', 'Price for the whole group ($)', g.carCost, carPrice(g), (v) => setGroup('carCost', v), ro)),
        g.car && T.cars[g.car].note && h('p', {}, T.cars[g.car].note),
        h('p', { class: 'muted' }, `Rough estimates for ${T.rentalDays} rental days from Denver airport, with taxes and fees. They come from dates around New Year, so get a real quote for Feb 26.`),
        h('p', { class: 'muted' }, `Gas (about ${money(T.carExtras.gas)}) and parking at the resort (about ${money(T.carExtras.parking)}) are counted separately. Parking may be free if the stay was booked by an owner. For Vail, take the free bus: the garages there can cost up to $50 a day.`),
        h('p', { class: 'muted' }, "On this stretch of I-70, Colorado requires winter, all-weather or M+S tires with 3/16 inch of tread, or chains, from September through May. Ask the rental company if the car meets the traction law."),
        links(T.carLinks))),
      mealsCard(g, ro),
      spot('stops', stopsCard(g, ro)),
      spot('drives', drivesCard(g)),
    ];
  }
  function fridayCard(g) {
    const f = friday(g);
    const stop = T.pickups[g.pickup];
    const without = friday({ ...g, pickup: 'none' }).left;
    const hill = g.fri === 'night' ? 'Keystone night riding' : T.mountains[g.fri].label;
    const options = Object.fromEntries(Object.entries(T.pickups).map(([k, s]) => [k, g.fri === 'none' ? s.label : `${s.label} (${friday({ ...g, pickup: k }).left < 5 ? 'no time' : duration(friday({ ...g, pickup: k }).left)})`]));
    return card('Friday: gear pickup and first runs',
      groupSelect(g, 'pickup', g.fri === 'none' ? 'Where we pick up rental gear' : 'Where we pick up rental gear (and time left to ride)', options, { empty: 'Not decided', after: madeBy(g, 'pickup') || (g.pickup && h('p', { class: 'by' }, 'From the shops picked under Gear')) }),
      g.fri !== 'none' && h('p', {}, h('strong', {}, `${hill}: ${f.left < 5 ? 'no time left to ride.' : `about ${riding(f.left)}.`}`), without - f.left >= 5 && ` The gear stop costs about ${duration(without - f.left)} of it.`),
      h('ul', { class: 'lines' }, f.steps.map(([at, label]) => h('li', {}, h('span', {}, label), h('span', { class: 'time' }, at)))),
      h('p', { class: 'muted' }, `${f.allows} Drive times to the shops are estimates.`),
      stop && stop.address && [h('p', { class: 'muted' }, stop.hours), links([['Directions', mapsUrl(T.places.den.query, stop.address)]])],
      stop && stop.address && stop.at !== 'base' && h('p', { class: 'muted' }, 'You pass this shop again on Monday. Ask if you can return the gear then without paying for another day.'));
  }
  const costLine = ([label, v]) => h('li', {}, h('span', {}, label), h('span', { class: v === null ? 'differs' : '' }, v === null ? 'Not counted yet' : money(v)));

  function mealsCard(g, ro) {
    const preset = (label, rule) => h('button', { type: 'button', class: 'quiet', onclick: () => {
      change((p) => { for (const m of T.meals) { const last = shared(`meal-${m.id}`); p.group[`meal-${m.id}`] = [rule(m), Math.max(Date.now(), last ? last.at + 1 : 0)]; } });
    } }, label);
    // Friday lunch is on the road, before there is a kitchen.
    const orOut = (m, v) => (m.id === 'fri-l' ? 'out' : v);
    const total = T.meals.reduce((sum, m) => sum + (mealCost(g, m) || 0), 0);
    const open = T.meals.filter((m) => mealCost(g, m) === null).length;
    return spot('meals', card('Food and groceries',
      !ro && h('div', {}, h('p', { class: 'muted' }, 'Fill in every meal at once, then change any you like:'),
        h('div', { class: 'row' }, preset('Mostly groceries', (m) => orOut(m, 'groceries')), preset('Dinners out', (m) => orOut(m, m.kind === 'dinner' ? 'out' : 'groceries')), preset('Eat out', () => 'out'))),
      h('div', { class: 'meals' }, T.meals.map((m) => select(`g-meal-${m.id}`, m.label, g[`meal-${m.id}`],
        Object.fromEntries(Object.entries(T.mealChoices).filter(([, c]) => c[m.kind] !== undefined).map(([k, c]) => [k, c[m.kind] ? `${c.label}, ${money(c[m.kind])}` : c.label])),
        (v) => setGroup(`meal-${m.id}`, v), { empty: 'Not decided', disabled: ro }))),
      h('p', {}, open === T.meals.length ? 'Nothing picked yet.' : `About ${money(total)} each${open ? `, with ${open} ${open === 1 ? 'meal' : 'meals'} still open` : ''}.`),
      h('p', { class: 'muted' }, "Rough guesses per person, with tax and tip but without drinks. A Vail travel guide says every villa here has a full kitchen."),
      h('div', {}, h('label', { for: 'g-groceries' }, 'Shared grocery list'),
        h('textarea', { id: 'g-groceries', class: 'note', rows: 3, maxlength: 600, disabled: ro, value: g.groceries, placeholder: 'Eggs, coffee, sandwich stuff…', oninput: (e) => setGroup('groceries', e.target.value, false) }), g.by.groceries && h('p', { class: 'by' }, `Last changed by ${g.by.groceries}`)),
      h('h3', {}, 'Groceries in West Vail'), links(T.groceryStores.map(placeLink)),
      h('h3', {}, 'Restaurants in West Vail'), links(T.restaurants.map(placeLink))));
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
    if (day === 'fri') {
      const stop = T.pickups[plan.pickup];
      const left = friday(plan).left;
      if (stop && plan.pickup !== 'none') out.push(h('p', {}, `Gear pickup: ${stop.label}. `, stop.address && link('Directions', mapsUrl(T.places.den.query, stop.address))));
      if (left !== null) out.push(h('p', {}, h('strong', {}, `${left < 5 ? 'No time left to ride' : `About ${riding(left)}`} on Friday.`)));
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
      for (const s of mapped) mark(s.at, s.label, '#d97706');
    }
    if (!shown.size) shown.set('base', true);
    for (const key of shown.keys()) mark(T.places[key].at, T.places[key].label, key === 'base' ? '#059669' : '#1d4ed8', { base: 'left', copper: 'bottom', keystone: 'right' }[key]);
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 11 });
  }

  // ---------- Stops ----------
  function stopsCard(g, ro) {
    const beer = T.breweries[g.brewery];
    const full = g.ideas.length >= MAX_STOPS;
    const rows = g.ideas.map((s) => h('div', { class: 'stop' }, h('h3', {}, s.title),
      h('p', { class: 'muted' }, [dayName(s.day), s.cost !== null ? `about ${money(s.cost)} each` : null].filter(Boolean).join(' · ')),
      s.note && h('p', { class: 'note' }, s.note),
      s.place && links([['Map', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.place)}`]]),
      !ro && h('div', { class: 'grid' }, select(`stop-day-${s.id}`, 'Day', s.day, DAY_OPTIONS, (v) => setGroup(`stop:${s.id}`, { ...s, day: v })),
        h('div', { class: 'row' }, confirmButton('Remove', 'Remove for everyone', () => setGroup(`stop:${s.id}`, null))))));
    return card('Monday brewery and other stops',
      groupSelect(g, 'brewery', 'On the way to the airport', Object.fromEntries(Object.entries(T.breweries).map(([k, b]) => [k, b.drive ? `${b.label}, leave by ${leaveBy({ stops: [{ id: k, day: 'mon' }] }).at}` : b.label])), { empty: 'Not decided' }),
      beer && beer.monday && h('p', {}, beer.monday),
      beer && beer.link && links([['Map', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(beer.place)}`], ['Website', beer.link]]),
      h('details', {}, h('summary', {}, 'Why Sad Panda isn\'t on the list'), h('p', {}, T.sadPanda.why), links([['Horse & Dragon', T.sadPanda.link]])),
      rows, full ? h('p', { class: 'muted' }, `That's the most the list can hold (${MAX_STOPS}).`) : !ro && stopForm());
  }

  function stopForm() {
    const field = (id, label, props) => h('div', {}, h('label', { for: id }, label), h('input', { id, ...props }));
    const error = h('p', { class: 'differs', role: 'alert' });
    const form = h('form', { onsubmit: (e) => {
      e.preventDefault();
      const v = (id) => form.querySelector('#' + id).value;
      const stop = cleanStop({ id: 'x-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, '0')).join(''), title: v('n-title'), day: v('n-day'), place: v('n-place'), cost: v('n-cost') === '' ? null : v('n-cost'), note: v('n-note') });
      if (!stop) { error.textContent = 'Give it a name first.'; return; }
      setGroup(`stop:${stop.id}`, stop);
    } },
    h('div', { class: 'grid' },
      field('n-title', 'What is it?', { maxlength: 80, placeholder: 'Hot springs, brewery, tubing…' }),
      select('n-day', 'Day', 'any', DAY_OPTIONS, () => {}),
      field('n-place', 'Place or address (optional)', { maxlength: 120 }),
      field('n-cost', 'Cost each in $ (optional)', { type: 'number', min: 0, max: 5000, inputmode: 'numeric' }),
      field('n-note', 'Note (optional)', { maxlength: 200 })),
    error, h('button', { type: 'submit', class: 'btn' }, 'Add stop'));
    return h('details', {}, h('summary', {}, 'Add another stop or idea'), form);
  }

  // ---------- Gear ----------
  function gearView() {
    const g = trip();
    const others = T.people.filter((p) => p !== state.me);
    return [state.me ? myGear(g) : card('My gear', h('p', {}, 'Pick your name above to choose and price your own gear.')),
      card("Everyone else's gear", others.map((p) => {
        const plan = state.plans[p];
        const cost = gearCost(plan, g);
        const items = plan ? Object.keys(T.items).filter((k) => plan.items[k]) : [];
        return h('div', { class: 'day' }, h('div', { class: 'head' }, h('h3', {}, p), h('span', { class: cost === null ? 'muted' : '' }, cost === null ? 'No price yet' : money(cost))),
          plan && plan.gear && h('p', {}, T.gear[plan.gear].label),
          items.length > 0 && h('p', { class: 'muted' }, items.map((k) => `${T.items[k].label}: ${plan.items[k].toLowerCase()}${itemCost(plan, g, k) ? ` (${money(itemCost(plan, g, k))})` : ''}`).join(', ')),
          (!plan || (!plan.gear && !items.length)) && h('p', { class: 'muted' }, 'Nothing picked yet.'));
      }))];
  }

  function myGear(g) {
    const plan = state.plans[state.me] || newPlan();
    const shop = T.gear[plan.gear];
    const cost = gearCost(plan, g);
    const days = skiDays(g).length;
    const all = (choices, gear) => change((p) => { p.gear = gear; p.gearCost = null; p.items = { ...choices }; p.itemCosts = {}; });
    const rentShop = isRental(plan) ? plan.gear : has(T.gear, g.pickup) ? g.pickup : 'bluevalley';
    const elsewhere = isRental(plan) && g.pickup !== plan.gear;
    return [spot('gear', card('My gear',
      h('div', { class: 'total' }, h('strong', {}, cost === null ? 'No price yet' : money(cost)), h('span', { class: 'muted' }, `for ${days} ${days === 1 ? 'day' : 'days'} on the mountain`)),
      h('p', { class: 'muted' }, 'Start with one of these, then change anything you like. Typical prices fill in for you.'),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'quiet', onclick: () => all({ board: 'Rent', boots: 'Rent', helmet: 'Rent', goggles: 'Buy', clothes: 'Rent', accessories: 'Buy' }, rentShop) }, 'I need everything'),
        h('button', { type: 'button', class: 'quiet', onclick: () => all({ board: 'Rent', boots: 'Rent', helmet: 'Rent', goggles: 'Own', clothes: 'Own', accessories: 'Own' }, rentShop) }, 'Just board, boots, helmet'),
        h('button', { type: 'button', class: 'quiet', onclick: () => all(Object.fromEntries(Object.keys(T.items).map((k) => [k, 'Own'])), 'fly') }, 'I have it all')),
      h('div', { class: 'grid' },
        select('f-gear', 'Rent or bring my own', plan.gear, Object.fromEntries(Object.entries(T.gear).map(([k, o]) => [k, o.perDay ? `${o.label}, about ${money(o.perDay)} a day` : o.flat ? `${o.label}, about ${money(o.flat)} round trip` : o.label])), (v) => change((p) => { p.gear = v; p.gearCost = null; }), { empty: 'Not decided' }),
        shop && costInput('f-gearCost', isRental(plan) ? 'Board and boots rental ($)' : 'Price ($)', plan.gearCost, shopPrice(plan, g), (v) => change((p) => { p.gearCost = v; }))),
      shop && shop.links && links(shop.links),
      elsewhere && h('div', {}, h('p', {}, g.pickup && g.pickup !== 'none' ? `The group picks up gear at ${T.pickups[g.pickup].label} on Friday, not at your shop.` : "Your shop isn't in Friday's plan yet."),
        h('button', { type: 'button', class: 'quiet', onclick: () => setGroup('pickup', plan.gear) }, "Make my shop Friday's stop")),
      plan.gear === 'fly' && h('p', { class: 'muted' }, "Based on United's $45 first checked bag each way, paid online ahead of time. A snowboard bag and a boot bag usually count as one. Check United's weight limits, and note that other airlines differ."),
      Object.entries(T.items).map(([k, item]) => {
        const mine = plan.items[k] || '';
        const typical = itemPrice(plan, g, k);
        return h('div', { class: 'item' },
          select(`f-item-${k}`, item.label, mine, Object.fromEntries(T.itemChoices.filter((c) => c !== 'Rent' || item.rent || mine === 'Rent').map((c) => [c, c])), (v) => change((p) => { if (v) p.items[k] = v; else delete p.items[k]; delete p.itemCosts[k]; }), { empty: 'Not decided' }),
          included(plan, k) && !has(plan.itemCosts, k) ? h('p', { class: 'muted' }, 'Included') : ['Rent', 'Buy'].includes(mine) && costInput(`f-cost-${k}`, 'Price ($)', has(plan.itemCosts, k) ? plan.itemCosts[k] : null, typical, (v) => change((p) => { if (v === null) delete p.itemCosts[k]; else p.itemCosts[k] = v; })));
      }),
      h('p', { class: 'muted' }, 'Typical prices are rough: Blue Valley online prices for helmets and clothes to rent, and mid-range beginner prices to buy. Shops here rarely rent goggles.'))),
    card('Renting together',
      h('p', {}, h('strong', {}, 'Book online ahead of time. '), 'That saves about 20 to 30% at these shops, and the typical prices already include it.'),
      h('p', { class: 'muted' }, "There's no posted group rate for four people. Charter's 35% off needs 15. It can still help to call one shop, say you're booking four full setups, and ask."),
      h('div', {}, h('label', { for: 'g-gearDeal' }, 'Extra group discount we got (%)'),
        h('input', { id: 'g-gearDeal', type: 'number', min: 0, max: 60, inputmode: 'numeric', value: g.gearDeal ?? '', placeholder: '0', onchange: (e) => setGroup('gearDeal', dollars(e.target.value)) }),
        h('p', { class: 'by' }, g.by.gearDeal ? `Set by ${g.by.gearDeal}. ` : '', "Lowers everyone's typical rental prices, but not prices you typed in."))),
    card('My notes', h('label', { for: 'f-notes' }, 'Anything the group should know'),
      h('textarea', { id: 'f-notes', rows: 3, maxlength: 600, value: plan.notes, oninput: (e) => change((p) => { p.notes = e.target.value; }, false) }))];
  }

  // ---------- Summary ----------
  // Every shared decision as [label, answer or null while it is open].
  function decisions(g) {
    const picked = T.meals.filter((m) => mealCost(g, m) !== null);
    const how = Object.entries(T.mealChoices).map(([k, c]) => [picked.filter((m) => g[`meal-${m.id}`] === k).length, c.label.toLowerCase()]).filter(([n]) => n).map(([n, label]) => `${n} ${label}`);
    return [
      ...T.days.filter((d) => d.ski).map((d) => [d.label, T.mountains[g[d.id]].label]),
      ['Lift tickets', T.tickets[g.ticket].label],
      ['Gear pickup', g.pickup ? T.pickups[g.pickup].label : null],
      ['Rental car', g.car ? T.cars[g.car].label : null],
      ['Meals', picked.length === T.meals.length ? how.join(', ') : null, picked.length ? `${T.meals.length - picked.length} still open` : undefined],
      ['Monday', g.brewery ? T.breweries[g.brewery].label : null],
    ];
  }

  function summaryText(g) {
    const l = T.lodging;
    const lines = ['Fogerty Bros Colorado trip, Feb 26 to Mar 1, 2027', '', `Lodging: ${l.name}, ${l.address} (booked, ${money(l.cost)}, check-in ${l.checkin} Friday, check-out ${l.checkout} Monday)`,
      ...decisions(g).map(([label, v, open]) => `${label}: ${v || open || 'not decided'}`)];
    for (const s of g.ideas) lines.push(`Stop: ${s.title} (${dayName(s.day)})`);
    lines.push('', 'Cost each so far, before flights:');
    for (const p of T.people) { const c = costs(p, g); lines.push(`- ${p}: ${money(c.total)}${c.missing.length ? ` (not counting ${c.missing.join(', ')})` : ''}`); }
    if (g.groceries.trim()) lines.push('', 'Groceries:', g.groceries.trim());
    lines.push('', `Monday: leave ${T.places.base.label} by ${leaveBy(g).at}.`, location.href.split('#')[0]);
    return lines.join('\n');
  }

  function summaryView() {
    const g = trip();
    const list = decisions(g);
    const open = list.filter((d) => !d[1]).map((d) => d[0].toLowerCase());
    const buy = people().map((p) => [p, Object.keys(T.items).filter((k) => state.plans[p].items[k] === 'Buy').map((k) => T.items[k].label.toLowerCase())]).filter((x) => x[1].length);
    const notes = people().filter((p) => state.plans[p].notes.trim());
    return [
      h('section', { class: 'card' }, h('h2', {}, 'Trip summary'),
        h('p', {}, open.length ? `Still to decide: ${open.join(', ')}.` : 'Every group choice is made.'),
        h('ul', { class: 'lines' }, list.map(([label, v, left]) => h('li', {}, h('span', {}, label), h('span', { class: v ? '' : 'differs' }, v || left || 'Not decided')))),
        h('div', { class: 'row noprint' }, h('button', { type: 'button', class: 'btn', onclick: (e) => copy(summaryText(g), e.target) }, 'Copy for the group chat'), h('button', { type: 'button', class: 'quiet', onclick: () => print() }, 'Print or save as PDF'))),
      card('Cost each', h('ul', { class: 'lines' }, T.people.map((p) => {
        const c = costs(p, g);
        return h('li', {}, h('span', {}, p), h('span', {}, h('strong', {}, money(c.total)), c.missing.length > 0 && [h('br'), h('span', { class: 'muted' }, `Not counting ${c.missing.join(', ')}`)]));
      })), h('p', { class: 'muted' }, 'Rough planning estimates, before flights. Check real prices before you book.')),
      buy.length > 0 && card('Still to buy', h('ul', { class: 'lines' }, buy.map(([p, what]) => h('li', {}, h('span', {}, p), h('span', {}, what.join(', ')))))),
      card('Lodging', lodgingDetails()),
      card('Flights', h('p', {}, 'Out: Fri Feb 26, UA 2167, St. Louis 8:53 AM to Denver 10:25 AM.'), h('p', {}, 'Home: Mon Mar 1, UA 1422, Denver 5:50 PM to St. Louis 8:54 PM.'), h('p', { class: 'muted' }, "These are Casey's. The other three are booked separately, at about the same times.")),
      card('Day by day', T.days.map((d) => h('div', { class: 'day' }, h('h3', {}, d.ski ? `${d.label}: ${T.mountains[g[d.id]].label}` : `${d.label}: fly home`), dayLines(g, d.id), TRAFFIC[d.id] && h('p', { class: 'muted' }, TRAFFIC[d.id])))),
      g.groceries.trim() && card('Grocery list', h('p', { class: 'note' }, g.groceries)),
      notes.length > 0 && card('Notes', notes.map((p) => h('div', { class: 'day' }, h('h3', {}, p), h('p', { class: 'note' }, state.plans[p].notes)))),
      card('To book',
        h('h3', {}, 'Lift tickets'), links(['keystone', 'vail', 'copper'].map((m) => [T.mountains[m].label, T.mountains[m].link])),
        h('h3', {}, 'Rental car'), links(T.carLinks),
        h('h3', {}, 'ClickUp tasks (members only)'), links(T.tasks)),
    ];
  }

  // ---------- Frame ----------
  function renderTabs() {
    document.getElementById('tabs').replaceChildren(...Object.entries(VIEWS).map(([v, label]) => h('button', {
      type: 'button', 'aria-current': state.view === v ? 'page' : null, 'data-view': v,
      onclick: () => { state.view = v; history.replaceState(null, '', '#' + v); render(); scrollTo(0, 0); },
    }, label)));
  }

  function renderNotice() {
    const box = document.getElementById('notice');
    const out = [];
    if (state.url && state.askCode) {
      const input = h('input', { id: 'code', autocomplete: 'off', autocapitalize: 'none', maxlength: 80 });
      out.push(h('form', { class: 'notice ph-no-capture', onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; state.code = input.value.trim(); state.bad = false; writeLocal(); sync(); } },
        h('label', { for: 'code' }, 'Group code'), h('p', { class: 'muted' }, "Ask Casey for it. You only enter it once on each phone, and it opens the group's plan."), input, h('button', { type: 'submit', class: 'btn' }, 'Open the plan')));
    }
    if (!state.url && state.configRead) {
      out.push(h('p', { class: 'notice' }, "Shared saving isn't on yet, so changes stay on this phone."));
    }
    if (!state.me) out.push(h('p', { class: 'muted' }, 'Pick your name to make changes.'));
    box.replaceChildren(...out);
  }

  function render() {
    const keep = document.activeElement && document.activeElement.id;
    renderTabs();
    renderNotice();
    document.getElementById('refresh').hidden = !state.url;
    document.getElementById('tour').hidden = !state.me;
    const view = { trip: tripView, gear: gearView, summary: summaryView }[state.view]();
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
    tour.start({
      offer, name: state.me, finish: 'Done',
      show: (view) => { state.view = view; render(); },
      closed: () => { state.toured[state.me] = true; state.view = 'trip'; writeLocal(); render(); scrollTo(0, 0); },
    });
  }

  // Offered once to each person, after the page has settled and never while they are filling something in.
  function offerTour() {
    const ready = state.configRead && !state.askCode && (!state.url || state.loaded);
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
    readHash();
    const who = document.getElementById('who');
    who.replaceChildren(h('option', { value: '' }, 'Pick a name'), ...T.people.map((p) => h('option', { value: p }, p)));
    who.value = state.me;
    who.addEventListener('change', () => { state.me = who.value; writeLocal(); nameVisitor(); render(); offerTour(); });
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
