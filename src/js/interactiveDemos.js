/**
 * interactiveDemos.js
 * Three Portals 3D hover tilt & early-access role synchronization.
 */

import gsap from 'gsap';

export function initInteractiveDemos({ reducedMotion = false } = {}) {
  initPortalTilt({ reducedMotion });
}

function initPortalTilt({ reducedMotion }) {
  const cards = document.querySelectorAll('[data-tilt-card]');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (finePointer && !reducedMotion) {
    cards.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;
        gsap.to(card, {
          rotateY: relX * 8,
          rotateX: -relY * 8,
          duration: 0.34,
          ease: 'power3.out',
          transformPerspective: 1100,
          overwrite: 'auto',
        });
      });

      card.addEventListener('pointerleave', () => {
        gsap.to(card, {
          rotateY: 0,
          rotateX: 0,
          duration: 0.6,
          ease: 'expo.out',
          overwrite: 'auto',
        });
      });
    });
  }

  document.querySelectorAll('[data-select-role]').forEach((link) => {
    link.addEventListener('click', () => {
      const roleSelect = document.getElementById('contactRole');
      const roleValue = link.dataset.selectRole;
      if (roleSelect && roleValue) {
        roleSelect.value = roleValue;
      }
    });
  });
}
