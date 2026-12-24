// Bread by day, in the order it leaves the oven. Sample schedule for a fictional bakery.
(() => {
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const OPEN = { 0: [8, 14], 1: null, 2: [7, 15], 3: [7, 15], 4: [7, 15], 5: [7, 15], 6: [8, 14] };
  const WEEK = [2, 3, 4, 5, 6, 0], ALL = WEEK;
  // wk / we: first batch on weekdays / weekends. second: later batch. has: allergens, checked against the words in mix below
  const BAKES = [
    { name: 'Country sourdough', price: '9.00', wk: '7:00', we: '8:00', second: '11:30', days: ALL, g: '800 g', mix: 'Wheat, a little rye, water, salt', has: 'wr', keeps: '4 days' },
    { name: 'Rye tin loaf', price: '8.50', wk: '7:30', we: '8:20', days: [3, 6], g: '1 kg', mix: 'Rye, caraway, water, salt', has: 'r', keeps: '8 days' },
    { name: 'Wholemeal tin loaf', price: '7.00', wk: '7:20', we: '8:10', days: [2, 4, 6], g: '750 g', mix: 'Wholemeal wheat, honey, salt', has: 'w', keeps: '3 days' },
    { name: 'Seeded baguette', price: '6.00', wk: '7:20', we: '8:10', second: '12:00', days: ALL, g: '300 g', mix: 'Wheat, sesame, poppy, sunflower', has: 'ws', keeps: 'until evening' },
    { name: 'Plain baguette', price: '4.00', wk: '7:10', we: '8:00', second: '12:00', days: ALL, g: '280 g', mix: 'Wheat, water, salt, yeast', has: 'w', keeps: 'until evening' },
    { name: 'Olive focaccia', price: '6.50', wk: '10:30', we: '10:00', days: [5, 6, 0], g: '350 g', mix: 'Wheat, olive oil, black olives, rosemary', has: 'w', keeps: '1 day' },
    { name: 'Butter croissant', price: '5.00', wk: '6:50', we: '7:50', second: '9:30', days: ALL, g: '80 g', mix: 'Wheat, butter, milk, egg wash', has: 'wme', keeps: 'until evening' },
    { name: 'Almond croissant', price: '6.00', wk: '8:30', we: '8:50', days: [3, 4, 5, 6, 0], g: '120 g', mix: 'Wheat, butter, egg, almond', has: 'wmen', keeps: '1 day' },
    { name: 'Fruit tart', price: '7.00', wk: '9:00', we: '9:00', days: [5, 6, 0], g: '140 g', mix: 'Wheat, butter, egg, custard, fruit', has: 'wme', keeps: '1 day' }
  ];
  const AL = { w: 'wheat', r: 'rye', m: 'butter|milk', e: 'egg|custard', n: 'almond', s: 'sesame' }, bold = new RegExp(Object.values(AL).join('|'), 'gi');
  const $ = s => document.querySelector(s), time = (b, d) => b.days.includes(d) && (d === 0 || d === 6 ? b.we : b.wk), mins = t => { const [h, m] = t.split(':'); return h * 60 + +m; };
  const today = new Date().getDay(), days = $('#days');
  const show = d => {
    const on = BAKES.filter(b => time(b, d)).sort((a, b) => mins(time(a, d)) - mins(time(b, d))), off = BAKES.filter(b => !time(b, d));
    days.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.day === d));
    $('#bakes caption').textContent = `${DAY[d]}, open ${OPEN[d][0]} am to ${OPEN[d][1] - 12} pm`;
    $('#bakes tbody').innerHTML = on.map(b => `<tr style="view-transition-name:bread${BAKES.indexOf(b)}"><td>${time(b, d)}${b.second ? `<small>again ${b.second}</small>` : ''}</td><th scope="row">${b.name}<small>${b.g.replace(' ', '\u00a0')}</small></th><td>${b.mix.replace(bold, '<b>$&</b>')}</td><td data-g="${b.g}">${b.keeps}</td><td>$${b.price}</td></tr>`).join('');
    $('#off').textContent = off.length ? `Not on ${DAY[d]}: ${off.map(b => `${b.name} (${b.days.map(x => DAY[x].slice(0, 3)).join(', ')})`).join(', ')}.` : `Everything is baked on ${DAY[d]}.`;
  };
  days.innerHTML = WEEK.map(d => `<button type="button" data-day="${d}" aria-label="${DAY[d]}"${d === today ? ' aria-current="date"' : ''}>${DAY[d].slice(0, 3)}</button>`).join('');
  days.addEventListener('click', e => {
    const x = e.target.closest('button'); if (!x) return;
    const go = () => show(+x.dataset.day);
    document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches ? document.startViewTransition(go) : go();
  });
  show(today === 1 ? 2 : today);   // Monday is closed, so start on Tuesday
  document.querySelectorAll('.hours [data-d]').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(String(today))));
  // the header gets a solid ground as soon as the pinned loaf starts to move
  new IntersectionObserver(([e]) => document.documentElement.classList.toggle('past', e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: '0px 0px -24px' }).observe($('#week'));

})();
// The change: a baker's cut runs across the picture and opens like a crust in the oven, with the next picture inside.
const PV = {
  d: 1500, w: .5,
  swap({ box, a, b, W, H, mv, el, copy }) {
    const D = Math.hypot(W, H) / 2, X = D * 1.12, Y = D * 2, A = W > H ? 58 : 32, n = 64, N = 48;
    // a pointed oval, half width x, half length y; r = how ragged its edge is
    const lens = (x, y, k = 1, r = 0) => `clip-path:polygon(${[1, -1].flatMap(s => Array.from({ length: n + 1 }, (_, i) => { const t = -1 + 2 * i / n; return [x * k + s * x * k * (1 - t * t) ** 1.15 * (1 - r * (.5 + .5 * Math.sin(i * 7.3 + s) * Math.sin(i * 2.1 + s * 3))), y * k + s * t * y * k]; })).map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;
    const ease = (t, a, b) => { const v = Math.min(1, Math.max(0, (t - a) / (b - a))); return v < .5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2; }, out = (t, a, b) => 1 - (1 - Math.min(1, Math.max(0, (t - a) / (b - a)))) ** 3;
    // first the cut gets long, then it gets wide
    const at = (t, e = 0) => ({ x: Math.max(.0005, .012 * out(t, 0, .1) * (t < .3 ? 1 : 1) + .03 * out(t, .12, .4) + .958 * ease(t, .3, 1) + e * out(t, .1, .42)), y: Math.max(.0005, .33 * out(t, 0, .3) + .67 * ease(t, .26, .96) + e * .5 * out(t, .1, .4)) });
    const keys = f => Array.from({ length: N + 1 }, (_, j) => ({ transform: f(j / N), offset: j / N }));
    // the crust, from a photograph of one, and a thin line of crumb. Drawn at half size and enlarged, so that it costs little
    const Q = 2; for (const [e, c, r] of [[.085, 'var(--cr) 0 0/100% 32%', .05], [.014, '#f7e6c4', .03]]) mv(el('lens', box, `left:${W / 2 - X / Q}px;top:${H / 2 - Y / Q}px;width:${2 * X / Q}px;height:${2 * Y / Q}px;background:${c};${lens(X, Y, 1 / Q, r)}`), keys(t => { const s = at(t, e); return `rotate(${A}deg) scale(${s.x * Q},${s.y * Q})`; }));
    const w = el('fxl', box, `left:${W / 2 - X}px;top:${H / 2 - Y}px;width:${2 * X}px;height:${2 * Y}px;${lens(X, Y)}`), i = el('fxh', w);
    copy(b, i, X - W / 2, Y - H / 2);
    mv(w, keys(t => { const s = at(t); return `rotate(${A}deg) scale(${s.x},${s.y})`; })); mv(i, keys(t => { const s = at(t); return `scale(${1 / s.x},${1 / s.y}) rotate(${-A}deg)`; }));
    return a;
  }
};
// Photo version: one full-screen photograph per stop. Scrolling, the buttons, a sideways swipe or a tap on the picture bring the next one.
// How it changes is the site's own PV.swap: it puts the moving pieces into box and returns the scene that lies underneath; going back plays the same thing backwards.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], { min, max, abs, round } = Math;
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, show = $('.pv'), wall = $('.pw', show), SC = $$('.ps', wall), SAY = $$('.py>*', show), TB = $$('[data-go]', show);
  const N = SC.length - 1, D = PV.d || 1100, EZ = 'cubic-bezier(.66,0,.2,1)';
  let cur = 0, want = 0, busy = false, hold = null, ht = 0, drift = [];
  const el = (c, p, css = '', html = '') => { const e = document.createElement('div'); e.className = c; e.style.cssText = css; e.innerHTML = html; p?.append(e); return e; };
  const poly = P => `polygon(${P.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;

  function prep(a, b, back) {
    const W = wall.clientWidth, H = wall.clientHeight, A = [], box = el('fx');
    box.setAttribute('aria-hidden', 'true');
    // a second copy of a whole scene, in the state it is in now
    const copy = (s, p, x = 0, y = 0) => {
      const c = s.cloneNode(true), t = getComputedStyle($('img', s)).transform;
      c.classList.add('on'); c.style.cssText += `;inset:auto;left:${x}px;top:${y}px;width:${W}px;height:${H}px`;
      $$('img', c).forEach(i => { i.style.transform = t; }); p?.append(c); return c;
    };
    // mv(piece, from, to, start 0..1, end 0..1, easing) or mv(piece, whole list of keyframes)
    const mv = (e, f, to, t0 = 0, t1 = 1, ez = EZ) => {
      let K = f;
      if (!Array.isArray(f)) { K = [{ ...f, offset: 0 }]; if (t0) K.push({ ...f, offset: t0 }); K.at(-1).easing = ez; K.push({ ...to, offset: t1 }); if (t1 < 1) K.push({ ...to, offset: 1 }); }
      A.push(e.animate(K, { duration: D, fill: 'both', direction: back ? 'reverse' : 'normal' })); return e;
    };
    // a window of radius R (css gives its shape) that moves and grows over the picture while scene b stands still behind it; f(0..1) gives x, y from the middle and the scale
    const iris = (R, css, f, t0 = 0, t1 = 1) => {
      const k0 = 2 * R / min(W, H), w = el('fxl', box, `left:${W / 2 - R}px;top:${H / 2 - R}px;width:${2 * R}px;height:${2 * R}px;${css}`), i = el('fxh', w), n = 44, K = [], L = [];
      copy(b, i, W / 2 * -1 + R, H / 2 * -1 + R);
      for (let j = 0; j <= n; j++) {
        const { x = 0, y = 0, s } = f(j / n), g = min(1, s * k0), o = t0 + (t1 - t0) * j / n;
        K.push({ transform: `translate(${x}px,${y}px) scale(${s})`, offset: o }); L.push({ transform: `scale(${min(k0, 1 / s)}) translate(${-x * g}px,${-y * g}px)`, offset: o });
      }
      [K, L].forEach(q => { if (t0) q.unshift({ ...q[0], offset: 0 }); if (t1 < 1) q.push({ ...q.at(-1), offset: 1 }); });
      mv(w, K); mv(i, L); return w;
    };
    // for coverings: scene a is there until the middle, then it is gone
    const till = (t = .5) => mv(copy(a, box), [{ opacity: 1, offset: 0 }, { opacity: 1, offset: t }, { opacity: 0, offset: t }, { opacity: 0, offset: 1 }]);
    const under = PV.swap({ box, a, b, W, H, P: W < H, copy, mv, el, poly, till, iris });
    if (!back && under == b) {
      $$('img', b).forEach(i => mv(i, { transform: 'scale(1.12)' }, { transform: 'none' }, .1, 1, 'cubic-bezier(.2,.6,.2,1)'));
      $$('.pt', b).forEach((e, i) => mv(e, { translate: '0 .4em', opacity: 0 }, { translate: '0 0', opacity: 1 }, min(.6, (PV.w ?? .4) + .08 * i), 1, 'cubic-bezier(.2,.7,.2,1)'));
    }
    return { box, A, under };
  }
  async function swing(a, b, back) {
    const { box, A, under } = prep(a, b, back);
    under.classList.add('on'); wall.append(box); (under == b ? a : b).classList.remove('on');
    await Promise.all(A.map(x => x.finished));
    (back ? a : b).classList.add('on'); (back ? b : a).classList.remove('on'); A.forEach(x => x.cancel()); box.remove();
  }
  const ready = s => Promise.race([Promise.all($$('img', s).map(m => { m.loading = 'eager'; return m.decode().catch(() => { }); })), new Promise(r => setTimeout(r, 900))]);
  const ui = i => {
    show.dataset.i = i;
    const s = SC[i].style;
    document.documentElement.style.setProperty('--hk', s.getPropertyValue('--h') || s.getPropertyValue('--k'));
    SAY.forEach((e, k) => e.classList.toggle('on', k == i));
    TB.forEach(e => e.setAttribute('aria-pressed', e.dataset.go == i));
    dispatchEvent(new CustomEvent('stop', { detail: i }));
  };
  // while a picture stands still the camera moves in a little
  const live = () => { drift.forEach(d => d.cancel()); if (!RM) drift = $$('img', SC[cur]).map(i => i.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }], { duration: 9000, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'forwards' })); };
  async function go(i) {
    want = i; ui(i); if (busy) return; busy = true;
    while (cur != want) {
      const a = cur, b = want;
      await ready(SC[b]);
      if (!RM) await swing(SC[min(a, b)], SC[max(a, b)], b < a);
      cur = b; SC.forEach((s, k) => s.classList.toggle('on', k == b)); live();
    }
    busy = false;
  }
  const span = () => show.offsetHeight - innerHeight, at = () => round(min(1, max(0, (scrollY - show.offsetTop) / span())) * N);
  // a button goes straight to its picture; the scroll position follows without playing the ones in between
  const jump = i => {
    hold = show.offsetTop + span() * i / N; clearTimeout(ht); ht = setTimeout(() => { hold = null; }, 1800);
    scrollTo({ top: hold, behavior: RM ? 'instant' : 'smooth' }); go(i);
  };
  addEventListener('scroll', () => {
    if (hold != null) { if (abs(scrollY - hold) < 3) hold = null; return; }
    const i = at(); if (i != want) go(i);
  }, { passive: true });
  ['wheel', 'touchstart'].forEach(e => addEventListener(e, () => { hold = null; }, { passive: true }));
  TB.forEach(b => b.addEventListener('click', () => jump(+b.dataset.go)));
  let x0 = 0, y0 = 0;
  wall.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  wall.addEventListener('pointerup', e => {
    if (e.button || e.target.closest('a,button,label')) return;
    const x = e.clientX - x0, y = e.clientY - y0, i = abs(x) > 44 && abs(x) > 1.4 * abs(y) ? want - Math.sign(x) : abs(x) + abs(y) < 9 ? want + 1 : want;
    if (i != want && i >= 0 && i <= N) jump(i);
  });
  // the first time such layers are drawn costs a hitch: draw the middle of one change once, almost transparent, right after loading
  addEventListener('load', async () => {
    for (const s of SC) await ready(s);
    if (RM || busy || cur) return;
    const { box, A } = prep(SC[0], SC[1]);
    box.style.opacity = .004;
    A.forEach(x => { if (box.contains(x.effect.target)) { x.pause(); x.currentTime = D * .45; } else x.cancel(); });
    wall.append(box); setTimeout(() => { A.forEach(x => x.cancel()); box.remove(); }, 250);
  });
  ui(0); live(); if (at()) go(at());
})();
