/**
 * smoothScroll.js
 * Initializes Lenis smooth scrolling synced to GSAP's ticker and ScrollTrigger.
 * Automatically disables smooth scroll interception when prefers-reduced-motion is active.
 */

import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let lenisInstance = null;
let tickerCallback = null;

export function initSmoothScroll({ reducedMotion = false } = {}) {
  destroySmoothScroll();

  if (reducedMotion) {
    setupAnchorLinks(null);
    return null;
  }

  lenisInstance = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.5,
  });

  // Sync Lenis scroll events directly with GSAP ScrollTrigger
  lenisInstance.on('scroll', ScrollTrigger.update);

  tickerCallback = (time) => {
    lenisInstance?.raf(time * 1000);
  };

  gsap.ticker.add(tickerCallback);
  gsap.ticker.lagSmoothing(0);

  setupAnchorLinks(lenisInstance);

  return lenisInstance;
}

export function getLenis() {
  return lenisInstance;
}

export function destroySmoothScroll() {
  if (tickerCallback) {
    gsap.ticker.remove(tickerCallback);
    tickerCallback = null;
  }
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
}

function setupAnchorLinks(lenis) {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    if (anchor.dataset.smoothBound) return;
    anchor.dataset.smoothBound = 'true';

    anchor.addEventListener('click', (event) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;

      const target = href === '#top' ? document.body : document.querySelector(href);
      if (!target) return;

      event.preventDefault();

      // Close mobile drawer if open
      const drawer = document.getElementById('mobileDrawer');
      const toggle = document.getElementById('navToggle');
      if (drawer?.classList.contains('is-open')) {
        drawer.classList.remove('is-open');
        drawer.setAttribute('aria-hidden', 'true');
        toggle?.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }

      if (lenis) {
        lenis.scrollTo(href === '#top' ? 0 : target, {
          offset: href === '#top' ? 0 : -68,
          duration: 1.1,
        });
      } else {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    });
  });
}
