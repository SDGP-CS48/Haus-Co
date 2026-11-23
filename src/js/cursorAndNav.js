/**
 * cursorAndNav.js
 * Handles:
 *  - Floating glassmorphism navigation bar state & active section highlight
 *  - Accessible mobile navigation drawer
 *  - Magnetic button pull (fine pointers only)
 *  (Custom animated cursor and top scroll progress bar removed per user request)
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initCursorAndNav({ reducedMotion = false } = {}) {
  initNavigation();
  if (!reducedMotion) {
    initMagneticElements();
  }
}

function initNavigation() {
  const nav = document.getElementById('siteNav');
  const toggle = document.getElementById('navToggle');
  const drawer = document.getElementById('mobileDrawer');
  const pageBody = document.getElementById('pageBody');

  if (nav && pageBody) {
    ScrollTrigger.create({
      trigger: pageBody,
      start: 'top 100px',
      onEnter: () => {
        nav.classList.add('is-scrolled');
      },
      onLeaveBack: () => {
        nav.classList.remove('is-scrolled');
      },
    });
  }

  // Highlight active section link
  const navLinks = Array.from(document.querySelectorAll('.site-nav__link'));
  navLinks.forEach((link) => {
    const id = link.getAttribute('href');
    if (!id || !id.startsWith('#')) return;
    const section = document.querySelector(id);
    if (!section) return;

    ScrollTrigger.create({
      trigger: section,
      start: 'top 45%',
      end: 'bottom 45%',
      onToggle: (self) => {
        if (self.isActive) {
          navLinks.forEach((l) => l.classList.remove('is-active'));
          link.classList.add('is-active');
        }
      },
    });
  });

  if (toggle && drawer) {
    const setOpen = (open) => {
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };

    toggle.addEventListener('click', () => {
      const currentlyOpen = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!currentlyOpen);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }
}

function initMagneticElements() {
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!isFinePointer) return;

  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const strength = 0.22;

    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      gsap.to(el, { x: dx, y: dy, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
    });

    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.55, ease: 'expo.out', overwrite: 'auto' });
    });
  });
}
