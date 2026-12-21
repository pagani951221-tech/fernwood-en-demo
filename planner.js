// Oven-time planner + "open now" badge. Sample schedule for a fictional bakery.
(() => {
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const OPEN = { 0: [8, 14], 1: null, 2: [7, 15], 3: [7, 15], 4: [7, 15], 5: [7, 15], 6: [8, 14] };
  // weekday / weekend out-of-oven times (24h), hours of prep before baking, days it's made
  const BAKES = {
    sourdough: { name: 'Country sourdough', wk: '7:00', we: '8:00', second: '11:30', prep: 48, prepLabel: 'Starter fed, dough mixed', days: [0, 2, 3, 4, 5, 6] },
    croissant: { name: 'Butter croissants', wk: '6:50', we: '7:50', second: '9:30', prep: 72, prepLabel: 'Butter folded in, 3 days of resting', days: [0, 2, 3, 4, 5, 6] },
    baguette: { name: 'Seeded baguettes', wk: '7:20', we: '8:10', second: '12:00', prep: 20, prepLabel: 'Poolish started overnight', days: [0, 2, 3, 4, 5, 6] },
    tart: { name: 'Seasonal fruit tarts', wk: '9:00', we: '9:00', second: null, prep: 24, prepLabel: 'Pastry made, fruit from the market', days: [5, 6, 0] }
  };
  const fmt = hm => { let [h, m] = hm.split(':').map(Number); const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return [`${h}:${String(m).padStart(2, '0')}`, ap]; };

  const pl = document.querySelector('.pl'), tEl = document.getElementById('pl-time'), apEl = document.getElementById('pl-ampm');
  const msg = document.getElementById('pl-msg'), line = document.getElementById('pl-line'), timeBox = document.querySelector('.pl-time');
  const state = { item: 'sourdough', day: 6 };

  // Default day = today (or Saturday if today is Monday, so the first view isn't "closed")
  const today = new Date().getDay();
  state.day = today === 1 ? 2 : today;

  const render = () => {
    const b = BAKES[state.item], d = state.day, open = OPEN[d];
    document.querySelectorAll('#pl-item .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === state.item));
    document.querySelectorAll('#pl-day .chip').forEach(c => c.setAttribute('aria-pressed', +c.dataset.v === d));
    timeBox.classList.remove('tick'); void timeBox.offsetWidth; timeBox.classList.add('tick');
    if (!open) {
      pl.classList.add('closed'); tEl.textContent = '—'; apEl.textContent = '';
      msg.textContent = 'We’re closed on Mondays. The ovens get a day off too.';
      line.innerHTML = ''; return;
    }
    if (!b.days.includes(d)) {
      pl.classList.add('closed'); tEl.textContent = '—'; apEl.textContent = '';
      msg.textContent = `${b.name} are only baked Friday to Sunday.`;
      line.innerHTML = ''; return;
    }
    pl.classList.remove('closed');
    const weekend = d === 0 || d === 6, out = weekend ? b.we : b.wk, [t, ap] = fmt(out);
    tEl.textContent = t; apEl.textContent = ap;
    const doors = `${open[0]}:00am`;
    msg.textContent = `${DAY[d]}: doors open at ${doors}. ${b.second ? `A second batch comes out around ${fmt(b.second).join('')}.` : 'One batch only, so come early.'}`;
    const startDay = DAY[((d - Math.round(b.prep / 24)) % 7 + 7) % 7];
    line.innerHTML =
      `<li><b>${startDay}</b><span>${b.prepLabel} (${b.prep} hours ahead)</span></li>` +
      `<li><b>${DAY[d]} 4am</b><span>Ovens on</span></li>` +
      `<li><b>${DAY[d]} ${t}${ap}</b><span>${b.name} on the shelf</span></li>`;
  };
  document.getElementById('pl-item').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { state.item = c.dataset.v; render(); } });
  document.getElementById('pl-day').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { state.day = +c.dataset.v; render(); } });
  render();

  // Open-now badge (visitor's own clock; demo only)
  const now = new Date(), o = OPEN[now.getDay()], h = now.getHours() + now.getMinutes() / 60;
  const badge = document.getElementById('open-now'), isOpen = o && h >= o[0] && h < o[1];
  badge.classList.toggle('yes', !!isOpen);
  badge.querySelector('span').textContent = isOpen ? `Open now · until ${o[1] - 12}:00pm` : 'Closed right now (by your device’s clock)';
  document.querySelectorAll('.hours [data-d]').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(String(now.getDay()))));
})();
