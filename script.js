const body = document.body;
const root = document.documentElement;
const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('.site-nav');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

root.classList.add('js');
document.querySelector('#year').textContent = new Date().getFullYear();

/* ---------- Menu ---------- */
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  nav.classList.remove('open');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!open));
  nav.classList.toggle('open', !open);
});
nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));

/* ---------- Start lights: one column every 0.4s, then out after a random hold ---------- */
const pods = [...document.querySelectorAll('.gantry .pod')];
const statusText = document.querySelector('.status-text');
let started = false;
const timers = [];

function lightsOut() {
  if (started) return;
  started = true;
  timers.forEach(clearTimeout);
  pods.forEach((pod) => pod.classList.remove('on'));
  statusText.textContent = 'Lights out and away we go';
  body.classList.remove('is-starting');
  body.classList.add('is-go');
  window.dispatchEvent(new Event('lights:out'));
  countStats();
}

function startLights() {
  if (reducedMotion) { lightsOut(); return; }
  statusText.textContent = 'Formation lap';
  pods.forEach((pod, i) => {
    timers.push(setTimeout(() => {
      pod.classList.add('on');
      statusText.textContent = `Lights ${i + 1} / 5`;
    }, 500 + i * 400));
  });
  timers.push(setTimeout(lightsOut, 500 + 4 * 400 + 500 + Math.random() * 1000));
  ['wheel', 'touchstart', 'keydown'].forEach((type) => window.addEventListener(type, lightsOut, { once: true, passive: true }));
}

/* ---------- Stats count up once the lights go out ---------- */
function countStats() {
  document.querySelectorAll('.stats dd[data-count]').forEach((dd, i) => {
    const target = Number(dd.dataset.count);
    if (reducedMotion) { dd.textContent = target; return; }
    const t0 = performance.now() + 500 + i * 90;
    const dur = 900;
    dd.textContent = '0';
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - t0) / dur));
      dd.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* ---------- Drive a lap: a 3D lap of Silverstone that opens over the page on request ---------- */
const introTemplate = document.getElementById('intro');
introTemplate.remove();
let introEl = null; let introRun = 0;
function startIntro() {
  if (introEl) return;
  introRun += 1;
  introEl = introTemplate.cloneNode(true);
  document.body.prepend(introEl);
  root.classList.add('intro-on');
  window.dispatchEvent(new Event('lap:start'));
  const skipBtn = introEl.querySelector('.i-skip');
  skipBtn.addEventListener('click', endIntro);
  skipBtn.focus({ preventScroll: true });
  // A fresh module per run, so each lap starts from the grid
  import(`./lap/intro.js?v=6&run=${introRun}`).catch(endIntro);
}
function endIntro() {
  if (!introEl) return;
  const el = introEl; introEl = null;
  window.dispatchEvent(new Event('lap:end'));
  el.classList.add('out');
  setTimeout(() => { el.remove(); if (!introEl) root.classList.remove('intro-on'); }, 700);
  lightsOut();
}
window.addEventListener('lap:finish', endIntro);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && introEl) endIntro(); });
document.querySelectorAll('[data-drive]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); closeMenu(); startIntro(); }));
queueMicrotask(startLights);
if (root.classList.contains('intro-on')) startIntro();

/* ---------- Classification rows open and close ---------- */
const rows = [...document.querySelectorAll('.res')];
const expandAll = document.querySelector('.expand-all');
function setRow(res, open) {
  res.classList.toggle('open', open);
  res.querySelector('.res-row').setAttribute('aria-expanded', String(open));
}
rows.forEach((res) => res.querySelector('.res-row').addEventListener('click', () => {
  setRow(res, !res.classList.contains('open'));
  syncExpandAll();
}));
function syncExpandAll() {
  const all = rows.every((r) => r.classList.contains('open'));
  expandAll.textContent = all ? 'Close all' : 'Open all';
  expandAll.setAttribute('aria-pressed', String(all));
}
expandAll.addEventListener('click', () => {
  const open = !rows.every((r) => r.classList.contains('open'));
  rows.forEach((r) => setRow(r, open));
  syncExpandAll();
});

/* ---------- Reveal: title wipes, podium rise, team radio ---------- */
const reveal = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.target.classList.contains('radio')) { e.target.classList.toggle('live', e.isIntersecting); return; }
    if (!e.isIntersecting) return;
    // Titles are fully clipped before they wipe in, so their header is what gets watched
    const wipe = e.target.querySelector('.wipe');
    (wipe || e.target).classList.add('in');
    reveal.unobserve(e.target);
  });
}, { threshold: 0.2 });
document.querySelectorAll('.sec-head, .podium, .radio').forEach((el) => reveal.observe(el));

/* ---------- Scroll: header, timing tower, active section ---------- */
const sections = [...document.querySelectorAll('main > section[data-i]')];
const hero = document.querySelector('.hero');
const tower = document.querySelector('.tower');
const towerLinks = [...document.querySelectorAll('.tower-list a')];
const towerN = document.querySelector('.tower-n');
const towerProg = document.querySelector('.tower-prog');
const towerTrack = document.querySelector('.tower-track i');
const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
let ticking = false;

function frame() {
  ticking = false;
  const y = window.scrollY;
  const vh = window.innerHeight;
  header.classList.toggle('scrolled', y > 12);
  if (y > 8) lightsOut();

  tower.classList.toggle('show', y > hero.offsetHeight * 0.6);
  const total = document.documentElement.scrollHeight - vh;
  const p = total > 0 ? Math.min(1, Math.max(0, y / total)) : 0;
  towerProg.textContent = `${Math.round(p * 100)}%`;
  towerTrack.style.transform = `scaleX(${p})`;

  let current = 0;
  sections.forEach((s) => { if (s.getBoundingClientRect().top < vh * 0.45) current = Number(s.dataset.i); });
  if (p > 0.995) current = 5;
  towerN.textContent = Math.max(1, current);
  towerLinks.forEach((a) => a.classList.toggle('active', Number(a.dataset.i) === current));
  const id = current ? sections[current - 1].id : '';
  navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
}
function requestTick() {
  if (!ticking) { ticking = true; requestAnimationFrame(frame); }
}
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', lightsOut));
window.addEventListener('scroll', requestTick, { passive: true });
window.addEventListener('resize', () => { if (window.innerWidth > 760) closeMenu(); requestTick(); });
frame();
