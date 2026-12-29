// The guided tour. Each step points at one part of the page, plays one saved recording, and shows the same words on screen.
// A silent step has no recording yet, so it moves on after enough time to read it.
// The recordings in tour/ were made once, so playing them costs nothing. Change a line here and its recording no longer matches.
window.TRIP_TOUR = (function () {
  'use strict';
  const STEPS = [
    { id: 'welcome', title: 'Welcome', text: 'Welcome to the Colorado trip planner.' },
    { id: 'name', title: 'Your name', at: '.bar', view: 'trip', text: 'First, make sure your name is picked here.' },
    { id: 'total', title: 'Our cost', at: '[data-tour="total"]', view: 'trip', text: 'The big number is a rough cost per person.' },
    { id: 'ski', title: 'Mountains', at: '[data-tour="ski"]', view: 'trip', text: "Pick a mountain for each day, or choose not skiing. Then pick how you'll get lift tickets. The links below open each mountain's ticket page." },
    { id: 'car', silent: true, title: 'Rental car', at: '[data-tour="car"]', view: 'trip', text: 'Choose a rental car for the group. When someone gets a real quote, type it in and the page splits it four ways.' },
    { id: 'meals', silent: true, title: 'Food', at: '[data-tour="meals"]', view: 'trip', text: 'Plan each meal here: groceries, eating out, or on the mountain. The grocery list is shared, so anyone can add to it.' },
    { id: 'stops', title: 'Monday stop', at: '[data-tour="stops"]', view: 'trip', text: 'Want to add something, like a brewery stop? Add an idea from this list, or make up your own.' },
    { id: 'drives', title: 'Drives', at: '[data-tour="drives"]', view: 'trip', text: "The map shows each day's drives. Below it, you'll find drive times, live traffic links, and when to leave for the airport on Monday." },
    { id: 'gear', title: 'Your gear', at: '[data-tour="gear"]', view: 'gear', text: "For gear, pick a rental shop. Then mark what you already own, what you'll rent, and what you need to buy." },
    { id: 'summary', title: 'Summary', at: '#tabs [data-view="summary"]', view: 'summary', text: 'Summary shows where the group is leaning, who still needs to buy what, and the links for booking. You can copy it for the group chat.' },
    { id: 'done', title: "That's it", view: 'trip', text: "That's it. Your changes save on their own. To hear this again, tap Take the tour at the top of the page." },
  ];
  const SPEEDS = [1, 1.25, 1.5, 2];
  const SPEED_KEY = 'cotrip2027-tour-speed';
  const BLOCKED = '.top, .tabs, main';

  let open = null; // What the page passed in while the tour is showing.
  let step = 0;
  let playing = false;
  let speed = 1;
  let nextTimer;
  let audio = null; // One player for every step. iPhones only allow later clips on a player that a tap has started.
  let ui = null;

  function build() {
    const make = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
    const button = (label, cls, onclick) => make('button', { type: 'button', className: cls, onclick }, label);
    const spot = make('div', { className: 'tour-spot' });
    const count = make('span', { className: 'muted' });
    const title = make('h2', { id: 'tour-title', tabIndex: -1 });
    const words = make('p', { id: 'tour-words' });
    const problem = make('p', { className: 'muted', hidden: true, textContent: "The sound didn't play. You can still read along and tap Next." });
    const skip = button('Skip tour', 'quiet', () => close(false));
    const back = button('Back', 'quiet', () => go(step - 1));
    const play = button('Pause', 'quiet', () => (playing ? pause() : resume()));
    const next = button('Next', 'btn', () => (step === STEPS.length - 1 ? close(true) : go(step + 1)));
    const pick = make('select', { id: 'tour-speed', onchange: () => setSpeed(Number(pick.value)) }, ...SPEEDS.map((s) => make('option', { value: String(s) }, `${s}x`)));
    const speedBox = make('span', { className: 'tour-speed' }, make('label', { htmlFor: 'tour-speed' }, 'Speed'), pick);
    const box = make('section', { className: 'tour' }, make('div', { className: 'head' }, title, count), words, problem,
      make('div', { className: 'row' }, speedBox, skip), make('div', { className: 'tour-steps' }, back, play, next));
    for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'tour-title'], ['aria-describedby', 'tour-words']]) box.setAttribute(k, v);
    return { spot, box, count, title, words, problem, back, play, next, skip, pick, speedBox };
  }

  function setSpeed(value) {
    speed = SPEEDS.includes(value) ? value : 1;
    audio.defaultPlaybackRate = speed; // Loading a new clip resets the speed to this one.
    audio.playbackRate = speed;
    try { localStorage.setItem(SPEED_KEY, String(speed)); } catch { /* The speed just isn't remembered. */ }
  }

  function start(options) {
    if (open) return;
    open = options;
    step = 0;
    playing = false;
    audio = audio || new Audio();
    audio.onended = () => { if (playing && step < STEPS.length - 1) nextTimer = setTimeout(() => go(step + 1), 600 / speed); else if (playing) { playing = false; labels(); } };
    ui = build();
    let saved = 1;
    try { saved = Number(localStorage.getItem(SPEED_KEY)); } catch { /* Normal speed. */ }
    setSpeed(saved);
    ui.pick.value = String(speed);
    document.body.append(ui.spot, ui.box);
    document.body.classList.add('touring');
    for (const n of document.querySelectorAll(BLOCKED)) n.inert = true;
    addEventListener('keydown', onKey);
    addEventListener('resize', place);
    if (options.offer) offer(); else { playing = true; go(0); }
  }

  // The first screen waits for a tap, because browsers block sound until then.
  function offer() {
    ui.title.textContent = `Hi ${open.name}, want a quick tour?`;
    ui.words.textContent = 'It takes about a minute, with sound. You can pause it, speed it up or skip it.';
    ui.count.textContent = '';
    ui.speedBox.hidden = ui.back.hidden = ui.play.hidden = true;
    ui.skip.textContent = 'No thanks';
    ui.next.textContent = 'Start tour';
    ui.next.onclick = () => {
      ui.speedBox.hidden = ui.back.hidden = ui.play.hidden = false;
      ui.skip.textContent = 'Skip tour';
      ui.next.onclick = () => (step === STEPS.length - 1 ? close(true) : go(step + 1));
      playing = true;
      go(0);
    };
    place();
    ui.title.focus({ preventScroll: true });
  }

  function labels() {
    const last = step === STEPS.length - 1;
    ui.count.textContent = `${step + 1} of ${STEPS.length}`;
    ui.back.disabled = step === 0;
    ui.play.textContent = playing ? 'Pause' : 'Play';
    ui.next.textContent = last ? open.finish : 'Next';
    ui.skip.hidden = last;
  }

  function go(to) {
    clearTimeout(nextTimer);
    step = Math.max(0, Math.min(STEPS.length - 1, to));
    const s = STEPS[step];
    ui.title.textContent = s.title;
    ui.words.textContent = s.text;
    ui.problem.hidden = true;
    if (s.view) open.show(s.view);
    labels();
    scrollToTarget();
    ui.title.focus({ preventScroll: true });
    audio.pause();
    if (!s.silent) audio.src = `tour/${s.id}.mp3`;
    if (playing) sound();
  }

  function sound() {
    const at = step;
    if (STEPS[step].silent) { nextTimer = setTimeout(() => go(at + 1), (STEPS[step].text.length * 65) / speed); return; }
    audio.playbackRate = speed;
    audio.play().catch((err) => {
      if (!open || at !== step || err.name === 'AbortError') return; // Moving on or pausing cuts a clip off. That isn't a problem.
      playing = false;
      ui.problem.hidden = false;
      labels();
    });
  }

  function pause() { clearTimeout(nextTimer); playing = false; audio.pause(); labels(); }
  function resume() { playing = true; ui.problem.hidden = true; labels(); sound(); }

  const target = () => (STEPS[step].at ? document.querySelector(STEPS[step].at) : null);
  const started = () => ui.speedBox.hidden === false;

  function scrollToTarget() {
    const node = target();
    const tabs = document.querySelector('.tabs');
    const top = !node ? 0 : tabs.contains(node) ? document.querySelector('.top').offsetHeight : node.getBoundingClientRect().top + scrollY - tabs.offsetHeight - 14;
    scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    place();
  }

  // The spotlight sits on the page itself, so it stays with its target if someone scrolls.
  function place() {
    const node = started() ? target() : null;
    document.body.style.setProperty('--tour-room', `${ui.box.offsetHeight + 40}px`);
    ui.spot.classList.toggle('none', !node);
    if (!node) { ui.spot.style.cssText = ''; return; }
    const r = node.getBoundingClientRect();
    const left = Math.max(0, r.left - 6);
    const right = Math.min(document.documentElement.clientWidth, r.right + 6);
    const style = { left, top: r.top + scrollY - 6, width: right - left, height: r.height + 12 };
    for (const [k, v] of Object.entries(style)) ui.spot.style[k] = `${v}px`;
  }

  function onKey(e) {
    if (e.key === 'Escape') { close(false); return; }
    if (e.key !== 'Tab') return;
    const stops = [...ui.box.querySelectorAll('select, button')].filter((n) => !n.disabled && n.offsetParent);
    const [first, last] = [stops[0], stops[stops.length - 1]];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ui.title)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function close(finished) {
    clearTimeout(nextTimer);
    playing = false;
    audio.pause();
    removeEventListener('keydown', onKey);
    removeEventListener('resize', place);
    ui.spot.remove(); ui.box.remove();
    document.body.classList.remove('touring');
    for (const n of document.querySelectorAll(BLOCKED)) n.inert = false;
    const { closed } = open;
    open = null;
    closed(finished);
  }

  return { start, place: () => { if (open) place(); }, get open() { return !!open; } };
})();
