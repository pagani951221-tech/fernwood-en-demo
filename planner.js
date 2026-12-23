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
  // Words and pictures follow the scroll from the first moment, in the same steps as rig() in the scene. Until the live parts of a step are ready its still stands there; it leaves only while the page rests at a step, when both pictures are the same
  const stage = $('.stage'), pin = $('.pin'), say = pin.querySelectorAll('.say'), still = pin.querySelectorAll('.still'), cl = v => Math.min(1, Math.max(0, v));
  const done = [];   // handed over: [first picture, all the others]
  let at = 0, was = 0, last = 0, timer, soft;
  const step = () => {
    const f = cl(-stage.getBoundingClientRect().top / (stage.offsetHeight - innerHeight)) * 6.5, i = Math.min(6, f | 0), e = i < 6 ? cl((f - i - .34) / .62) : 0, t = e * e * (3 - 2 * e), now = t > .6 ? i + 1 : t < .3 ? i : -1, rest = t < .02 || t > .98;
    if (f > 0) pin.classList.toggle('go', true);   // not add(): that writes the class every time and wakes the observer below
    at = now < 0 && at === i + 1 ? at : now < 0 ? i : now;
    const g = at ? 1 : 0, ready = g ? pin.dataset.all : pin.classList.contains('live');
    if (at !== was || !rest) timer = clearTimeout(timer);
    if (rest && ready && !done[g]) timer ||= setTimeout(() => { done[g] = soft = true; step(); }, 250);   // the camera has arrived by then
    stage.classList.toggle('jump', Math.abs(at - was) > 1);   // over several steps at once: everything changes in one frame
    stage.classList.toggle('cut', !!soft && !rest);           // moving on during the fade: no two loaves side by side
    if (!rest) soft = false;
    was = at;
    const pic = still[at].lastElementChild, wait = at > 0 && !done[g] && !pic.complete && !document.documentElement.classList.contains('no3d');   // its picture is still on the way: the last one stays, and the words wait for it
    if (wait) { pic.fetchPriority = 'high'; pic.onload = pic.onerror = step; } else last = done[g] ? -1 : at;
    say.forEach((x, k) => x.classList.toggle('on', k === now && !wait));
    still.forEach((x, k) => x.classList.toggle('on', k === last));
    pin.classList.toggle('open', last < 0);
  };
  addEventListener('scroll', step, { passive: true });
  new MutationObserver(step).observe(pin, { attributes: true, attributeFilter: ['class', 'data-all'] });
  step();
  console.assert(BAKES.every(b => b.days.length > 1 && !b.days.includes(1) && Object.keys(AL).filter(k => new RegExp(AL[k], 'i').test(b.mix)).sort().join() === [...b.has].sort().join()), 'schedule or allergens');
})();
