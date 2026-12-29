// Draws the moving figures. Each move is a few key poses; the elbows and knees are worked out from where the hands and feet are.
window.PREP_FIGURE = (function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const LEG = 32, ARM = 20, TORSO = 40, FLOOR = 148;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

  // hip and hands are points; feet are ankle points plus a toe angle (0 is flat, negative is toes up).
  // lean is the angle of the back from upright, in degrees, towards the right.
  const pose = (hip, lean, fL, fR, hL, hR, toe = [0, 0]) => ({ hip, lean, fL, fR, hL, hR, toe });
  const stand = pose([100, 80.3], 0, [97, 144], [103, 144], [104, 80], [108, 80]);
  const frontStand = pose([100, 80.3], 0, [92, 144], [108, 144], [94, 58], [106, 58]);

  // The bike's feet follow a circle, so its frames are worked out here.
  const pedal = (a) => [100 + 13 * Math.cos(a), 122 + 13 * Math.sin(a)];
  const bikeFrames = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return [pose([84, 72], 34, pedal(a + Math.PI), pedal(a), [136, 58], [138, 58]), 75, 0]; });

  // frames: [pose, milliseconds to get there, milliseconds to hold]. knees and elbows: which way each bends.
  const MOVES = {
    squat: { hot: ['thigh'], knees: [1, 1], elbows: [-1, -1], load: 'chest',
      frames: [[pose([100, 80.3], 2, [98, 144], [104, 144], [124, 58], [126, 58]), 900, 300], [pose([80, 114], 34, [98, 144], [104, 144], [134, 80], [136, 80]), 2600, 300]] },
    lunge: { hot: ['thigh'], knees: [1, 1], elbows: [-1, -1], load: 'sides',
      frames: [[pose([110, 80.3], 0, [108, 144], [112, 144], [106, 82], [114, 82]), 1000, 300], [pose([94, 113], 4, [66, 139], [118, 144], [92, 112], [104, 112], [48, 0]), 1700, 250]] },
    wallsit: { hot: ['thigh'], knees: [1, 1], elbows: [-1, -1], load: 'lap', prop: 'wall',
      frames: [[pose([76, 112], 0, [106, 144], [110, 144], [100, 104], [104, 104]), 900, 3200], [pose([76, 96], 0, [106, 144], [110, 144], [98, 92], [102, 92]), 900, 100]] },
    sideplank: { hot: ['torso'], knees: [1, 1], elbows: [-1, -1], front: true, load: 'hip',
      frames: [[pose([97, 129], 80, [34, 142], [35, 137], [156, 145], [106, 122], [-90, 90]), 900, 2600], [pose([98, 141], 66, [34, 144], [35, 139], [156, 145], [108, 132], [-90, 90]), 900, 200]] },
    sidelunge: { hot: ['thigh'], knees: [-1, 1], elbows: [-1, 1], front: true, load: 'chest',
      frames: [[frontStand, 900, 300], [pose([72, 108], 16, [62, 144], [126, 144], [82, 86], [90, 86]), 1500, 300], [frontStand, 900, 300], [pose([128, 108], -16, [74, 144], [138, 144], [110, 86], [118, 86]), 1500, 300]] },
    hinge: { hot: ['thigh', 'torso'], knees: [1, 1], elbows: [-1, -1], load: 'hands',
      frames: [[stand, 1200, 300], [pose([92, 84], 78, [32, 84], [102, 144], [128, 112], [132, 112], [70, 0]), 1900, 400]] },
    pushup: { hot: ['arm', 'torso'], knees: [1, 1], elbows: [-1, -1],
      frames: [[pose([98, 121], 70, [37, 142], [39, 142], [134, 146], [138, 146], [60, 60]), 700, 300], [pose([101, 134], 84, [37, 142], [39, 142], [134, 146], [138, 146], [60, 60]), 1500, 200]] },
    heeltoe: { hot: ['shin'], knees: [1, 1], elbows: [1, 1], prop: 'farwall', load: 'one',
      frames: [[pose([100, 70.3], 0, [97, 134], [103, 134], [104, 74], [132, 48], [52, 52]), 800, 500], [pose([100, 80.3], 0, [97, 144], [103, 144], [104, 82], [132, 50]), 500, 100], [pose([97, 79.5], 3, [97, 143], [103, 143], [102, 82], [132, 50], [-30, -30]), 700, 500], [pose([100, 80.3], 0, [97, 144], [103, 144], [104, 82], [132, 50]), 500, 100]] },
    engine: { hot: ['thigh', 'shin'], knees: [1, 1], elbows: [-1, -1], prop: 'box',
      frames: [[pose([80, 80.5], 6, [78, 144], [84, 144], [92, 62], [72, 74]), 380, 0], [pose([88, 80], 12, [78, 144], [118, 124], [100, 58], [78, 78]), 380, 0], [pose([116, 60.5], 4, [114, 124], [120, 124], [106, 60], [132, 46]), 420, 0], [pose([92, 80], 8, [78, 144], [118, 124], [100, 60], [82, 76]), 420, 0]] },
    stepdown: { hot: ['thigh'], knees: [1, 1], elbows: [-1, -1], prop: 'stair', load: 'sides',
      frames: [[pose([78, 60.3], 2, [88, 117], [78, 124], [70, 62], [84, 62], [-10, 0]), 1100, 300], [pose([68, 86], 22, [106, 138], [78, 124], [88, 84], [94, 84], [-30, 0]), 2800, 250]] },
    hop: { hot: ['thigh'], knees: [-1, 1], elbows: [-1, 1], front: true,
      frames: [[pose([70, 98], 10, [62, 144], [94, 126], [50, 76], [104, 82], [0, 30]), 420, 1000], [pose([100, 76], 0, [84, 128], [116, 128], [74, 64], [126, 64], [30, 30]), 380, 0], [pose([130, 98], -10, [106, 126], [138, 144], [96, 82], [150, 76], [30, 0]), 420, 1000], [pose([100, 76], 0, [84, 128], [116, 128], [74, 64], [126, 64], [30, 30]), 380, 0]] },
    balance: { hot: ['shin'], knees: [1, 1], elbows: [-1, 1], front: true,
      frames: [[pose([100, 80.5], 2, [118, 116], [100, 144], [68, 52], [132, 48], [30, 0]), 1200, 200], [pose([101, 80.5], -3, [116, 114], [100, 144], [66, 46], [134, 54], [30, 0]), 1200, 200]] },
    barsquat: { hot: ['thigh'], knees: [1, 1], elbows: [1, 1], load: 'back', shape: 'plate',
      frames: [[pose([100, 80.3], 4, [98, 144], [104, 144], [112, 46], [114, 46]), 900, 300], [pose([80, 112], 36, [98, 144], [104, 144], [116, 84], [118, 84]), 2600, 300]] },
    split: { hot: ['thigh'], knees: [1, 1], elbows: [-1, -1], load: 'sides', prop: 'lowbench',
      frames: [[pose([98, 87], 4, [52, 117], [120, 144], [96, 90], [106, 90], [40, 0]), 1000, 300], [pose([92, 110], 8, [52, 117], [120, 144], [94, 112], [104, 112], [40, 0]), 1900, 250]] },
    platesit: { hot: ['thigh'], knees: [1, 1], elbows: [-1, -1], load: 'lap', shape: 'plate', prop: 'wall',
      frames: [[pose([76, 112], 0, [106, 144], [110, 144], [94, 96], [98, 96]), 900, 3200], [pose([76, 96], 0, [106, 144], [110, 144], [94, 82], [98, 82]), 900, 100]] },
    rdl: { hot: ['thigh', 'torso'], knees: [1, 1], elbows: [-1, -1], load: 'grip', shape: 'plate',
      frames: [[pose([100, 80.3], 0, [97, 144], [103, 144], [108, 82], [110, 82]), 1200, 300], [pose([82, 86], 64, [97, 144], [103, 144], [114, 108], [116, 108]), 2200, 300]] },
    bench: { hot: ['arm'], knees: [-1, -1], elbows: [1, 1], load: 'grip', shape: 'plate', prop: 'bench',
      frames: [[pose([88, 114], 88, [62, 144], [66, 144], [126, 76], [128, 76]), 800, 300], [pose([88, 114], 88, [62, 144], [66, 144], [124, 98], [126, 98]), 1900, 200]] },
    bike: { hot: ['thigh', 'shin'], knees: [1, 1], elbows: [-1, -1], prop: 'bike', linear: true, frames: bikeFrames },
    pad: { hot: ['shin'], knees: [1, 1], elbows: [-1, 1], front: true, prop: 'pad',
      frames: [[pose([100, 74.5], 3, [118, 110], [100, 138], [68, 46], [132, 42], [30, 0]), 900, 100], [pose([102, 74.5], -5, [116, 108], [100, 138], [66, 38], [134, 48], [30, 0]), 900, 100]] },
    deadbug: { hot: ['torso'], knees: [-1, -1], elbows: [1, 1], load: 'hands',
      frames: [[pose([84, 138], 90, [54, 108], [56, 106], [122, 100], [126, 100], [-60, -60]), 1200, 300], [pose([84, 138], 90, [54, 108], [22, 130], [162, 126], [126, 100], [-60, -60]), 2000, 400], [pose([84, 138], 90, [54, 108], [56, 106], [122, 100], [126, 100], [-60, -60]), 1200, 300], [pose([84, 138], 90, [22, 130], [56, 106], [122, 100], [162, 126], [-60, -60]), 2000, 400]] },
    hang: { hot: ['torso', 'thigh'], knees: [1, 1], elbows: [-1, 1], prop: 'pullup',
      frames: [[pose([99, 86], 0, [88, 142], [92, 142], [92, 10], [106, 10], [50, 50]), 2600, 200], [pose([96, 88], -12, [122, 112], [126, 112], [92, 10], [106, 10], [20, 20]), 1100, 400]] },
    twist: { hot: ['torso'], knees: [-1, -1], elbows: [1, 1],
      frames: [[pose([88, 138], 70, [62, 112], [28, 128], [138, 106], [142, 122], [-50, -50]), 1100, 700], [pose([88, 138], 66, [28, 128], [62, 112], [142, 122], [138, 104], [-50, -50]), 1100, 700]] },
    chop: { hot: ['torso'], knees: [-1, 1], elbows: [-1, 1], front: true, load: 'chest',
      frames: [[pose([98, 94], -8, [76, 144], [124, 144], [62, 36], [66, 34]), 1500, 300], [pose([102, 98], 12, [76, 144], [124, 144], [134, 92], [138, 90]), 900, 400]] },
    cable: { hot: ['torso'], knees: [-1, 1], elbows: [-1, 1], front: true, prop: 'cable',
      frames: [[pose([98, 94], -8, [76, 144], [124, 144], [62, 36], [66, 34]), 1500, 300], [pose([102, 98], 12, [76, 144], [124, 144], [134, 92], [138, 90]), 900, 400]] },
    rolldown: { hot: ['torso'], knees: [1, 1], elbows: [-1, -1], load: 'chest',
      frames: [[pose([96, 140], 4, [138, 144], [142, 144], [128, 106], [132, 106]), 1500, 400], [pose([96, 140], -84, [138, 144], [142, 144], [90, 122], [94, 122]), 4000, 300]] },
    ride: { hot: ['thigh'], knees: [-1, 1], elbows: [-1, 1], prop: 'board', front: true,
      frames: [[pose([99, 102], 10, [74, 138], [126, 138], [62, 66], [146, 70], [10, 10]), 900, 200], [pose([97, 92], 2, [74, 138], [126, 138], [58, 48], [140, 50], [10, 10]), 1100, 200]] },
  };

  function bend(a, b, len, sign) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.min(Math.hypot(dx, dy) || 1, len * 2 - 0.2);
    const k = Math.hypot(dx, dy) || 1, ux = dx / k, uy = dy / k;
    const off = Math.sqrt(Math.max(0, len * len - (d / 2) ** 2)) * sign;
    return { mid: [a[0] + ux * d / 2 + uy * off, a[1] + uy * d / 2 - ux * off], end: [a[0] + ux * d, a[1] + uy * d] };
  }
  const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : a + (b - a) * t);
  const blend = (p, q, t) => { const o = {}; for (const k in p) o[k] = mix(p[k], q[k], t); return o; };

  function props(kind, svg) {
    const add = (tag, a) => svg.append(el(tag, { class: 'fig-prop', ...a }));
    if (kind !== 'board') add('path', { d: `M8 ${FLOOR + 3}H192` });
    if (kind === 'wall') add('path', { d: 'M66 20V151' });
    if (kind === 'farwall') add('path', { d: 'M136 10V151' });
    if (kind === 'box') add('rect', { x: 104, y: 131, width: 46, height: 20, rx: 2 });
    if (kind === 'lowbench') add('path', { d: 'M34 126H66M40 126V151M60 126V151' });
    if (kind === 'bench') add('path', { d: 'M76 124H150M84 124V151M142 124V151' });
    if (kind === 'pad') add('rect', { x: 78, y: 143, width: 44, height: 7, rx: 3 });
    if (kind === 'pullup') add('path', { d: 'M52 10H148M52 10V151M148 10V151' });
    if (kind === 'cable') add('path', { d: 'M24 6V151M14 151H38' });
    if (kind === 'bike') { add('path', { d: 'M84 80L100 122L138 122M92 100L134 92M134 62V92L142 122M72 78H92M130 60H142M84 151L100 122M154 151L142 122' }); add('circle', { cx: 142, cy: 126, r: 17, fill: 'none' }); add('circle', { cx: 100, cy: 122, r: 13, fill: 'none' }); }
    if (kind === 'stair') add('rect', { x: 46, y: 131, width: 46, height: 20, rx: 2 });
  }

  const live = new Set();
  let running = false;

  // ph-no-capture: recording every frame of these would slow phones down and use up their data.
  function make(name, kit = 'body') {
    const m = MOVES[name];
    const svg = el('svg', { viewBox: name === 'ride' ? '30 8 150 156' : '4 -8 192 164', class: 'fig ph-no-capture', 'aria-hidden': 'true' });
    const world = name === 'ride' ? el('g', { transform: 'rotate(12 100 140)' }) : svg;
    if (world !== svg) svg.append(world);
    props(m.prop, world);
    const line = (part, far) => { const n = el('polyline', { class: `fig-limb${far ? ' far' : ''}${m.hot.includes(part) ? ' hot' : ''}` }); return n; };
    const parts = {
      aL: line('arm', !m.front), tL: line('thigh', !m.front), sL: line('shin', !m.front), oL: line('foot', !m.front),
      tR: line('thigh'), sR: line('shin'), oR: line('foot'), torso: line('torso'), head: el('circle', { r: 9.5, class: 'fig-head' }), aR: line('arm'),
    };
    if (m.prop === 'board') world.append(el('path', { d: 'M52 137q4 7 12 7h74q8 0 12-7', class: 'fig-board' }));
    world.append(...Object.values(parts));
    const cable = m.prop === 'cable' ? el('path', { class: 'fig-cable' }) : null;
    if (cable) world.append(cable);
    const bells = [];
    if (kit !== 'body' && m.load) for (let i = 0; i < (['hands', 'sides'].includes(m.load) ? 2 : 1); i++) {
      const b = el('g', { class: 'fig-bell' });
      if (m.shape === 'plate') b.append(el('circle', { r: 11 }), el('circle', { r: 2 }));
      else b.append(el('path', { d: 'M-7 0H7' }), el('path', { d: 'M-8 -5V5M8 -5V5', class: 'ends' }));
      bells.push(b); world.append(b);
    }

    function draw(p) {
      const r = p.lean * Math.PI / 180;
      const neck = [p.hip[0] + TORSO * Math.sin(r), p.hip[1] - TORSO * Math.cos(r)];
      const head = [p.hip[0] + (TORSO + 14) * Math.sin(r), p.hip[1] - (TORSO + 14) * Math.cos(r)];
      const w = m.front && name !== 'sideplank' ? 5 : 0; // Facing us, hips and shoulders have some width.
      const set = (n, ...pts) => n.setAttribute('points', pts.map((q) => q.map((v) => v.toFixed(1)).join()).join(' '));
      const hands = [];
      ['L', 'R'].forEach((s, i) => {
        const side = i ? 1 : -1;
        const hip = [p.hip[0] + side * w, p.hip[1]], sh = [neck[0] + side * w * 1.6, neck[1] + 3];
        const leg = bend(hip, p[`f${s}`], LEG, m.knees[i]);
        const arm = bend(sh, bells.length && ['squat', 'rolldown'].includes(name) ? [neck[0] + 17, neck[1] + 14] : p[`h${s}`], ARM, m.elbows[i]);
        const a = p.toe[i] * Math.PI / 180, dir = m.front ? side : 1;
        set(parts[`t${s}`], hip, leg.mid);
        set(parts[`s${s}`], leg.mid, leg.end);
        set(parts[`o${s}`], leg.end, [leg.end[0] + dir * 11 * Math.cos(a), leg.end[1] + 11 * Math.sin(a)]);
        set(parts[`a${s}`], sh, arm.mid, arm.end);
        hands.push(arm.end);
      });
      set(parts.torso, p.hip, neck);
      parts.head.setAttribute('cx', head[0].toFixed(1)); parts.head.setAttribute('cy', head[1].toFixed(1));
      const at = { chest: [mix(hands[0], hands[1], 0.5)], grip: [mix(hands[0], hands[1], 0.5)], back: [[neck[0] - 3, neck[1] + 1]], one: [hands[0]], lap: [[p.hip[0] + 18, p.hip[1] - 8]], hip: [[p.hip[0], p.hip[1] - 10]] }[m.load] || hands;
      if (cable) cable.setAttribute('d', `M24 14L${hands[0].map((v) => v.toFixed(1)).join(' ')}`);
      bells.forEach((b, i) => b.setAttribute('transform', `translate(${at[i][0].toFixed(1)} ${at[i][1].toFixed(1)})`));
    }

    const total = m.frames.reduce((s, f) => s + f[1] + f[2], 0);
    // Each frame's move time is the time taken to arrive from the frame before it.
    function at(ms) {
      let t = ms % total;
      for (let i = 0; i < m.frames.length; i++) {
        const [p, move, hold] = m.frames[i];
        const from = m.frames[(i + m.frames.length - 1) % m.frames.length][0];
        if (t < move) { const x = t / move; return blend(from, p, m.linear ? x : x * x * (3 - 2 * x)); }
        t -= move;
        if (t < hold) return p;
        t -= hold;
      }
      return m.frames[0][0];
    }
    const rest = m.frames[['wallsit', 'platesit', 'sideplank', 'ride', 'balance', 'pad'].includes(name) ? 0 : 1][0];
    draw(rest);
    const item = { svg, visible: false, tick: (now) => draw(at(now)), rest: () => draw(rest) };
    live.add(item);
    watch.observe(svg);
    watched.set(svg, item);
    return svg;
  }

  const watched = new WeakMap();
  const watch = new IntersectionObserver((list) => {
    for (const e of list) { const it = watched.get(e.target); if (it) it.visible = e.isIntersecting; }
    if (!running && !still.matches) { running = true; requestAnimationFrame(loop); }
  });
  function loop(now) {
    let any = false;
    for (const it of live) {
      if (!it.svg.isConnected) { live.delete(it); watch.unobserve(it.svg); continue; }
      if (it.visible) { any = true; if (!still.matches) it.tick(now); else it.rest(); }
    }
    running = any && !still.matches;
    if (running) requestAnimationFrame(loop);
  }
  return { make };
})();
