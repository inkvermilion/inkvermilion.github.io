/* Zio Song: portfolio interactions.
   Every page works as plain HTML; this file adds the motion, the sketchbook
   carousel, the full-screen viewer and the page change. */
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wide = matchMedia('(min-width:761px)');
const clamp = v => Math.max(0, Math.min(1, v));
let bin;            // aborts one page's listeners when the next page arrives
let watchers = [];

/* ---------- Letters ---------- */
function split(root) {
  root.querySelectorAll('.split').forEach(s => {
    const label = s.closest('[aria-label]') ? '' : s.textContent;
    s.innerHTML = [...s.textContent].map((c, i) => `<i aria-hidden="true" style="--i:${i}">${c}</i>`).join('');
    if (label) { const t = document.createElement('span'); t.textContent = label; t.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; s.append(t); }
  });
}

/* ---------- Big words always fit the screen, whatever text size the phone uses ---------- */
function fit(root, sig) {
  const jobs = [[root.querySelector('.hero h1'), .93], [root.querySelector('.mail'), .93]].filter(j => j[0]);
  const run = () => jobs.forEach(([el, share]) => {
    el.style.fontSize = '';
    if (wide.matches) return;
    for (let n = 0; n < 3; n++) {
      const w = Math.max(...[...el.querySelectorAll('.split')].map(s => s.offsetWidth)), room = root.clientWidth * share;
      if (w <= room) break;
      el.style.fontSize = parseFloat(el.style.fontSize || getComputedStyle(el).fontSize) * room / w * .99 + 'px';
    }
  });
  run(); document.fonts.ready.then(() => { if (!sig.aborted) run(); });
  let w0 = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w0) { w0 = innerWidth; run(); } }, {signal: sig});
}

/* ---------- Hero air: petals drift, the pointer drags a wet brush ---------- */
function air(cv, sig) {
  const hero = cv.parentElement, g = cv.getContext('2d');
  let W, H, on = true, last = 0, wind = 0, trail = [];
  const size = () => { const d = Math.min(devicePixelRatio, 2); W = hero.clientWidth; H = hero.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  size();
  const born = (p, top) => Object.assign(p, {x: W * (.35 + Math.random() * .8), y: top ? -20 : Math.random() * H, r: 4 + Math.random() * 6, v: 16 + Math.random() * 26, a: Math.random() * 6.3, w: .5 + Math.random() * 1.4, f: Math.random() * 6.3, px: 0, py: 0});
  const petals = Array.from({length: W < 761 ? 12 : 24}, () => born({}, false));
  addEventListener('resize', size, {signal: sig});
  hero.addEventListener('pointermove', e => {
    const b = hero.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, o = trail[trail.length - 1];
    hero.style.setProperty('--mx', (x / W - .5).toFixed(3)); hero.style.setProperty('--my', (y / H - .5).toFixed(3));
    if (e.pointerType !== 'mouse') return;
    const s = o ? Math.hypot(x - o.x, y - o.y) : 0;
    if (o) wind += (x - o.x) * .02;
    trail.push({x, y, w: Math.max(1.5, 15 - s * .22), t: performance.now()});
    for (const p of petals) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) + 1; if (d < 130) { p.px += dx / d * s * 1.6; p.py += dy / d * s * 1.6; } }
  }, {signal: sig});
  const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = 0; requestAnimationFrame(tick); } });
  io.observe(hero); watchers.push(io);
  function tick(t) {
    if (!on || sig.aborted) return;
    const dt = Math.min(.05, last ? (t - last) / 1000 : 0); last = t;
    g.clearRect(0, 0, W, H);
    trail = trail.filter(q => t - q.t < 900);
    g.lineCap = 'round'; g.strokeStyle = '#000';
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i], k = clamp(1 - (t - b.t) / 900);
      g.globalAlpha = .85 * k; g.lineWidth = b.w * (.35 + .65 * k);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    wind *= .96;
    for (const p of petals) {
      p.f += dt * p.w; p.a += dt * p.w * .8; p.px *= .94; p.py *= .94;
      p.x += (Math.sin(p.f) * 18 - 14 + wind * 26 + p.px) * dt; p.y += (p.v + p.py) * dt;
      if (p.y > H + 20 || p.x < -30) born(p, true);
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, .45 + .4 * Math.abs(Math.sin(p.f)));
      g.globalAlpha = .8; g.fillStyle = '#dd4a4a';
      g.beginPath(); g.moveTo(0, p.r); g.bezierCurveTo(-p.r * 1.3, 0, -p.r * .7, -p.r, 0, -p.r * .55); g.bezierCurveTo(p.r * .7, -p.r, p.r * 1.3, 0, 0, p.r); g.fill();
      g.restore();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* ---------- Scroll-driven scenes on the home page ---------- */
function scenes(root, sig) {
  const hero = root.querySelector('.hero'), film = root.querySelector('.film'), slide = root.querySelector('.slide'),
        strip = $('strip'), pile = $('pile'), photo = root.querySelector('.photo');
  let queued = false, travel = 0;
  function measure() {
    const pin = wide.matches && innerHeight > 520;
    slide.classList.toggle('pinned', pin); slide.style.height = ''; strip.style.transform = '';
    if (pin) { travel = Math.max(0, strip.scrollWidth - innerWidth); slide.style.height = travel + innerHeight + 'px'; }
    frame();
  }
  function frame() {
    queued = false;
    const vh = innerHeight, top = e => e.getBoundingClientRect().top;
    if (scrollY < vh * 1.3) hero.style.setProperty('--s', clamp(scrollY / hero.offsetHeight).toFixed(4));
    film.style.setProperty('--g', clamp((vh * .55 - top(film)) / (vh * 1.05)).toFixed(4));
    pile.style.setProperty('--g', clamp((vh * .95 - top(pile)) / (vh * .75)).toFixed(4));
    photo.style.setProperty('--g', clamp((vh - top(photo)) / (vh * .9)).toFixed(4));
    if (slide.classList.contains('pinned')) strip.style.transform = `translate3d(${-clamp(-top(slide) / (travel || 1)) * travel}px,0,0)`;
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(frame); } }, {passive: true, signal: sig});
  addEventListener('resize', measure, {signal: sig});
  // keyboard users: bring a focused drawing into view while the wall is pinned
  strip.addEventListener('focusin', e => {
    if (!slide.classList.contains('pinned') || !e.target.matches(':focus-visible')) return;
    slide.querySelector('.pin').scrollLeft = 0;
    const x = Math.min(travel, Math.max(0, e.target.closest('.art').offsetLeft - innerWidth * .2));
    scrollTo({top: slide.offsetTop + x, behavior: 'instant'});
  }, {signal: sig});
  measure();
}

/* ---------- Sketchbook carousel: arrows, dots, click left/right, swipe, keys ---------- */
function carousel(sig) {
  const box = $('pages'), pages = [...box.children], dots = $('dots');
  let at = 0;
  dots.innerHTML = pages.map((_, i) => `<button type="button" aria-label="Go to page ${i + 1}"></button>`).join('');
  const mark = i => { at = i; pages.forEach((p, j) => p.classList.toggle('now', j === i)); [...dots.children].forEach((d, j) => j === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')); };
  const go = i => { i = (i + pages.length) % pages.length; box.scrollTo({left: i * box.clientWidth, behavior: calm ? 'instant' : 'smooth'}); mark(i); };
  const settle = () => mark(Math.round(box.scrollLeft / box.clientWidth));
  let timer;
  box.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(settle, 90); }, {passive: true, signal: sig});
  [...dots.children].forEach((d, i) => d.onclick = () => go(i));
  $('cprev').onclick = $('zprev').onclick = () => go(at - 1);
  $('cnext').onclick = $('znext').onclick = () => go(at + 1);
  let x0 = null;   // the click zones sit above the scroller, so swipes are read here
  $('carousel').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive: true, signal: sig});
  $('carousel').addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) go(at + (d < 0 ? 1 : -1)); }, {passive: true, signal: sig});
  addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); } }, {signal: sig});
  addEventListener('resize', () => box.scrollTo({left: at * box.clientWidth, behavior: 'instant'}), {signal: sig});
  mark(0);
}

/* ---------- Full-screen viewer ---------- */
let art = [], cur = 0;
function show(i, dir = 0) {
  cur = (i + art.length) % art.length;
  const f = art[cur], im = f.querySelector('img'), v = $('vimg');
  v.src = im.src; v.alt = im.alt;
  $('vcap').textContent = f.querySelector('b').textContent + '. ' + f.querySelector('span').textContent;
  v.style.setProperty('--dir', dir); v.classList.remove('swap'); void v.offsetWidth; if (dir) v.classList.add('swap');
}
// The drawing itself grows into the viewer and shrinks back to its place
function morph(from, to, change) {
  if (calm || !document.startViewTransition) { change(); return; }
  from.style.viewTransitionName = 'art';
  const t = document.startViewTransition(async () => { from.style.viewTransitionName = ''; change(); to.style.viewTransitionName = 'art'; try { await to.decode(); } catch {} });
  t.finished.finally(() => { to.style.viewTransitionName = ''; });
}
$('vprev').onclick = () => show(cur - 1, -1);
$('vnext').onclick = () => show(cur + 1, 1);
const shut = () => morph($('vimg'), art[cur].querySelector('img'), () => $('viewer').close());
$('vclose').onclick = shut;
$('viewer').addEventListener('cancel', e => { e.preventDefault(); shut(); });
$('viewer').addEventListener('click', e => { if (e.target === $('viewer')) shut(); });
$('viewer').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1, -1); if (e.key === 'ArrowRight') show(cur + 1, 1); });
let vx = 0;
$('viewer').addEventListener('touchstart', e => { vx = e.touches[0].clientX; }, {passive: true});
$('viewer').addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - vx; if (Math.abs(d) > 40) show(cur + (d < 0 ? 1 : -1), d < 0 ? 1 : -1); }, {passive: true});

/* ---------- Start whichever page is showing ---------- */
function start() {
  const root = $('page');
  bin = new AbortController(); watchers = [];
  const sig = bin.signal;
  split(root);
  fit(root, sig);
  const watch = (els, opt, fn) => { const io = new IntersectionObserver(es => es.forEach(e => fn(e, io)), opt); els.forEach(e => io.observe(e)); watchers.push(io); };
  watch(root.querySelectorAll('.split'), {threshold: .2}, (e, io) => { if (e.isIntersecting) { e.target.classList.add('go'); io.unobserve(e.target); } });

  art = [...root.querySelectorAll('.art')];
  art.forEach((f, i) => f.querySelector('button').onclick = () => morph(f.querySelector('img'), $('vimg'), () => { show(i); $('viewer').showModal(); }));
  if (!calm) {
    const wall = root.querySelectorAll('.wall .art');
    wall.forEach(f => f.classList.add('brush'));
    watch(wall, {threshold: .12}, (e, io) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }

  // Clips loop silently on screen; pressing one restarts it with controls and sound
  watch(root.querySelectorAll('video'), {threshold: .25}, ({target: v, isIntersecting: on}) => {
    if (v.controls) { if (!on) v.pause(); } else if (on && !calm) v.play().catch(() => {}); else v.pause();
  });
  root.querySelectorAll('.clip button').forEach(b => b.onclick = () => {
    const c = b.parentElement, v = c.querySelector('video');
    root.querySelectorAll('.clip.on video').forEach(o => o.pause());
    c.classList.add('on'); v.controls = true; v.loop = false; v.muted = false; v.currentTime = 0; v.play().catch(() => {}); v.focus();
  });

  const track = $('track');
  if (track && !calm) for (let i = 0; i < 3; i++) { const c = track.firstElementChild.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.append(c); }
  if ($('air') && !calm) air($('air'), sig);
  if ($('strip') && !calm) scenes(root, sig);
  if ($('carousel')) carousel(sig);
}

/* ---------- Page change: fetch the next page under a sheet of red ---------- */
let busy = false;
const file = u => u.pathname.split('/').pop() || 'index.html';
let here = $('page').classList.contains('home') ? 'index.html' : file(location);
const wait = ms => new Promise(r => setTimeout(r, ms));
function land(hash) {
  const el = hash && document.getElementById(hash.slice(1));
  if (el) el.scrollIntoView({behavior: 'instant'}); else scrollTo({top: 0, behavior: 'instant'});
}
async function visit(url, push) {
  if (busy) return; busy = true;
  const w = $('wipe');
  try {
    const got = fetch(file(url)).then(r => { if (!r.ok) throw 0; return r.text(); });
    if (!calm) { w.className = 'wipe in'; }
    const [html] = await Promise.all([got, wait(calm ? 0 : 520)]);
    const doc = new DOMParser().parseFromString(html, 'text/html'), next = doc.getElementById('page');
    if (!next) throw 0;
    bin.abort(); watchers.forEach(o => o.disconnect());
    $('page').replaceWith(document.adoptNode(next)); document.title = doc.title; here = file(url);
    if (push) try { history.pushState({}, '', here + url.hash); } catch {}
    start(); land(url.hash);
    if (!calm) { w.className = 'wipe out'; await wait(720); w.className = 'wipe'; }
  } catch { w.className = 'wipe'; location.href = url.href; }
  busy = false;
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target || !/^(index|animation|original-art|sketchbook)\.html/.test(a.getAttribute('href'))) return;
  const url = new URL(a.href);
  e.preventDefault();
  if (file(url) !== here) return visit(url, true);
  const el = url.hash ? document.getElementById(url.hash.slice(1)) : null;
  el ? el.scrollIntoView() : scrollTo({top: 0});
});
if (location.protocol.startsWith('http')) addEventListener('popstate', () => { if (file(location) !== here) visit(new URL(location.href), false); });
document.addEventListener('pointerover', e => { const b = e.target.closest?.('.btn'); if (!b || b.contains(e.relatedTarget)) return; const r = b.getBoundingClientRect(); b.style.setProperty('--x', e.clientX - r.left + 'px'); b.style.setProperty('--y', e.clientY - r.top + 'px'); });

start();
}
