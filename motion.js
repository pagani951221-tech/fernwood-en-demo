// Fernwood motion: intro (once per session), reveals, pinned loaf story, scatter gallery,
// lightbox, desktop cursor + magnetic buttons. Scroll work writes only transform/opacity in one rAF.
(() => {
  const R = document.documentElement;
  R.classList.add('js');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* ---------- lightbox (works with or without motion) ---------- */
  const lb = $('#lightbox'), lbImg = $('#lb-img');
  $$('.zoomable').forEach(b => b.addEventListener('click', () => {
    lbImg.src = b.dataset.full; lbImg.alt = b.getAttribute('aria-label').replace('Enlarge photo: ', '');
    lb.showModal();
  }));
  $('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

  const heroIn = () => $$('.hero .lines, .hero .reveal').forEach(e => e.classList.add('in'));
  const reveals = $$('.lines, .reveal');
  if (RM || !('IntersectionObserver' in window)) { reveals.forEach(e => e.classList.add('in')); R.classList.remove('pre'); return; }

  /* ---------- intro: only the first visit in this tab session ---------- */
  let seen = R.classList.contains('seen');
  if (!seen) {
    try { sessionStorage.setItem('fw-intro', '1'); } catch (e) {}
    setTimeout(() => {
      R.classList.add('go');
      setTimeout(heroIn, 420);
      setTimeout(() => R.classList.remove('pre', 'go'), 1100);
    }, 1500);
  } else { R.classList.remove('pre'); heroIn(); }

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || e.target.closest('.hero')) return;
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  reveals.forEach(e => io.observe(e));

  /* ---------- scroll scenes ---------- */
  const bar = $('.progress i'), nav = $('.nav'), heroImg = $('.hero-img img');
  const loaf = $('.loaf'), clockEl = $('.clock-h'), loafBar = $('.loaf-bar i'), stages = $$('.stage'), lps = $$('.lp');
  const sc = $('.scatter'), title = $('.scatter-title'), sps = $$('.sp');
  // final spot of each photo: [x of vw, y of vh, rotate deg, scale]; start is a messy stack on the title
  const SPOT_D = [[-.33, -.2, -6, 1], [.33, -.22, 5, 1], [-.3, .24, 4, .9], [.32, .22, -5, .95], [0, .36, 2, .62]];
  const SPOT_M = [[-.25, -.29, -6, 1], [.25, -.31, 5, 1], [-.26, .29, 4, 1], [.27, .27, -5, 1], [0, .33, -2, .9]];
  const START = [-9, 7, -3, 10, -1];
  let M = {}, lastHour = -1, lastStage = 0, queued = false;

  const measure = () => {
    const y = scrollY, vw = innerWidth, vh = innerHeight;
    const box = el => { const r = el.getBoundingClientRect(); return { top: r.top + y, h: el.offsetHeight }; };
    const spots = (vw < 640 ? SPOT_M : SPOT_D).map(([x, yy, r, s]) => [x * vw, yy * vh, r, s]);
    M = { vh, max: document.documentElement.scrollHeight - vh, loaf: box(loaf), sc: box(sc), spots };
    frame();
  };

  const frame = () => {
    queued = false;
    const y = scrollY, vh = M.vh;
    bar.style.transform = `scaleX(${clamp(y / M.max)})`;
    nav.classList.toggle('scrolled', y > 8);
    if (y < vh * 1.3) heroImg.style.transform = `translate3d(0,${y * .07}px,0) scale(${1.08 - clamp(y / vh) * .08})`;

    // loaf: 0 → 48 hours while pinned
    const lt = y - M.loaf.top, lh = M.loaf.h - vh;
    if (lt > -vh && lt < lh + vh) {
      const p = clamp(lt / lh);
      const hour = Math.round(p * 48);
      if (hour !== lastHour) { clockEl.textContent = String(hour).padStart(2, '0'); lastHour = hour; }
      loafBar.style.transform = `scaleX(${p})`;
      const st = p < .34 ? 0 : p < .67 ? 1 : 2;
      if (st !== lastStage) { stages[lastStage].classList.remove('on'); stages[st].classList.add('on'); lastStage = st; }
      lps.forEach((el, i) => {
        const inP = i ? ease(clamp((p - i * .33 + .06) / .2)) : 1;
        const next = i < 2 ? ease(clamp((p - (i + 1) * .33 + .06) / .2)) : 0;
        el.style.opacity = inP;
        el.style.transform = `translate3d(0,${(1 - inP) * 22}%,0) scale(${(1.1 - .1 * inP) * (1 - .07 * next)})`;
      });
    }

    // scatter: stacked pile spreads out to reveal the title
    const st2 = y - M.sc.top, sh = M.sc.h - vh;
    if (st2 > -vh && st2 < sh + vh) {
      const e = ease(clamp(st2 / (sh * .8)));
      sps.forEach((el, i) => {
        const [x, yy, r, s] = M.spots[i];
        el.style.transform = `translate3d(${x * e}px,${yy * e + (1 - e) * (i - 2) * 6}px,0) rotate(${START[i] * (1 - e) + r * e}deg) scale(${.86 + (s - .86) * e})`;
      });
      title.style.transform = `scale(${.9 + .1 * e})`;
    }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(measure));
  addEventListener('load', measure);
  measure();

  /* ---------- desktop only: cursor + magnetic buttons ---------- */
  if (!FINE) return;
  const cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring');
  let mx = -100, my = -100, rx = -100, ry = -100, running = false;
  const loop = () => {
    rx += (mx - rx) * .2; ry += (my - ry) * .2;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    if (Math.abs(mx - rx) + Math.abs(my - ry) > .3) requestAnimationFrame(loop); else running = false;
  };
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
    cur.classList.remove('hide');
    if (!running) { running = true; requestAnimationFrame(loop); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.add('hide'));
  $$('.zoomable').forEach(el => {
    el.addEventListener('pointerenter', () => cur.classList.add('big'));
    el.addEventListener('pointerleave', () => cur.classList.remove('big'));
  });
  $$('.btn, .chip').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transition = 'background-color .3s, transform .2s';
      b.style.transform = `translate3d(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px,0)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transition = 'background-color .3s, transform .7s cubic-bezier(.16,1,.3,1)'; b.style.transform = ''; });
  });
})();
