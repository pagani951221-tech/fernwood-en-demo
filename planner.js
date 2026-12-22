// This week's bake schedule: pick a day and a bread. Sample schedule for a fictional bakery.
(() => {
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const OPEN = { 0: [8, 14], 1: null, 2: [7, 15], 3: [7, 15], 4: [7, 15], 5: [7, 15], 6: [8, 14] };
  const WEEK = [2, 3, 4, 5, 6, 0], ALL = WEEK;
  // wk / we: first batch on weekdays / weekends. second: later batch. prep: hours before baking that work starts
  const BAKES = [
    { name: 'Country sourdough', price: '9.00', wk: '7:00', we: '8:00', second: '11:30', prep: 48, start: 'Starter fed and dough mixed', days: ALL, g: '800 g', mix: 'Wheat, a little rye, water, salt', has: 'wr', keeps: '4 days' },
    { name: 'Rye tin loaf', price: '8.50', wk: '7:30', we: '8:20', second: null, prep: 36, start: 'Rye sour mixed', days: [3, 6], g: '1 kg', mix: 'Rye, caraway, water, salt', has: 'r', keeps: '8 days' },
    { name: 'Wholemeal tin loaf', price: '7.00', wk: '7:20', we: '8:10', second: null, prep: 18, start: 'Dough mixed', days: [2, 4, 6], g: '750 g', mix: 'Wholemeal wheat, honey, salt', has: 'w', keeps: '3 days' },
    { name: 'Seeded baguette', price: '6.00', wk: '7:20', we: '8:10', second: '12:00', prep: 20, start: 'Overnight starter dough mixed', days: ALL, g: '300 g', mix: 'Wheat, sesame, poppy, sunflower', has: 'ws', keeps: 'until evening' },
    { name: 'Plain baguette', price: '4.00', wk: '7:10', we: '8:00', second: '12:00', prep: 20, start: 'Overnight starter dough mixed', days: ALL, g: '280 g', mix: 'Wheat, water, salt, yeast', has: 'w', keeps: 'until evening' },
    { name: 'Olive focaccia', price: '6.50', wk: '10:30', we: '10:00', second: null, prep: 24, start: 'Wet dough mixed', days: [5, 6, 0], g: '350 g', mix: 'Wheat, olive oil, black olives, rosemary', has: 'w', keeps: '1 day' },
    { name: 'Butter croissant', price: '5.00', wk: '6:50', we: '7:50', second: '9:30', prep: 72, start: 'Dough made, butter folded in over three days', days: ALL, g: '80 g', mix: 'Wheat, butter, milk, egg wash', has: 'wme', keeps: 'until evening' },
    { name: 'Almond croissant', price: '6.00', wk: '8:30', we: '8:50', second: null, prep: 24, start: 'Made from croissants baked', days: [3, 4, 5, 6, 0], g: '120 g', mix: 'Wheat, butter, egg, almond', has: 'wmen', keeps: '1 day' },
    { name: 'Fruit tart', price: '7.00', wk: '9:00', we: '9:00', second: null, prep: 24, start: 'Pastry made and rested', days: [5, 6, 0], g: '140 g', mix: 'Wheat, butter, egg, custard, fruit', has: 'wme', keeps: '1 day' }
  ];
  const $ = id => document.getElementById(id), week = $('week');
  const time = (b, d) => b.days.includes(d) ? (d === 0 || d === 6 ? b.we : b.wk) : '';
  const ap = t => t + (+t.split(':')[0] >= 12 ? ' pm' : ' am');
  const now = new Date(), today = now.getDay();
  const S = { day: today === 1 ? 2 : today, bread: 0 };   // Monday is closed, so start on Tuesday

  $('days').innerHTML = WEEK.map(d => `<button type="button" data-day="${d}">${DAY[d].slice(0, 3)}</button>`).join('');
  week.tHead.innerHTML = `<tr><th scope="col">Bread</th><th scope="col" class="price">Price</th>${WEEK.map(d => `<th scope="col" data-col="${d}"><button type="button" data-day="${d}" aria-label="${DAY[d]}">${DAY[d].slice(0, 3)}</button></th>`).join('')}</tr>`;
  week.tBodies[0].innerHTML = BAKES.map((b, i) => `<tr data-i="${i}"><th scope="row"><button type="button" data-bread="${i}">${b.name}</button></th><td class="price">$${b.price}</td>${WEEK.map(d => `<td data-col="${d}">${time(b, d) || '<span class="no">not baked</span>'}</td>`).join('')}</tr>`).join('');
  $('allergens').innerHTML = BAKES.map(b => `<tr><th scope="row">${b.name}</th><td>${b.g}</td><td>${b.mix}</td>${[['w', 'Wheat'], ['r', 'Rye'], ['m', 'Milk'], ['e', 'Egg'], ['n', 'Nuts'], ['s', 'Sesame']].map(([k, n]) => `<td class="al${b.has.includes(k) ? '' : ' none'}" data-l="${n}">${b.has.includes(k) ? '<span>yes</span>' : ''}</td>`).join('')}<td data-l="Keeps">${b.keeps}</td></tr>`).join('');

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
    const from = DAY[((d - Math.round(b.prep / 24)) % 7 + 7) % 7];
    $('detail').innerHTML = `<p><b>${b.name}, ${DAY[d]}.</b> Out of the oven at ${ap(t)}${b.second ? `, and again around ${ap(b.second)}` : ', one batch only'}. ${b.start} on ${from}. We open at ${OPEN[d][0]} am.</p>`;
  };
  document.querySelector('.front-list').addEventListener('click', e => {
    const x = e.target.closest('[data-day],[data-bread],td[data-col]'); if (!x) return;
    if (x.dataset.day) S.day = +x.dataset.day;
    else if (x.dataset.bread) S.bread = +x.dataset.bread;
    else { S.day = +x.dataset.col; S.bread = +x.parentNode.dataset.i; }
    render();
  });
  render();

  // Open now? Uses the visitor's own clock.
  const o = OPEN[today], h = now.getHours() + now.getMinutes() / 60;
  if (o && h >= o[0] && h < o[1]) $('open-now').firstChild.textContent = `12 Example Lane, open now until ${o[1] - 12} pm`;
  document.querySelectorAll('.hours [data-d]').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(String(today))));
  console.assert(ap('12:00') === '12:00 pm' && ap('7:00') === '7:00 am' && BAKES.every(b => b.days.length > 1 && !b.days.includes(1)), 'schedule');
})();
