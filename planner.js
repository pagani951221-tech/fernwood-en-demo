// This week's bake schedule: pick a day and a bread. Sample schedule for a fictional bakery.
(() => {
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const OPEN = { 0: [8, 14], 1: null, 2: [7, 15], 3: [7, 15], 4: [7, 15], 5: [7, 15], 6: [8, 14] };
  const WEEK = [2, 3, 4, 5, 6, 0], ALL = WEEK;
  // wk / we: first batch on weekdays / weekends. second: later batch. prep: hours before baking that work starts
  const BAKES = [
    { name: 'Country sourdough', price: '9.00', wk: '7:00', we: '8:00', second: '11:30', prep: 48, start: 'Starter fed and dough mixed', days: ALL, g: '800 g', mix: 'Wheat, a little rye, water, salt', has: 'wr', keeps: '4 days', img: 'sourdough', alt: 'Round floured loaf with a dark open crust' },
    { name: 'Rye tin loaf', price: '8.50', wk: '7:30', we: '8:20', second: null, prep: 36, start: 'Rye sour mixed', days: [3, 6], g: '1 kg', mix: 'Rye, caraway, water, salt', has: 'r', keeps: '8 days' },
    { name: 'Wholemeal tin loaf', price: '7.00', wk: '7:20', we: '8:10', second: null, prep: 18, start: 'Dough mixed', days: [2, 4, 6], g: '750 g', mix: 'Wholemeal wheat, honey, salt', has: 'w', keeps: '3 days' },
    { name: 'Seeded baguette', price: '6.00', wk: '7:20', we: '8:10', second: '12:00', prep: 20, start: 'Overnight starter dough mixed', days: ALL, g: '300 g', mix: 'Wheat, sesame, poppy, sunflower', has: 'ws', keeps: 'until evening' },
    { name: 'Plain baguette', price: '4.00', wk: '7:10', we: '8:00', second: '12:00', prep: 20, start: 'Overnight starter dough mixed', days: ALL, g: '280 g', mix: 'Wheat, water, salt, yeast', has: 'w', keeps: 'until evening' },
    { name: 'Olive focaccia', price: '6.50', wk: '10:30', we: '10:00', second: null, prep: 24, start: 'Wet dough mixed', days: [5, 6, 0], g: '350 g', mix: 'Wheat, olive oil, black olives, rosemary', has: 'w', keeps: '1 day' },
    { name: 'Butter croissant', price: '5.00', wk: '6:50', we: '7:50', second: '9:30', prep: 72, start: 'Butter folded into the dough over three days, starting', days: ALL, g: '80 g', mix: 'Wheat, butter, milk, egg wash', has: 'wme', keeps: 'until evening', img: 'croissant', alt: 'Two croissants dusted with sugar' },
    { name: 'Almond croissant', price: '6.00', wk: '8:30', we: '8:50', second: null, prep: 24, start: 'Made from croissants baked', days: [3, 4, 5, 6, 0], g: '120 g', mix: 'Wheat, butter, egg, almond', has: 'wmen', keeps: '1 day' },
    { name: 'Fruit tart', price: '7.00', wk: '9:00', we: '9:00', second: null, prep: 24, start: 'Pastry made and rested', days: [5, 6, 0], g: '140 g', mix: 'Wheat, butter, egg, custard, fruit', has: 'wme', keeps: '1 day', img: 'tart', alt: 'Small strawberry and raspberry tarts in the case' }
  ];
  const $ = id => document.getElementById(id), week = $('week');
  const time = (b, d) => b.days.includes(d) ? (d === 0 || d === 6 ? b.we : b.wk) : '';
  const ap = t => t + (+t.split(':')[0] >= 12 ? ' pm' : ' am');
  const now = new Date(), today = now.getDay();
  const S = { day: today === 1 ? 2 : today, bread: 0 };   // Monday is closed, so start on Tuesday

  $('days').innerHTML = WEEK.map(d => `<button type="button" data-day="${d}">${DAY[d].slice(0, 3)}</button>`).join('');
  week.tHead.innerHTML = `<tr><th scope="col">Bread</th><th scope="col" class="price">Price</th>${WEEK.map(d => `<th scope="col" data-col="${d}"><button type="button" data-day="${d}" aria-label="${DAY[d]}">${DAY[d].slice(0, 3)}</button></th>`).join('')}</tr>`;
  week.tBodies[0].innerHTML = BAKES.map((b, i) => `<tr data-i="${i}"><th scope="row"><button type="button" data-bread="${i}">${b.name}</button></th><td class="price">$${b.price}</td>${WEEK.map(d => `<td data-col="${d}">${time(b, d) || '<span class="no">not baked</span>'}</td>`).join('')}</tr>`).join('');
  $('allergens').innerHTML = BAKES.map((b, i) => `<tr><th scope="row"><span class="wide">${b.name}</span><button class="phone" type="button" data-open="${i}">${b.name}</button></th><td>${b.g}</td><td>${b.mix}</td>${[['w', 'Wheat'], ['r', 'Rye'], ['m', 'Milk'], ['e', 'Egg'], ['n', 'Nuts'], ['s', 'Sesame']].map(([k, n]) => `<td class="al${b.has.includes(k) ? '' : ' none'}" data-l="${n}">${b.has.includes(k) ? '<span>yes</span>' : ''}</td>`).join('')}<td data-l="Keeps">${b.keeps}</td></tr>`).join('');

  const render = () => {
    const b = BAKES[S.bread], d = S.day, t = time(b, d);
    document.querySelectorAll('[data-day]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.day === d));
    week.querySelectorAll('[data-col]').forEach(x => x.classList.toggle('on', +x.dataset.col === d));
    week.querySelectorAll('[data-bread]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.bread === S.bread));
    week.querySelectorAll('tr[data-i]').forEach(x => x.classList.toggle('on', +x.dataset.i === S.bread));
    if (!t) {
      const list = b.days.map(x => DAY[x]);
      $('detail').innerHTML = `<p><b>${b.name}</b> is not baked on ${DAY[d]}. You can get it on ${list.slice(0, -1).join(', ')} and ${list.at(-1)}.</p>`;
      return;
    }
    $('detail').innerHTML = `<p><b>${b.name}, ${DAY[d]}.</b> ${story(b, d)}</p>`;
  };
  const story = (b, d) => `Out of the oven at ${ap(time(b, d))}${b.second ? `, and again around ${ap(b.second)}` : ', one batch only'}. ${b.start} on ${DAY[((d - Math.round(b.prep / 24)) % 7 + 7) % 7]}. We open at ${OPEN[d][0]} am.`;
  document.querySelector('.front-list').addEventListener('click', e => {
    const x = e.target.closest('[data-day],[data-bread],td[data-col]'); if (!x) return;
    if (x.dataset.day) S.day = +x.dataset.day;
    else if (x.dataset.bread) S.bread = +x.dataset.bread;
    else { S.day = +x.dataset.col; S.bread = +x.parentNode.dataset.i; }
    render();
  });
  render();

  // Phone: one page per day, swiped sideways. What is baked comes first, in the order it leaves the oven.
  const pages = $('pages'), days = $('days'), sheet = $('sheet'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const short = b => b.days.map(d => DAY[d].slice(0, 3)).join(', ');
  const mins = t => { const [h, m] = t.split(':'); return h * 60 + +m; };
  const pic = b => b.img ? `<img src="img/m-${b.img}.jpg" alt="${b.alt}" loading="lazy" width="820" height="355">` : '';
  pages.innerHTML = WEEK.map((d, k) => {
    const on = BAKES.filter(b => time(b, d)).sort((a, b) => mins(time(a, d)) - mins(time(b, d))), off = BAKES.filter(b => !time(b, d));
    const next = WEEK[k + 1];
    return `<section class="page" aria-label="${DAY[d]}"><p class="page-head"><b>${DAY[d]}</b> ${OPEN[d][0]} am to ${OPEN[d][1] - 12} pm${next === undefined ? '' : `<span class="hint">swipe for ${DAY[next].slice(0, 3)}</span>`}</p>
      <ul>${on.map(b => `<li><button type="button" data-open="${BAKES.indexOf(b)}"><time>${time(b, d)}</time><b>${b.name}</b><span>$${b.price}</span>${b.second ? `<small>again around ${b.second}</small>` : ''}${pic(b)}</button></li>`).join('')}</ul>
      ${off.length ? `<p class="page-off">Not baked on ${DAY[d]}</p><ul class="off">${off.map(b => `<li><button type="button" data-open="${BAKES.indexOf(b)}"><b>${b.name}</b><span>${short(b)}</span>${pic(b)}</button></li>`).join('')}</ul>` : ''}</section>`;
  }).join('');
  days.insertAdjacentHTML('beforeend', '<i></i>');
  const mark = days.lastChild, go = (d, how) => pages.scrollTo({ left: WEEK.indexOf(d) * pages.clientWidth, behavior: how || (calm.matches ? 'instant' : 'smooth') });
  pages.addEventListener('scroll', () => {
    const p = pages.scrollLeft / (pages.clientWidth || 1), d = WEEK[Math.round(p)];
    mark.style.transform = `translateX(${p * 100}%)`;
    if (d !== S.day) { S.day = d; render(); pages.classList.add('used'); }
  }, { passive: true });
  days.addEventListener('click', e => { const x = e.target.closest('[data-day]'); if (x) go(+x.dataset.day); });
  days.querySelector(`[data-day="${today}"]`)?.setAttribute('aria-current', 'date');
  const place = () => pages.clientWidth && go(S.day, 'instant');
  place(); addEventListener('resize', place);

  // The sheet for one bread. Closes with the button, the back button, a tap outside or a pull down.
  const HAS = { w: 'wheat', r: 'rye', m: 'milk', e: 'egg', n: 'nuts', s: 'sesame' };
  const fill = () => {
    const b = BAKES[S.bread], t = time(b, S.day);
    sheet.innerHTML = `<div class="grab"></div>${pic(b)}
      <button class="shut" type="button" aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      <h2 id="sheet-name">${b.name} <span>$${b.price}</span></h2>
      <div class="when" role="group" aria-label="Choose a day">${WEEK.map(d => `<button type="button" data-when="${d}" aria-pressed="${d === S.day}" ${time(b, d) ? '' : 'disabled'}>${DAY[d].slice(0, 3)}<b>${time(b, d) || 'none'}</b></button>`).join('')}</div>
      <p>${t ? story(b, S.day) : `Not baked on ${DAY[S.day]}.`}</p>
      <dl><dt>Made with</dt><dd>${b.mix}</dd><dt>Contains</dt><dd>${[...b.has].map(k => HAS[k]).join(', ').replace(/^./, x => x.toUpperCase())}</dd><dt>Weight</dt><dd>${b.g.replace(' ', '\u00a0')}</dd><dt>Keeps</dt><dd>${b.keeps.replace('until', 'Until')}</dd></dl>
      <p class="to-order"><a href="#visit">How to order ahead</a></p>`;
  };
  const shut = () => { if (sheet.open) history.back(); };
  document.addEventListener('click', e => {
    const x = e.target.closest('[data-open]'); if (!x) return;
    S.bread = +x.dataset.open; render(); fill(); sheet.style.transform = ''; sheet.showModal(); sheet.scrollTop = 0; history.pushState({ sheet: 1 }, '');
  });
  addEventListener('popstate', () => sheet.close());
  sheet.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  sheet.addEventListener('click', e => {
    const w = e.target.closest('[data-when]'), a = e.target.closest('a');
    if (w) { S.day = +w.dataset.when; render(); go(S.day, 'instant'); fill(); sheet.querySelector(`[data-when="${S.day}"]`).focus(); }
    else if (a) { e.preventDefault(); shut(); setTimeout(() => document.querySelector(a.hash).scrollIntoView(), 60); }
    else if (e.target === sheet || e.target.closest('.shut')) shut();
  });
  let y0 = null, dy = 0, t0 = 0;
  sheet.addEventListener('touchstart', e => { y0 = sheet.scrollTop > 0 ? null : e.touches[0].clientY; dy = 0; t0 = e.timeStamp; }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (y0 === null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    if (dy > 0 && e.cancelable) e.preventDefault();
    sheet.style.transition = 'none'; sheet.style.transform = dy ? `translateY(${dy}px)` : '';
  }, { passive: false });
  sheet.addEventListener('touchend', e => {
    if (y0 === null) return;
    sheet.style.transition = '';
    if (dy > 110 || (dy > 24 && dy / (e.timeStamp - t0) > .6)) shut(); else sheet.style.transform = '';
    y0 = null;
  });

  // The slim bar takes over from the day bar once the list is behind you, and leaves when the address is on screen.
  const bar = $('bar'), seen = {};
  const io = new IntersectionObserver(es => {
    es.forEach(e => { seen[e.target.className || 'foot'] = e.isIntersecting || (e.target.className === 'front' && e.boundingClientRect.top > 0); });
    const show = !seen.front && !seen.visit && !seen.foot;
    bar.classList.toggle('up', show); bar.inert = !show;
  });
  document.querySelectorAll('.front,.visit,body>footer').forEach(x => io.observe(x));

  // Open now? Uses the visitor's own clock.
  const o = OPEN[today], h = now.getHours() + now.getMinutes() / 60;
  if (o && h >= o[0] && h < o[1]) $('open-now').firstChild.textContent = `12 Example Lane, open now until ${o[1] - 12} pm`;
  document.querySelectorAll('.hours [data-d]').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(String(today))));
  console.assert(ap('12:00') === '12:00 pm' && ap('7:00') === '7:00 am' && BAKES.every(b => b.days.length > 1 && !b.days.includes(1)), 'schedule');
})();
