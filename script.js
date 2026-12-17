const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

root.classList.add('js');
document.querySelector('#year').textContent = new Date().getFullYear();

/* ---------- Clock: New York time, like the corner of a terminal ---------- */
const clock = document.getElementById('clock');
const clockFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
function tickClock() { clock.textContent = clockFmt.format(new Date()); }
tickClock();
setInterval(tickClock, 1000);

/* ---------- Ticker tape: a second copy makes the loop seamless ---------- */
const tapeList = document.querySelector('.tape-list');
const tapeCopy = tapeList.cloneNode(true);
tapeCopy.setAttribute('aria-hidden', 'true');
tapeList.after(tapeCopy);

/* ---------- Experience rows open and close ---------- */
const rows = [...document.querySelectorAll('.row')];
const expandAll = document.querySelector('.expand-all');
function setRow(row, open) {
  row.classList.toggle('open', open);
  row.querySelector('.row-main').setAttribute('aria-expanded', String(open));
}
function syncExpandAll() {
  const all = rows.every((r) => r.classList.contains('open'));
  expandAll.textContent = all ? 'Close all' : 'Open all';
  expandAll.setAttribute('aria-pressed', String(all));
}
rows.forEach((row) => row.querySelector('.row-main').addEventListener('click', () => {
  setRow(row, !row.classList.contains('open'));
  syncExpandAll();
}));
expandAll.addEventListener('click', () => {
  const open = !rows.every((r) => r.classList.contains('open'));
  rows.forEach((r) => setRow(r, open));
  syncExpandAll();
});

/* ---------- GP: cumulative milestones, drawn from the dated items on this page ---------- */
const MILESTONES = [
  [2022.6, '2022', 'FBLA region leadership begins'],
  [2023.5, '2023', 'Founds Catalyst Business Advising Service'],
  [2024.4, '2024', 'Lead researcher, AI and ML at Northeastern'],
  [2024.6, '2024', 'Finance and operations intern, Baymont'],
  [2025.5, '2025', 'FBLA National Champion'],
  [2026.3, '2026', 'Selected for SIG Discovery Program'],
  [2026.45, 'Jun 2026', 'Valedictorian, Garnet Valley'],
  [2026.6, 'Aug 2026', 'Starts at Carnegie Mellon'],
  [2026.7, 'Sep 2026', 'MSCF: Most Active Trader, 1st of 170+'],
  [2026.78, 'Oct 2026', 'IFS trade pitch, 1st place'],
  [2026.8, 'Oct 2026', 'BSCF x Barclays hedging, 3rd of 16'],
  [2026.86, 'Nov 2026', 'Co-founds Burd Capital'],
  [2026.88, 'Nov 2026', 'Open Quant Sprint 01 replication'],
  [2026.93, 'Dec 2026', 'Alpha research intern, Vineyard Capital'],
  [2026.95, 'Dec 2026', 'Grant-funded intern, FireWallet (YC F26)'],
];
(function drawChart() {
  const svg = document.getElementById('gp');
  const read = document.getElementById('gp-read');
  const NS = 'http://www.w3.org/2000/svg';
  const W = 560, H = 250, L = 30, R = 12, T = 12, B = 24;
  const x0 = 2022, x1 = 2027, yMax = Math.ceil((MILESTONES.length + 1) / 5) * 5;
  const sx = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
  const sy = (v) => T + (1 - v / yMax) * (H - T - B);
  const el = (tag, attrs, parent = svg) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); parent.appendChild(n); return n; };

  for (let v = 0; v <= yMax; v += 5) {
    el('line', { class: 'grid', x1: L, x2: W - R, y1: sy(v), y2: sy(v) });
    el('text', { class: 'axis', x: L - 6, y: sy(v) + 4, 'text-anchor': 'end' }).textContent = v;
  }
  for (let y = x0; y <= x1; y += 1) {
    el('line', { class: 'grid', x1: sx(y), x2: sx(y), y1: T, y2: H - B });
    if (y < x1) el('text', { class: 'axis', x: sx(y + 0.5), y: H - 6, 'text-anchor': 'middle' }).textContent = y;
  }

  // Step line: flat until each milestone, then up by one
  let d = `M${sx(x0)} ${sy(0)}`;
  MILESTONES.forEach(([t], i) => { d += ` H${sx(t)} V${sy(i + 1)}`; });
  const now = Math.min(x1, 2026 + (new Date().getMonth() + 1) / 12);
  d += ` H${sx(Math.max(now, MILESTONES.at(-1)[0]))}`;
  el('path', { class: 'area', d: `${d} V${sy(0)} Z` });
  el('path', { class: 'line', d });
  const cross = el('line', { class: 'cross', y1: T, y2: H - B, x1: -10, x2: -10 });
  const pts = MILESTONES.map(([t], i) => el('circle', { class: 'pt', cx: sx(t), cy: sy(i + 1), r: 3 }));

  document.getElementById('gp-last').textContent = MILESTONES.length;
  svg.setAttribute('aria-label', `Step chart of positions and awards, from 1 in 2022 to ${MILESTONES.length} by late 2026`);

  function show(i) {
    pts.forEach((p, j) => p.classList.toggle('on', j === i));
    if (i < 0) { cross.setAttribute('x1', -10); cross.setAttribute('x2', -10); read.textContent = 'Hover the chart to read a milestone'; return; }
    const [t, when, label] = MILESTONES[i];
    cross.setAttribute('x1', sx(t)); cross.setAttribute('x2', sx(t));
    read.textContent = `${when} · ${label} · total ${i + 1}`;
  }
  const hit = el('rect', { class: 'hit', x: L, y: T, width: W - L - R, height: H - T - B });
  hit.addEventListener('pointermove', (e) => {
    const box = svg.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    MILESTONES.forEach(([t], i) => { if (Math.abs(sx(t) - px) < Math.abs(sx(MILESTONES[best][0]) - px)) best = i; });
    show(best);
  });
  hit.addEventListener('pointerleave', () => show(-1));
})();

/* ---------- F1: the 3D lap of Silverstone still opens over the page on request ---------- */
const introTemplate = document.getElementById('intro');
introTemplate.remove();
let introEl = null; let introRun = 0;
function startIntro() {
  if (introEl) return;
  introRun += 1;
  introEl = introTemplate.cloneNode(true);
  document.body.prepend(introEl);
  root.classList.add('intro-on');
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
}
window.addEventListener('lap:finish', endIntro);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && introEl) endIntro(); });
document.querySelectorAll('[data-drive]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); startIntro(); }));
if (root.classList.contains('intro-on')) startIntro();

/* ---------- Command line: type a function, press Enter ---------- */
const cmdForm = document.getElementById('cmd');
const cmdIn = document.getElementById('cmd-in');
const cmdOut = document.getElementById('cmd-out');
const RESUME = 'assets/Darsh_Singhvi_Resume.pdf';
const COMMANDS = {
  DES: '#des', PROFILE: '#des', 1: '#des',
  EXP: '#experience', EXPERIENCE: '#experience', PORT: '#experience', 2: '#experience',
  EDU: '#education', EDUCATION: '#education', 3: '#education',
  AWD: '#awards', AWARDS: '#awards', RANK: '#awards', 4: '#awards',
  SKL: '#skills', SKILLS: '#skills', 5: '#skills',
  NEWS: '#news', N: '#news', TOP: '#news', 6: '#news',
  MSG: '#contact', CONTACT: '#contact', EMAIL: '#contact', 7: '#contact',
  GP: '.p-gp', CHART: '.p-gp',
};
function say(html, err = false) { cmdOut.innerHTML = html; cmdOut.classList.toggle('err', err); }
function go(selector) {
  const target = document.querySelector(selector);
  if (!target) return;
  target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  target.classList.remove('flash'); void target.offsetWidth; target.classList.add('flash');
  if (selector.startsWith('#')) history.replaceState(null, '', selector);
}
cmdForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const raw = cmdIn.value.trim().toUpperCase().replace(/\s*<?GO>?$/, '').replace(/^DSINGHVI( US)?( EQUITY)?\s*/, '');
  cmdIn.value = '';
  if (!raw) { go('#des'); say('<b>DES</b> Profile'); return; }
  if (raw === 'HELP' || raw === '?') { say('<b>DES EXP EDU AWD SKL NEWS MSG GP RES F1</b>'); return; }
  if (raw === 'RES' || raw === 'RESUME' || raw === '8') { window.open(RESUME, '_blank', 'noopener'); say('<b>RES</b> Resume opened'); return; }
  if (raw === 'F1' || raw === 'LAP' || raw === '9') { say('<b>F1</b> Lights out'); startIntro(); return; }
  if (COMMANDS[raw]) { go(COMMANDS[raw]); say(`<b>${raw}</b> loaded`); return; }
  say(`Unknown function: ${raw.replace(/[<>&]/g, '')}. Try HELP`, true);
});
// As on a terminal, typing anywhere goes to the command line
window.addEventListener('keydown', (e) => {
  if (introEl || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || !/[a-z0-9?]/i.test(e.key)) return;
  const t = e.target;
  if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t.isContentEditable) return;
  cmdIn.focus();
});

/* ---------- Highlight the function for the panel in view ---------- */
const fnLinks = [...document.querySelectorAll('.fnbar a[href^="#"]')];
const watched = fnLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    fnLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`));
  });
}, { rootMargin: '-30% 0px -60% 0px' });
watched.forEach((s) => spy.observe(s));
