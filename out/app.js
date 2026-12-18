const $ = (selector, root = document) => root.querySelector(selector);

// The hero artwork is a generated raster render, not a procedural SVG or a fake 3D globe.
// Pointer movement adds a restrained parallax response; touch and reduced-motion users
// receive the same composition without requiring interaction.
const hero = $('.hero-section');
const art = $('.hero-art');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (hero && art && !reduceMotion && matchMedia('(pointer:fine)').matches) {
  hero.addEventListener('pointermove', (event) => {
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    art.style.setProperty('--mx', `${x * 13}px`);
    art.style.setProperty('--my', `${y * 10}px`);
  });
  hero.addEventListener('pointerleave', () => {
    art.style.setProperty('--mx', '0px');
    art.style.setProperty('--my', '0px');
  });
}

// Mobile navigation remains keyboard and screen-reader accessible.
const menu = $('.menu-toggle');
const topbar = $('.topbar');
menu?.addEventListener('click', () => {
  const open = topbar.classList.toggle('menu-open');
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});
$('.main-nav')?.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    topbar.classList.remove('menu-open');
    menu?.setAttribute('aria-expanded', 'false');
    menu?.setAttribute('aria-label', 'Open navigation');
  }
});

// Interactive evidence preview: selecting a signal updates its evidence explanation.
const signalDetails = {
  addon: {
    title: 'Preselected add-on',
    description: 'An optional protection service appears selected by default. Confirm whether the choice is clear and whether opting out is equally accessible.',
    confidence: 92
  },
  pricing: {
    title: 'Late fee disclosure',
    description: 'An additional fee may only become visible late in checkout. Compare the advertised price with the final payable amount and capture the point where the fee appears.',
    confidence: 88
  },
  cancel: {
    title: 'Unequal cancellation path',
    description: 'The cancellation journey may require more steps than signup. Compare both paths and verify whether extra steps create avoidable friction.',
    confidence: 76
  }
};
const signalButtons = [...document.querySelectorAll('[data-signal]')];
function selectSignal(button) {
  const item = signalDetails[button.dataset.signal];
  if (!item) return;
  signalButtons.forEach((candidate) => {
    const active = candidate === button;
    candidate.classList.toggle('selected', active);
    candidate.setAttribute('aria-pressed', String(active));
  });
  $('#signalTitle').textContent = item.title;
  $('#signalDescription').textContent = item.description;
  $('#signalConfidence').textContent = `${item.confidence}%`;
  $('#confidenceBar').style.width = `${item.confidence}%`;
}
signalButtons.forEach((button) => {
  button.type = 'button';
  button.setAttribute('aria-pressed', String(button.classList.contains('selected')));
  button.addEventListener('click', () => selectSignal(button));
});

// Subtle section entrance, with no dependency on an animation framework.
if ('IntersectionObserver' in window && !reduceMotion) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.intro-grid, .intro-image, .cap-card, .preview-heading, .workspace-preview, .cta-copy').forEach((element) => {
    element.classList.add('reveal');
    observer.observe(element);
  });
}
