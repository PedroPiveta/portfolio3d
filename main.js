import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';

document.querySelector('#year').textContent = new Date().getFullYear();

// The page and its navigation work even if WebGL or the 3D module is unavailable.
const sections = [...document.querySelectorAll('main section[id]')];
const navLinks = [...document.querySelectorAll('.nav nav a')];

if ('IntersectionObserver' in window) {
  const visible = new Set();
  const navigationObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    const active = sections.find((section) => visible.has(section));
    navLinks.forEach((link) => {
      if (active && link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-22% 0px -55% 0px' });
  sections.forEach((section) => navigationObserver.observe(section));
}

if (import.meta.env.PROD) {
  // Keep the existing Vercel integrations without affecting local previews.
  inject();
  injectSpeedInsights();
}

const visual = document.querySelector('#visual');
const hint = document.querySelector('#scene-hint');

import('./scene.js')
  .then(({ initScene }) => initScene(visual))
  .catch(() => {
    // The static CSS illustration remains visible; all content stays usable.
    hint.textContent = 'Visualização estática';
  });
