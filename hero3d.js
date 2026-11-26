// Hero garage: the race car on a turntable under studio lights.
// The garage stays dark until the start lights go out, then the lights come up on the car.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCar } from './lap/car.js?v=4';

const hero = document.querySelector('.hero');
const canvas = document.querySelector('.hero-canvas');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  canvas.remove();
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);
const target = new THREE.Vector3(0, 0.45, 0.1);

const pmrem = new THREE.PMREMGenerator(renderer);
const envMap = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
scene.environment = envMap;

/* ---------- Car on a turntable ---------- */
const turntable = new THREE.Group();
scene.add(turntable);
const { car } = buildCar(envMap);
turntable.add(car);

/* ---------- Garage floor: glossy, fading into the dark ---------- */
function radialTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, inner); grd.addColorStop(0.55, inner); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(16, 96),
  new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.38, metalness: 0.55, envMapIntensity: 0.35, transparent: true, alphaMap: radialTexture('#ffffff', '#000000') })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const shadow = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.6 }));
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.002;
shadow.receiveShadow = true;
scene.add(shadow);

// Turntable edge and a red LED ring, like a launch stage
const ring = (r, w, color, opacity) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 160), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.004; scene.add(m); return m;
};
ring(3.9, 0.025, '#ffffff', 0.16);
const led = ring(4.06, 0.05, '#ff2414', 0.0);

// Painted grid box under the car
{
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, toneMapped: false });
  const bar = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.003, z); turntable.add(m); };
  bar(2.6, 0.12, 0, 3.4); bar(0.12, 1.2, -1.24, 2.86); bar(0.12, 1.2, 1.24, 2.86);
}

/* ---------- Studio lights ---------- */
const hemi = new THREE.HemisphereLight(0xd6dcff, 0x08080a, 0.35);
scene.add(hemi);
const key = new THREE.SpotLight(0xffffff, 0, 0, 0.36, 0.7, 1.6);
key.position.set(2, 12, 3);
key.target.position.set(0, 0, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0004;
key.shadow.radius = 6;
scene.add(key, key.target);
const rim = new THREE.SpotLight(0xff2a1a, 0, 0, 0.32, 0.8, 1.4);
rim.position.set(-5, 3, -6);
rim.target.position.set(0, 0.5, 0);
scene.add(rim, rim.target);
const fill = new THREE.DirectionalLight(0xbfd0ff, 0);
fill.position.set(-6, 3, 5);
scene.add(fill);

const LIT = { key: 1000, rim: 45, fill: 0.8, exposure: 1.0, led: 0.9 };

/* ---------- Layout: car sits right of the text on wide screens, below it on narrow ones ---------- */
let W = 0; let H = 0; let narrow = false;
function resize() {
  W = hero.clientWidth; H = hero.clientHeight;
  narrow = W < 900;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  if (narrow) {
    camera.fov = 30;
    camera.setViewOffset(W, H, -W * 0.02, -H * 0.2, W, H);
  } else {
    camera.fov = 24;
    camera.setViewOffset(W, H, -W * 0.19, -H * 0.04, W, H);
  }
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

/* ---------- Reveal when the lights go out ---------- */
let litAt = null;
function reveal() { if (litAt === null) litAt = performance.now(); }
window.addEventListener('lights:out', reveal);
if (document.body.classList.contains('is-go')) reveal();

/* ---------- Drag to spin, with a little inertia ---------- */
let spin = 0; let vel = 0; let dragging = false; let lastX = 0; let lastT = 0;
const autoSpeed = reduced ? 0 : 0.18;
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  dragging = true; lastX = e.clientX; lastT = performance.now(); vel = 0;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const now = performance.now();
  const dx = e.clientX - lastX;
  spin += dx * 0.008;
  vel = (dx * 0.008) / Math.max(1, now - lastT) * 1000;
  lastX = e.clientX; lastT = now;
});
const endDrag = () => { dragging = false; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

/* ---------- Render only while the hero is on screen ---------- */
let visible = true; let paused = false;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }, { threshold: 0 }).observe(hero);
window.addEventListener('lap:start', () => { paused = true; });
window.addEventListener('lap:end', () => { paused = false; loop(); });

const ease = (t) => 1 - Math.pow(1 - t, 3);
let last = performance.now(); let running = false; let first = true;
function loop() {
  if (running) return;
  running = true;
  requestAnimationFrame(tick);
}
function tick(now) {
  if (!visible || paused || document.hidden) { running = false; return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;

  // Lights come up and the camera settles in over ~1.8s
  const k = litAt === null ? 0 : ease(Math.min(1, (now - litAt) / 1800));
  key.intensity = LIT.key * k;
  rim.intensity = LIT.rim * Math.min(1, k * 1.4);
  fill.intensity = LIT.fill * k;
  renderer.toneMappingExposure = 0.05 + (LIT.exposure - 0.05) * k;
  led.material.opacity = LIT.led * k;

  if (!dragging) {
    vel *= Math.pow(0.04, dt);
    spin += (autoSpeed + vel) * dt;
  }
  turntable.rotation.y = -0.65 + spin;

  const r = (narrow ? 20 : 18.5) + (1 - k) * 4;
  const phi = 1.2 + (1 - k) * 0.1;
  const theta = 0.95;
  camera.position.set(target.x + r * Math.sin(phi) * Math.sin(theta), target.y + r * Math.cos(phi), target.z + r * Math.sin(phi) * Math.cos(theta));
  camera.lookAt(target);

  renderer.render(scene, camera);
  if (first) { first = false; canvas.classList.add('ready'); }
  requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); loop(); } });
loop();
