// Shared page motion for SCARLET: curtain transitions, scroll progress, reveals,
// a pointer spotlight on cards, and a count-up score. Every effect is skipped
// when the user prefers reduced motion.

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

// ---------- Page curtain: lifts on arrival, drops before navigating ----------
const curtain = document.querySelector('.curtain');
if (curtain) {
  if (reduce) curtain.remove();
  else requestAnimationFrame(() => requestAnimationFrame(() => curtain.classList.add('is-lifted')));
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduce) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return;
  if (url.pathname === location.pathname && url.hash) return; // in-page anchor
  if (!curtain) return;
  e.preventDefault();
  curtain.classList.remove('is-lifted');
  curtain.classList.add('is-closing');
  setTimeout(() => { location.href = url.href; }, 460);
});
// Returning with the back button restores the page without a stuck curtain.
window.addEventListener('pageshow', () => {
  if (curtain) { curtain.classList.remove('is-closing'); curtain.classList.add('is-lifted'); }
});

// ---------- Scroll progress ----------
const bar = document.querySelector('.progress');
if (bar) {
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

// ---------- Reveal on scroll, staggered among siblings ----------
const REVEAL = '.panel, .cap, .steps li, .cta-copy, .preview-heading, .workspace-preview, .story-section, .subs li, .coverage-grid > div, .hero-tags li, .site-foot, .section-divider';
function stagger(el) {
  const siblings = el.parentElement ? [...el.parentElement.children] : [];
  const i = Math.max(0, siblings.indexOf(el));
  el.style.setProperty('--d', `${Math.min(i, 6) * 70}ms`);
}
const io = 'IntersectionObserver' in window && !reduce
  ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
  : null;
function watch(el) {
  if (el.dataset.watched) return;
  el.dataset.watched = '1';
  el.classList.add('js-reveal');
  stagger(el);
  if (io) io.observe(el); else el.classList.add('is-in');
}
document.querySelectorAll(REVEAL).forEach(watch);
// Panels that appear later (report, story, history) are picked up as they are added.
new MutationObserver((mutations) => {
  for (const m of mutations) for (const node of m.addedNodes) {
    if (!(node instanceof Element)) continue;
    if (node.matches?.(REVEAL)) watch(node);
    node.querySelectorAll?.(REVEAL).forEach(watch);
  }
}).observe(document.body, { childList: true, subtree: true });

// ---------- Pointer spotlight on cards and panels ----------
if (!reduce && matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('.cap, .panel, .companion').forEach((el) => {
    el.classList.add('spot');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

// ---------- Score count-up ----------
const score = document.getElementById('score');
if (score) {
  const countTo = (el, target) => {
    if (reduce) { el.textContent = target; return; }
    el.dataset.animating = '1';
    const start = performance.now(), dur = 900;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
      else { el.textContent = target; delete el.dataset.animating; el.dataset.target = String(target); }
    };
    requestAnimationFrame(step);
  };
  new MutationObserver(() => {
    if (score.dataset.animating) return;
    const value = parseInt(score.textContent, 10);
    if (Number.isNaN(value) || String(value) === score.dataset.target) return;
    countTo(score, value);
  }).observe(score, { childList: true, characterData: true, subtree: true });
}
