/* Judges typed answers. Forgiving about spelling, strict about numbers. Loaded by the TV only. */
(function (root) {
  const NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const base = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/['’.]/g, m => m === '.' ? ' ' : '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const norm = s => base(s).replace(/^(i think )?(what|who|where|which) (is|are|was|were) /, '').replace(/^(its|it is|the answer is|uh|um) /, '').replace(/\b(the|a|an|and|of)\b/g, ' ').replace(/\s+/g, ' ').trim();
  function dist(a, b) { // edits needed to turn a into b, counting a swapped pair as one
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
    return d[a.length][b.length];
  }
  const room = n => n <= 3 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : 3, digits = s => (s.match(/\d+/g) || []).join(' ');
  const close = (x, y) => digits(x) === digits(y) && (x === y || dist(x.replace(/ /g, ''), y.replace(/ /g, '')) <= room(y.replace(/ /g, '').length));
  function has(ans, target) { // the whole answer, or a run of words inside a short answer
    const a = norm(ans), t = norm(target); if (!a || !t) return false; if (close(a, t)) return true;
    const w = a.split(' '), n = t.split(' ').length; if (w.length > n + 4 || digits(a) !== digits(t)) return false;
    for (let len = Math.max(1, n - 1); len <= n + 1; len++) for (let i = 0; i + len <= w.length; i++) { const p = w.slice(i, i + len).join(' '); if (p.length > 2 && close(p, t)) return true; }
    return false;
  }
  function number(s) {
    let t = base(String(s).replace(/(\d),(\d)/g, '$1$2').replace(/(\d)\.(\d)/g, '$1point$2')); const m = t.match(/(\d+)(?:point(\d+))?/); if (m) return parseFloat(m[1] + (m[2] ? '.' + m[2] : ''));
    let n = 0, cur = 0, any = false, dec = null; for (const w of t.split(' ')) { if (w === 'point') { dec = ''; continue; } if (w in NUM) { any = true; if (dec !== null) dec += NUM[w]; else cur += NUM[w]; } else if (w === 'hundred') { any = true; cur = (cur || 1) * 100; } else if (w === 'half' && any) dec = '5'; }
    n = cur; return any ? parseFloat(n + (dec ? '.' + dec : '')) : NaN;
  }
  // one entry per question: ok = accepted answers, no = near misses to refuse, all = every group needed, n = exact number, range = [low, high]
  const KEY = [[
    [{ ok: ['bad bunny', 'benito', 'benito antonio martinez ocasio'] }, { ok: ['taylor swift', 'swift', 'taylor', 't swift', 'tswift', 'tay tay'] }, { ok: ['devil wears prada 2', 'devil wears prada two', 'devil wears prada'], no: ['devil wears prada 3'] }, { ok: ['justin bieber', 'bieber', 'justin', 'biebs'] }, { ok: ['grand theft auto 6', 'grand theft auto vi', 'grand theft auto six', 'gta 6', 'gta6', 'gta vi', 'gta six', 'gta'], no: ['gta v', 'gta five', 'gta iv', 'grand theft auto v', 'grand theft auto iv', 'grand theft auto five'] }],
    [{ ok: ['alysa liu', 'liu', 'alysa'] }, { ok: ['new york knicks', 'knicks', 'ny knicks', 'new york'], no: ['nets', 'brooklyn nets'] }, { ok: ['spain', 'espana'] }, { ok: ['milwaukee brewers', 'brewers', 'milwaukee'] }, { ok: ['golden state valkyries', 'valkyries', 'golden state', 'valks'], no: ['golden state warriors', 'warriors'] }],
    [{ ok: ['punch', 'punch kun', 'panchi', 'panchi kun', 'punch the monkey'] }, { ok: ['carolyn bessette kennedy', 'carolyn bessette', 'bessette', 'carolyn kennedy', 'cbk', 'caroline bessette'] }, { ok: ['erling haaland', 'haaland', 'erling'] }, { ok: ['bam adebayo', 'adebayo', 'bam'] }, { n: 2016, also: 16, ok: ['twenty sixteen', 'two thousand sixteen'] }],
    [{ n: 250 }, { ok: ['moon', 'luna'] }, { ok: ['italy', 'italia', 'milan', 'milan cortina'] }, { all: [['united states', 'usa', 'us', 'america', 'u s', 'u s a', 'united states america'], ['canada'], ['mexico']] }, { n: 48 }],
    [{ ok: ['toy story 5', 'toy story five', 'five', '5'], no: ['toy story'] }, { ok: ['odysseus', 'ulysses', 'odyssey'] }, { ok: ['spider man', 'spiderman', 'peter parker', 'spidey'] }, { ok: ['avengers doomsday', 'doomsday'], no: ['secret wars', 'avengers endgame', 'endgame'] }, { ok: ['michael', 'michael jackson'] }]
  ], [
    [{ ok: ['human', 'humans'], no: ['woman'] }, { ok: ['maxxing', 'maxing', 'maxx', 'max', 'looksmaxxing', 'looksmaxing'] }, { ok: ['agency'], no: ['urgency'] }, { ok: ['mogging', 'mog', 'mogged', 'mogs'] }, { ok: ['slopaganda', 'slop propaganda'], no: ['propaganda'] }],
    [{ ok: ['seattle seahawks', 'seahawks', 'seattle', 'hawks'] }, { ok: ['jalen brunson', 'brunson', 'jalen'] }, { ok: ['tampa bay rays', 'rays', 'tampa bay', 'tampa'], no: ['jays', 'blue jays', 'toronto blue jays'] }, { ok: ['kenneth walker iii', 'kenneth walker', 'ken walker', 'walker', 'kenneth walker third', 'k9'] }, { ok: ['ferran torres', 'torres', 'ferran'] }],
    [{ ok: ['pacific', 'pacific ocean'] }, { n: 4 }, { ok: ['canada'] }, { ok: ['apollo 13', 'apollo thirteen', '13', 'thirteen'], no: ['apollo'] }, { ok: ['integrity'] }],
    [{ ok: ['madison square garden', 'msg', 'garden', 'madison square gardens', 'madison square', 'madison sq garden'] }, { ok: ['jason kelce', 'jason', 'travis brother', 'his brother', 'brother'], no: ['travis kelce', 'travis'] }, { ok: ['adam sandler', 'sandler'] }, { ok: ['dior', 'christian dior'] }, { date: [7, 3] }],
    [{ n: 53 }, { n: 100 }, { n: 7 }, { n: 104 }, { range: [3.29, 4.29] }]
  ]];
  const FINAL = { all: [['lady gaga', 'gaga'], ['ricky martin', 'martin', 'ricky']] };
  function judge(k, ans) {
    const raw = String(ans || '').trim(); if (!raw) return false;
    if (k.n != null) { const v = number(raw); return v === k.n || v === k.also || (k.ok || []).includes(base(raw)); }
    if (k.range) { let v = number(raw); if (v > 1e8) v /= 1e9; else if (v >= 1000) v /= 1000; return v >= k.range[0] && v <= k.range[1]; }
    if (k.date) { const t = base(raw), m = raw.match(/^\s*0?(\d{1,2})\s*[\/\-. ]\s*0?(\d{1,2})/); if (m) return +m[1] === k.date[0] && +m[2] === k.date[1]; return /\bjul(y)?\b|\bjuly?\d/.test(t) && (/(^|\D)0?3(rd)?(\D|$)/.test(t.replace(/\b(20)?26\b/g, '')) || /\b(third|three)\b/.test(t)); }
    if (k.all) return k.all.every(g => g.some(t => has(raw, t) || (' ' + norm(raw) + ' ').includes(' ' + norm(t) + ' ') || norm(raw).split(' ').some(w => t.length > 3 && !t.includes(' ') && close(w, t)) || (t.includes(' ') && norm(raw).split(' ').some((w, i, a) => close(a.slice(i, i + 2).join(' '), t)))));
    const a = norm(raw); if ((k.no || []).some(t => a === norm(t))) return false;
    if (/\bor\b/.test(base(raw))) return false; // no hedging with two guesses
    return k.ok.some(t => has(raw, t));
  }
  const api = { judge, KEY, FINAL }; if (typeof module !== 'undefined') module.exports = api; else root.JUDGE = api;
})(this);
