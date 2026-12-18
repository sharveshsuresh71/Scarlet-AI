// VOID: a movable 3D companion (GLB model) in the console hero, plus a text walkthrough.
// three.js and the model load lazily. Rendering pauses whenever the canvas is off screen.

const $ = (s) => document.querySelector(s);
const canvas = $('#void3d');
const holder = $('#companion');
const status = $('#voidStatus');
const mood = $('#voidMood');
const waveBtn = $('#voidWave');
const launcher = $('#voidLauncher');
const panel = $('#voidGuide');
const closeBtn = $('#voidClose');
const guideBtn = $('#voidGuideButton');
const guideTitle = $('#guideTitle');
const guideText = $('#guideText');
const guideStep = $('#guideStep');
const prevBtn = $('#guidePrev');
const nextBtn = $('#guideNext');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Walkthrough (text only) ----------
const steps = [
  ['Welcome to SCARLET', 'I can show you where to begin, explain what a report means and suggest fixes. I never replace your own judgement.'],
  ['1. Paste the screen', 'Copy the visible text, or sanitized HTML, from the exact consent, signup, checkout or cancellation screen. Remove personal and payment details first.'],
  ['2. Run the investigation', 'SCARLET checks the text for known pressure patterns, reads the structure of any HTML, and runs accessibility checks.'],
  ['3. Read the evidence', 'Each signal quotes the text that triggered it. Confidence is a heuristic estimate, so treat each signal as a lead to check.'],
  ['4. Read the story', 'The evidence story turns the findings into plain language, so you can share what happened without the jargon.'],
  ['5. Ask VOID', 'Use the buttons in this guide to explain findings, suggest ethical redesigns, write a verification plan or get a short brief.'],
  ['6. Verify on the live page', 'Repeat the flow in a fresh session. Capture screenshots, note exact labels and check keyboard and screen reader behaviour.'],
  ['7. Export and compare', 'Export JSON or CSV, print to PDF, or compare with an earlier scan stored in this browser.']
];
let stepIndex = 0;
function setStep(i) {
  stepIndex = Math.max(0, Math.min(steps.length - 1, i));
  guideTitle.textContent = steps[stepIndex][0];
  guideText.textContent = steps[stepIndex][1];
  guideStep.textContent = `${stepIndex + 1} / ${steps.length}`;
  prevBtn.disabled = stepIndex === 0;
  nextBtn.textContent = stepIndex === steps.length - 1 ? 'Finish' : 'Next';
}
function openGuide() { panel.hidden = false; launcher.setAttribute('aria-expanded', 'true'); setStep(stepIndex); nextBtn.focus(); }
function closeGuide() { panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); launcher.focus(); }
launcher?.addEventListener('click', () => (panel.hidden ? openGuide() : closeGuide()));
closeBtn?.addEventListener('click', closeGuide);
guideBtn?.addEventListener('click', () => { openGuide(); setStep(0); });
prevBtn?.addEventListener('click', () => setStep(stepIndex - 1));
nextBtn?.addEventListener('click', () => (stepIndex === steps.length - 1 ? closeGuide() : setStep(stepIndex + 1)));
panel?.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeGuide(); });

// ---------- Companion state ----------
let THREE = null, renderer = null, scene = null, camera = null, clock = null;
let root = null, model = null;
let yaw = Math.PI * -0.5, targetYaw = yaw, pitch = 0;
let dragging = false, dragStart = null, moved = 0;
const pos = { x: 0, y: 0 };
const keys = new Set();
let waveUntil = 0, visible = false, raf = 0, moodTimer = 0, booted = false;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function setMood(text, ms = 0) {
  mood.textContent = text;
  clearTimeout(moodTimer);
  if (ms) moodTimer = setTimeout(() => { mood.textContent = 'Ready to help'; }, ms);
}

// ---------- Rendering ----------
function resize() {
  if (!renderer) return;
  const w = canvas.clientWidth || 320, h = canvas.clientHeight || 300;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function frame() {
  raf = 0;
  if (!visible || !renderer) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Keyboard movement, only when the canvas is focused so page scrolling still works.
  const speed = dt * 1.1;
  if (keys.has('ArrowLeft') || keys.has('a')) pos.x -= speed;
  if (keys.has('ArrowRight') || keys.has('d')) pos.x += speed;
  if (keys.has('ArrowUp') || keys.has('w')) pos.y += speed;
  if (keys.has('ArrowDown') || keys.has('s')) pos.y -= speed;
  pos.x = clamp(pos.x, -1.2, 1.2);
  pos.y = clamp(pos.y, -0.6, 0.6);

  // Yaw eases toward its target, so a drag release feels soft. Idle drift is gentle.
  if (!dragging && !reduceMotion) targetYaw += dt * 0.15;
  yaw += (targetYaw - yaw) * Math.min(1, dt * 6);

  const float = reduceMotion ? 0 : Math.sin(t * 1.4) * 0.05;
  const hop = performance.now() < waveUntil ? Math.abs(Math.sin((performance.now() - (waveUntil - 1200)) * 0.012)) * 0.25 : 0;
  root.position.set(pos.x, pos.y + float + hop, 0);
  root.rotation.set(pitch, yaw, reduceMotion ? 0 : Math.sin(t * 0.8) * 0.04);

  renderer.render(scene, camera);
  raf = requestAnimationFrame(frame);
}
function startLoop() { if (!raf && visible && renderer) { clock.getDelta(); raf = requestAnimationFrame(frame); } }

// ---------- Interaction ----------
function wave() {
  waveUntil = performance.now() + 1200;
  setMood('Waving hello', 1300);
}
canvas?.addEventListener('pointerdown', (e) => {
  dragging = true;
  dragStart = { x: e.clientX, y: e.clientY, yaw: targetYaw };
  moved = 0;
  canvas.setPointerCapture(e.pointerId);
  setMood('Turning');
});
canvas?.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
  moved = Math.max(moved, Math.hypot(dx, dy));
  targetYaw = dragStart.yaw + dx * 0.008;
  pitch = clamp(dy * 0.003, -0.3, 0.3);
});
canvas?.addEventListener('pointerup', () => {
  if (dragging && moved < 5) wave();
  dragging = false;
  setMood('Ready to help', 900);
});
canvas?.addEventListener('keydown', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'].includes(k)) { keys.add(k); e.preventDefault(); }
  if (k === 'Enter' || k === ' ') { wave(); e.preventDefault(); }
});
canvas?.addEventListener('keyup', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys.delete(k);
});
canvas?.addEventListener('blur', () => keys.clear());
waveBtn?.addEventListener('click', wave);

// ---------- Boot: loads three.js and the model only when the companion is near the viewport ----------
function fail(message) {
  holder?.classList.add('no-webgl');
  if (status) status.textContent = message;
}

async function boot() {
  if (booted) return;
  booted = true;
  if (!canvas || !window.WebGLRenderingContext) return fail('3D companion needs WebGL. VOID still explains findings in the guide.');
  try {
    THREE = await import('three');
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');

    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    camera.position.set(0, 0.3, 5.6);
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(2, 3, 4);
    scene.add(key);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync('models/void.glb');
    model = gltf.scene;

    // Centre the model and scale it to a fixed height, so any source size works.
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.copy(center).negate();
    root = new THREE.Group();
    root.add(model);
    root.scale.setScalar(2.3 / Math.max(size.x, size.y, size.z));
    scene.add(root);

    clock = new THREE.Clock();
    resize();
    window.addEventListener('resize', resize);
    holder?.classList.add('ready');
    if (status) status.hidden = true;
    startLoop();
  } catch (err) {
    console.error('VOID companion failed to load', err);
    fail('VOID could not load its 3D model here. The walkthrough still works.');
  }
}

// Pause the render loop when the companion is off screen or the tab is hidden.
if ('IntersectionObserver' in window && canvas) {
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && !document.hidden;
    if (visible) { if (!booted) boot(); else startLoop(); }
  }, { rootMargin: '200px 0px', threshold: 0.01 }).observe(canvas);
} else {
  boot();
}
document.addEventListener('visibilitychange', () => {
  visible = !document.hidden && canvas.getBoundingClientRect().bottom > 0;
  if (visible) startLoop();
});
