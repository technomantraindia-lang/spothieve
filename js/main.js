/* Spothieve: every animation and interaction. No libraries. */
const STUDIO_EMAIL = 'hello@example.com'; // <- change this to your real address

{
const root = document.documentElement;
const moving = root.classList.contains('js');       // false when the visitor prefers reduced motion
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

/* ---- header ---- */
const top = $('.top'), nav = $('.nav'), burger = $('.burger');
const menu = open => {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.style.overflow = open ? 'hidden' : '';
};
burger.onclick = () => menu(!nav.classList.contains('open'));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });
matchMedia('(min-width:981px)').addEventListener('change', () => menu(false));
let lastY = scrollY;
addEventListener('scroll', () => {
  if (Math.abs(scrollY - lastY) < 6) return;
  top.classList.toggle('up', scrollY > lastY && scrollY > 160);
  lastY = scrollY;
}, { passive: true });

/* ---- the spot swallows the page when you follow a link ---- */
if (moving) {
  const wipe = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'wipe' }));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const href = a.getAttribute('href');
    if (!/^[\w-]+\.html/.test(href)) return;
    e.preventDefault();
    const r = a.getBoundingClientRect();
    wipe.style.setProperty('--x', (e.clientX || r.left + r.width / 2) + 'px');
    wipe.style.setProperty('--y', (e.clientY || r.top + r.height / 2) + 'px');
    wipe.classList.add('go');
    setTimeout(() => { location.href = href; }, 480);
  });
  addEventListener('pageshow', () => { wipe.classList.remove('go'); menu(false); });
}

/* ---- words rise into place ---- */
for (const h of $$('[data-split]')) {
  const words = h.textContent.trim().split(/\s+/);
  h.replaceChildren(...words.flatMap((t, n) => {
    const w = document.createElement('span'), s = document.createElement('span');
    w.className = 'w'; s.style.setProperty('--n', n); s.textContent = t; w.append(s);
    return n ? [' ', w] : [w];
  }));
}
const seen = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}), { rootMargin: '0px 0px -10% 0px' });
$$('[data-r],[data-split]').forEach(e => seen.observe(e));

/* ---- scroll engine ----
   .pin gets --p, 0 to 1 while its scene is stuck.   [data-v] gets --v, 0 to 1 while it crosses the screen.
   data-steps="4" also sets data-step and marks the current .steps item. */
const pins = $$('.pin').map(el => ({ el, now: 0, track: $('.track', el), steps: +el.dataset.steps || 0 }));
const views = $$('[data-v]').map(el => ({ el, now: 0 }));
const wide = matchMedia('(min-width:821px)');
const setStep = (o, n) => {
  if (o.step === n) return;
  o.step = n; o.el.dataset.step = n;
  $$('.steps li', o.el).forEach((li, i) => li.classList.toggle('on', i === n));
};
const measure = () => pins.forEach(o => {
  if (o.track) {
    o.far = Math.max(0, o.track.scrollWidth - innerWidth);
    o.el.style.height = wide.matches ? o.far + innerHeight + 'px' : '';
    if (!wide.matches) o.track.style.translate = '';
  }
});
let running = false;
const tick = () => {
  let busy = false;
  const ease = (o, goal, name) => {
    const gap = goal - o.now;
    if (Math.abs(gap) < .0004 && o.set) return;
    o.now = o.set && Math.abs(gap) > .0004 ? o.now + gap * .16 : goal;
    o.set = true; busy = true;
    o.el.style.setProperty(name, o.now.toFixed(4));
  };
  for (const o of pins) {
    const r = o.el.getBoundingClientRect(), room = r.height - innerHeight;
    ease(o, room > 1 ? clamp(-r.top / room) : 0, '--p');
    if (o.steps) setStep(o, Math.min(o.steps - 1, Math.floor(o.now * o.steps)));
    if (o.track && wide.matches) o.track.style.translate = -o.now * o.far + 'px 0';
  }
  for (const o of views) {
    const r = o.el.getBoundingClientRect();
    ease(o, clamp((innerHeight - r.top) / (innerHeight + r.height)), '--v');
  }
  running = busy;
  if (busy) requestAnimationFrame(tick);
};
const wake = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
if (moving) {
  measure(); wake();
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { measure(); wake(); });
  addEventListener('load', () => { measure(); wake(); });
} else pins.forEach(o => o.steps && setStep(o, o.steps - 1));

/* ---- the raccoon watches the pointer, or the field being typed in ---- */
const pupils = $$('.pupil');
const look = (x, y) => pupils.forEach(p => {
  const r = p.ownerSVGElement.getBoundingClientRect();
  const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * .32), d = Math.hypot(dx, dy) || 1, m = Math.min(11, d / 22);
  p.setAttribute('transform', `translate(${dx / d * m} ${dy / d * m})`);
});
if (moving && pupils.length) {
  addEventListener('pointermove', e => look(e.clientX, e.clientY), { passive: true });
  document.addEventListener('focusin', e => { const r = e.target.getBoundingClientRect(); look(r.left + r.width / 2, r.top); });
}

/* ---- work filter ---- */
const jobs = $('.jobs');
if (jobs) $$('[data-filter]').forEach(b => b.onclick = () => {
  const f = b.dataset.filter;
  $$('[data-filter]').forEach(o => o.setAttribute('aria-pressed', o === b));
  const swap = () => {
    jobs.classList.toggle('cut', f !== 'all');
    $$('.job', jobs).forEach(j => { j.hidden = f !== 'all' && !j.dataset.kind.includes(f); j.classList.add('in'); });
  };
  moving && document.startViewTransition ? document.startViewTransition(swap) : swap();
});

/* ---- social: post formats ---- */
const FORMATS = {
  reel: ['46%', '9/16', 'Reel', 'Moving, vertical and usually watched on mute. We put the best second first and caption every word.'],
  carousel: ['62%', '4/5', 'Carousel', 'One idea spread over several swipes. Good for menus, how-tos and anything people save for later.'],
  story: ['42%', '9/16', 'Story', 'Gone in a day, so it can be looser. Polls, stock updates and behind-the-counter moments live here.'],
  post: ['70%', '1/1', 'Single post', 'One image, one message. The format to use when you have an announcement and nothing to explain.'],
};
const frame = $('.frame');
if (frame) $$('[data-fmt]').forEach(b => b.onclick = () => {
  const [w, r, name, text] = FORMATS[b.dataset.fmt];
  $$('[data-fmt]').forEach(o => o.setAttribute('aria-pressed', o === b));
  frame.style.setProperty('--fw', w); frame.style.setProperty('--fr', r);
  $('#fmt-name').textContent = name; $('#fmt-text').textContent = text;
});

/* ---- web: drag to resize ---- */
const range = $('#width');
if (range) {
  const box = $('.size .brow'), out = $('#width-out');
  const size = () => {
    box.style.setProperty('--s', range.value / 100);
    const w = $('.in2', box).clientWidth;
    out.textContent = w < 480 ? 'Phone layout: one column, big tap targets, menu tucked away.' : 'Wide layout: links appear, picture sits beside the headline, menu becomes three columns.';
  };
  range.oninput = size; addEventListener('resize', size); size();
}

/* ---- logo playground ---- */
const lab = $('#lab');
if (lab) {
  const draw = () => {
    const f = new FormData(lab), name = (f.get('name') || '').trim() || 'Your name';
    const things = $('.things'), [a, b] = f.get('colour').split(',');
    things.style.setProperty('--a', a); things.style.setProperty('--b', b);
    $$('.things use').forEach(u => u.setAttribute('href', '#m-' + f.get('mark')));
    $$('.lk span').forEach(s => { s.textContent = name; });
    const long = Math.max(6, name.length);
    $('.sign .lk').style.setProperty('--fs', `min(${clamp(620 / long, 26, 86)}px, ${clamp(84 / long, 5, 12)}vw)`);
    $('.card .lk').style.setProperty('--fs', `min(${clamp(330 / long, 17, 44)}px, ${clamp(46 / long, 3.6, 7)}vw)`);
  };
  lab.oninput = draw; lab.onsubmit = e => e.preventDefault(); draw();
}

/* ---- contact: opens the visitor's own mail app with the message written ---- */
const form = $('#hello');
if (form) {
  $$('.mail').forEach(a => { a.href = 'mailto:' + STUDIO_EMAIL; a.textContent = STUDIO_EMAIL; });
  const want = new URLSearchParams(location.search).get('for');
  $$('[name=need]', form).forEach(i => { if (i.dataset.k === want) i.checked = true; });
  form.onsubmit = e => {
    e.preventDefault();
    const f = new FormData(form), needs = f.getAll('need').join(', ') || 'Not sure yet';
    const body = `Name: ${f.get('name')}\nEmail: ${f.get('email')}\nNeeds: ${needs}\nTiming: ${f.get('when')}\n\n${f.get('about')}`;
    location.href = `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent('New project from ' + f.get('name'))}&body=${encodeURIComponent(body)}`;
    $('.msg', form).textContent = 'Your mail app should now be open with the message ready. Press send there to reach us.';
  };
}
}
