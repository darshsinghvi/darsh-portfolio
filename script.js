const root = document.documentElement;
root.classList.add('js');

/* ---------- Screens: one function page at a time, picked by the URL hash ---------- */
const VIEWS = { BIO: 1, TOP: 2, GP: 3, IB: 4, HELP: 6 };
const PLACEHOLDER = { BIO: 'BIO DARSH SINGHVI', TOP: 'TOP', GP: 'GP DARSH SINGHVI', IB: 'IB DARSH SINGHVI', HELP: 'HELP' };
const views = [...document.querySelectorAll('.view')];
const tabs = [...document.querySelectorAll('.tabs a[data-fn]')];
const screen = document.getElementById('screen');
const cmdTag = document.getElementById('cmd-tag');
const cmdIn = document.getElementById('cmd-in');
const cmdMsg = document.getElementById('cmd-msg');

function show(fn, focus = false) {
  if (!VIEWS[fn]) fn = 'BIO';
  views.forEach((v) => { v.hidden = v.dataset.view !== fn; });
  tabs.forEach((t) => (t.dataset.fn === fn ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current')));
  cmdTag.textContent = `${VIEWS[fn]} <${fn}>`;
  cmdIn.placeholder = PLACEHOLDER[fn];
  document.title = fn === 'BIO' ? 'Darsh Singhvi' : `${fn} · Darsh Singhvi`;
  window.scrollTo(0, 0);
  if (focus) screen.focus({ preventScroll: true });
}
function fromHash() { show(location.hash.slice(1).toUpperCase()); }
window.addEventListener('hashchange', () => { fromHash(); screen.focus({ preventScroll: true }); });
fromHash();

/* ---------- Rows open to show detail ---------- */
document.querySelectorAll('.x').forEach((x) => {
  const btn = x.querySelector('.x-main');
  btn.addEventListener('click', () => {
    const open = !x.classList.contains('open');
    x.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  });
});

/* ---------- F1: the 3D lap of Silverstone opens over the page ---------- */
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

/* ---------- Command line ---------- */
const RESUME = 'assets/Darsh_Singhvi_Resume.pdf';
const ALIASES = { 1: 'BIO', 2: 'TOP', 3: 'GP', 4: 'IB', 6: 'HELP', NEWS: 'TOP', N: 'TOP', MSG: 'IB', CONTACT: 'IB', CHART: 'GP', '?': 'HELP', DES: 'BIO', EXP: 'BIO' };
function say(text, err = false) { cmdMsg.textContent = text; cmdMsg.classList.toggle('err', err); }
document.getElementById('cmd').addEventListener('submit', (e) => {
  e.preventDefault();
  let raw = cmdIn.value.trim().toUpperCase().replace(/\s*<?GO>?$/, '').replace(/\s+DARSH( SINGHVI)?$/, '');
  cmdIn.value = '';
  if (!raw) return;
  if (['RES', 'RESUME', '97'].includes(raw)) { window.open(RESUME, '_blank', 'noopener'); say('Resume opened'); return; }
  if (['F1', 'LAP', '5', '98'].includes(raw)) { say(''); startIntro(); return; }
  if (raw === '96') raw = 'HELP';
  const fn = ALIASES[raw] || raw;
  if (VIEWS[fn]) { say(''); if (location.hash.slice(1).toUpperCase() === fn) show(fn, true); else location.hash = fn.toLowerCase(); return; }
  say(`Unknown function ${raw.slice(0, 12)}. Try HELP`, true);
});
// As on a terminal, typing anywhere goes to the command line
window.addEventListener('keydown', (e) => {
  if (introEl || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || !/[a-z0-9?]/i.test(e.key)) return;
  const t = e.target;
  if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t.isContentEditable) return;
  cmdIn.focus();
});

/* ---------- IB: compose a message, then hand it to the visitor's email app ---------- */
document.getElementById('ib-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const msg = document.getElementById('ib-msg').value.trim();
  const name = document.getElementById('ib-name').value.trim();
  if (!msg) return;
  const subject = name ? `Message from ${name} via your site` : 'Message via your site';
  location.href = `mailto:contact.darshsinghvi@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
});

/* ---------- GP: cumulative milestones, drawn from the dated items on this site ---------- */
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
  const W = 760, H = 300, L = 30, R = 12, T = 12, B = 24;
  const x0 = 2022, x1 = 2027, yMax = Math.ceil((MILESTONES.length + 1) / 5) * 5;
  const sx = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
  const sy = (v) => T + (1 - v / yMax) * (H - T - B);
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); svg.appendChild(n); return n; };

  for (let v = 0; v <= yMax; v += 5) {
    el('line', { class: 'grid', x1: L, x2: W - R, y1: sy(v), y2: sy(v) });
    el('text', { class: 'axis', x: L - 6, y: sy(v) + 4, 'text-anchor': 'end' }).textContent = v;
  }
  for (let y = x0; y <= x1; y += 1) {
    el('line', { class: 'grid', x1: sx(y), x2: sx(y), y1: T, y2: H - B });
    if (y < x1) el('text', { class: 'axis', x: sx(y + 0.5), y: H - 6, 'text-anchor': 'middle' }).textContent = y;
  }
  let d = `M${sx(x0)} ${sy(0)}`;
  MILESTONES.forEach(([t], i) => { d += ` H${sx(t)} V${sy(i + 1)}`; });
  d += ` H${sx(x1)}`;
  el('path', { class: 'area', d: `${d} V${sy(0)} Z` });
  el('path', { class: 'line', d });
  const cross = el('line', { class: 'cross', y1: T, y2: H - B, x1: -10, x2: -10 });
  const pts = MILESTONES.map(([t], i) => el('circle', { class: 'pt', cx: sx(t), cy: sy(i + 1), r: 3.5 }));
  document.getElementById('gp-last').textContent = MILESTONES.length;
  svg.setAttribute('aria-label', `Step chart of positions and awards, from 1 in 2022 to ${MILESTONES.length} by late 2026`);

  function pick(i) {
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
    pick(best);
  });
  hit.addEventListener('pointerleave', () => pick(-1));
})();
