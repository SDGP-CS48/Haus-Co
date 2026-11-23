/**
 * main.js
 * Entry point for Haus & Co marketing website.
 */

import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/sections.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { initSmoothScroll } from './js/smoothScroll.js';
import { initCursorAndNav } from './js/cursorAndNav.js';
import { initHeroScrub } from './js/heroScrub.js';
import { initSectionsMotion } from './js/sectionsMotion.js';
import { initInteractiveDemos } from './js/interactiveDemos.js';
import { initContactForm } from './js/contactForm.js';

gsap.registerPlugin(ScrollTrigger);

ScrollTrigger.config({
  ignoreMobileResize: true,
});

function boot() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const yearEl = document.getElementById('footerYear');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  initSmoothScroll({ reducedMotion });
  initHeroScrub({ reducedMotion });
  initCursorAndNav({ reducedMotion });
  initSectionsMotion({ reducedMotion });
  initInteractiveDemos({ reducedMotion });
  initContactForm({ reducedMotion });

  // Refresh ScrollTrigger once fonts & gallery images settle so all 100vh pinned sections lock accurately
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
  window.addEventListener('load', () => {
    ScrollTrigger.refresh(true);
  });

  let resizeTimer = null;
  let lastWidth = window.innerWidth;

  const handleViewportChange = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (Math.abs(window.innerWidth - lastWidth) > 16) {
        lastWidth = window.innerWidth;
        ScrollTrigger.refresh(true);
      }
    }, 220);
  };

  window.addEventListener('resize', handleViewportChange, { passive: true });
  window.addEventListener('orientationchange', () => {
    window.setTimeout(() => {
      lastWidth = window.innerWidth;
      ScrollTrigger.refresh(true);
    }, 320);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
