// SCARLET landing: one Web Animations timeline drives the hero reveal.
// Timing and easing follow the hero spec: 2.1 s total, pill opens from a hairline.
const DURATION = 2100;
const EASE_HOLD = 'cubic-bezier(.5,0,.3,1)';
const EASE_SLIT = 'cubic-bezier(.45,0,.3,1)';
const EASE_OPEN = 'cubic-bezier(.4,0,.2,1)';
const EASE_NAV = 'cubic-bezier(.2,.8,.2,1)';

const $ = (s) => document.querySelector(s);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const recMode = new URLSearchParams(location.search).has('rec');
const phoneQuery = matchMedia('(max-width: 720px)');

const word = $('#wordRow');
const pill = $('#pill');
const clip = $('#pillClip');
const hairline = $('#pillHairline');
const video = $('#scene');
const paper = document.querySelector('.paper');
const nav = document.querySelector('.nav');
const foot = document.querySelector('.foot');
const rule = document.querySelector('.foot-rule');
const iconLeft = document.querySelector('.icon-left');
const iconRight = document.querySelector('.icon-right');

let running = [];
let state = 'idle'; // idle | open | closed

// Font-size unit: the word's computed size, so every keyframe scales with the layout.
const fsPx = () => parseFloat(getComputedStyle(word).fontSize);
const finalWidth = () => 3.62 * fsPx();

function cancelAll() { running.forEach((a) => a.cancel()); running = []; }

// Desktop: the pill opens horizontally from hairline to stadium.
function desktopFrames() {
  const fs = fsPx();
  return {
    pill: [
      { offset: 0, width: `${0.012 * fs}px`, easing: EASE_HOLD },
      { offset: 0.14, width: `${0.012 * fs}px`, easing: EASE_SLIT },
      { offset: 0.30, width: `${0.16 * fs}px`, easing: EASE_OPEN },
      { offset: 0.58, width: `${1.81 * fs}px`, easing: EASE_OPEN },
      { offset: 1, width: `${finalWidth()}px` }
    ],
    clip: [
      { offset: 0, clipPath: 'inset(50% 0)', easing: EASE_HOLD },
      { offset: 0.14, clipPath: 'inset(0% 0)' },
      { offset: 1, clipPath: 'inset(0% 0)' }
    ],
    gap: [
      { offset: 0, gap: '0.026em', easing: EASE_HOLD },
      { offset: 0.14, gap: '0.026em', easing: EASE_SLIT },
      { offset: 0.58, gap: '0.05em', easing: EASE_OPEN },
      { offset: 1, gap: '0.085em' }
    ]
  };
}

// Phone: the pill opens vertically, the halves move apart vertically.
function phoneFrames() {
  const w = Math.min(window.innerWidth - 40, 720);
  const h = w / 1.85;
  return {
    pill: [
      { offset: 0, width: `${w}px`, height: '1.5px', easing: EASE_HOLD },
      { offset: 0.14, width: `${w}px`, height: '1.5px', easing: EASE_SLIT },
      { offset: 0.30, width: `${w}px`, height: `${0.10 * h}px`, easing: EASE_OPEN },
      { offset: 0.58, width: `${w}px`, height: `${0.55 * h}px`, easing: EASE_OPEN },
      { offset: 1, width: `${w}px`, height: `${h}px` }
    ],
    clip: [
      { offset: 0, clipPath: 'inset(0 50%)', easing: EASE_HOLD },
      { offset: 0.14, clipPath: 'inset(0 0)' },
      { offset: 1, clipPath: 'inset(0 0)' }
    ],
    gap: [
      { offset: 0, gap: '0.03em', easing: EASE_HOLD },
      { offset: 0.58, gap: '0.06em', easing: EASE_OPEN },
      { offset: 1, gap: '0.1em' }
    ]
  };
}

function frames() { return phoneQuery.matches ? phoneFrames() : desktopFrames(); }

// Shared timings for the overlay and the surrounding layers.
function layerFrames() {
  return {
    hairline: [
      { offset: 0, opacity: 1 }, { offset: 0.14, opacity: 1 }, { offset: 0.30, opacity: 0 }, { offset: 1, opacity: 0 }
    ],
    paper: [
      { offset: 0, opacity: 0 }, { offset: 0.45, opacity: 0 }, { offset: 0.78, opacity: 1 }, { offset: 1, opacity: 1 }
    ],
    nav: [
      { offset: 0, transform: 'translateY(-140%)' }, { offset: 0.50, transform: 'translateY(-140%)', easing: EASE_NAV },
      { offset: 0.86, transform: 'translateY(0)' }, { offset: 1, transform: 'translateY(0)' }
    ],
    foot: [
      { offset: 0, transform: 'translateY(160%)' }, { offset: 0.52, transform: 'translateY(160%)', easing: EASE_NAV },
      { offset: 0.90, transform: 'translateY(0)' }, { offset: 1, transform: 'translateY(0)' }
    ],
    rule: [
      { offset: 0, transform: 'scaleX(0)' }, { offset: 0.40, transform: 'scaleX(0)', easing: EASE_NAV },
      { offset: 0.95, transform: 'scaleX(1)' }, { offset: 1, transform: 'scaleX(1)' }
    ],
    icons: [
      { offset: 0, opacity: 0 }, { offset: 0.80, opacity: 0 }, { offset: 1, opacity: 1 }
    ]
  };
}

function kf(list) { return list.map((k) => { const { offset, easing, ...rest } = k; return { ...rest, offset, ...(easing ? { easing } : {}) }; }); }

function play(reverse = false) {
  cancelAll();
  const f = frames();
  const l = layerFrames();
  const opts = { duration: DURATION, fill: 'both' };
  const make = (el, list) => el && el.animate(kf(list), opts);
  running = [
    make(pill, f.pill),
    make(clip, f.clip),
    make(hairline, l.hairline),
    make(word, f.gap.map((k) => ({ ...k, gap: k.gap }))),
    make(paper, l.paper),
    make(nav, l.nav),
    make(foot, l.foot),
    make(rule, l.rule),
    make(iconLeft, l.icons),
    make(iconRight, l.icons)
  ].filter(Boolean);
  running.forEach((a) => { if (reverse) { a.playbackRate = -1; a.currentTime = DURATION; } a.play(); });
  state = reverse ? 'closed' : 'open';
}

// Replay: collapse the timeline to the hairline, then open it again.
function replay() {
  if (reduceMotion) return;
  play(true);
  running[0].onfinish = null;
  setTimeout(() => { if (state === 'closed') play(false); }, DURATION + 40);
}

function finishInstantly() {
  cancelAll();
  paper.style.opacity = 1; nav.style.transform = 'none'; foot.style.transform = 'none';
  rule.style.transform = 'none'; iconLeft.style.opacity = 1; iconRight.style.opacity = 1;
  hairline.style.opacity = 0; clip.style.clipPath = 'none';
  pill.style.width = `${finalWidth()}px`; pill.style.height = phoneQuery.matches ? `${(Math.min(window.innerWidth - 40, 720)) / 1.85}px` : '';
  state = 'open';
}

// Reduced motion: show the final state with the video paused on its poster.
function applyStatic() {
  finishInstantly();
  video.pause();
}

// Resize mid-animation: settle the layout, then reset the pill width.
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (reduceMotion) return applyStatic();
    if (state === 'open') finishInstantly();
  }, 120);
});

// Sound indicator: toggles its waves only. The film is always muted.
const soundBtn = $('#sound');
soundBtn?.addEventListener('click', () => {
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.classList.toggle('off', !on);
});

$('#replay')?.addEventListener('click', replay);

// Start: wait for the font so the word's size is final, then open the pill.
function start() {
  if (video) { video.muted = true; video.play().catch(() => {}); }
  if (reduceMotion) return applyStatic();
  play(false);
  if (recMode) setTimeout(() => replay(), 4900);
}
if (document.fonts?.ready) document.fonts.ready.then(start); else start();

// Recording helper for frame-by-frame capture: seek to a fresh frame each step.
window.__recVideo = (t) => {
  const dur = video.duration || 4.25;
  const seek = ((t % dur) + dur) % dur + 1 / 120;
  video.currentTime = seek;
  return seek;
};

// Signal preview.
const signalDetails = {
  addon: { title: 'Preselected add-on', description: 'An optional protection service appears selected by default. Confirm whether the choice is clear and whether opting out is equally accessible.', confidence: 92 },
  pricing: { title: 'Late fee disclosure', description: 'An additional fee may only become visible late in checkout. Compare the advertised price with the final payable amount and capture the point where the fee appears.', confidence: 88 },
  cancel: { title: 'Unequal cancellation path', description: 'The cancellation journey may require more steps than signup. Compare both paths and verify whether extra steps create avoidable friction.', confidence: 76 }
};
const signalButtons = [...document.querySelectorAll('[data-signal]')];
function selectSignal(button) {
  const item = signalDetails[button.dataset.signal];
  if (!item) return;
  signalButtons.forEach((c) => { const active = c === button; c.classList.toggle('selected', active); c.setAttribute('aria-pressed', String(active)); });
  $('#signalTitle').textContent = item.title;
  $('#signalDescription').textContent = item.description;
  $('#signalConfidence').textContent = `${item.confidence}%`;
  $('#confidenceBar').style.width = `${item.confidence}%`;
}
signalButtons.forEach((b) => {
  b.type = 'button';
  b.setAttribute('aria-pressed', String(b.classList.contains('selected')));
  b.addEventListener('click', () => selectSignal(b));
});

// Reveal sections as they scroll into view.
if ('IntersectionObserver' in window && !reduceMotion) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
}
