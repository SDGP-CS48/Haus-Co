/**
 * sectionsMotion.js
 * Advanced GSAP Scroll Choreography:
 *  - Full-Viewport-Locked Horizontal Luxury Galleries (#exteriors & #interiors):
 *    strict 100vh lock (pins the section cleanly), velocity-reactive skew,
 *    counter-parallax inner image pan/scale, curtain reveal & arrow/dot/thumb controls
 *  - Modernized "Six stages in motion" (#journey): Full-viewport pinned 3D depth wave
 *    with active stage elevation, receding perspective neighbors & glowing golden ribbon draw
 *  - Optimized 60fps GPU-Transform Construction-Site Footer:
 *    layered skyline crane, tower crane trolley/cable/girder/beacon, articulated hydraulic
 *    excavator, batching silo rotor, concrete mixer truck delivery loop with flying beam arc
 *    & glowing golden villa windows, plus Regions accordion
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { splitElement } from './splitText.js';
import { getLenis } from './smoothScroll.js';

export const JOURNEY_SCROLL_MULTIPLIER = 1.05;

let mmContext = null;
const splitInstances = [];

export function initSectionsMotion({ reducedMotion = false } = {}) {
  destroySectionsMotion();

  initRegionAccordion({ reducedMotion });

  if (reducedMotion) {
    gsap.set('.reveal-mask, .stage-monolith, .team-card, .portal-card, .showcase-slide', {
      clearProps: 'all',
    });
    return;
  }

  mmContext = gsap.matchMedia();

  initAmbientOrbParallax();
  initHeadlineReveals();

  // Full-Viewport-Locked Luxury Exteriors Gallery
  initLockedImageGallery({
    sectionId: 'exteriors',
    trackId: 'exteriorsTrack',
    slideSelector: '[data-ext-slide]',
    prevId: 'exteriorsPrevBtn',
    nextId: 'exteriorsNextBtn',
    dotSelector: '[data-ext-dot]',
    scrollMultiplier: 1.08,
  });

  // Modernized Concise "Six stages in motion" with 3D Depth Wave & Golden Ribbon
  initModernJourneyWave();

  // Full-Viewport-Locked Luxury Interiors Gallery
  initLockedImageGallery({
    sectionId: 'interiors',
    trackId: 'interiorsTrack',
    slideSelector: '[data-int-slide]',
    prevId: 'interiorsPrevBtn',
    nextId: 'interiorsNextBtn',
    dotSelector: '[data-int-dot]',
    scrollMultiplier: 1.08,
  });

  initFrameReveals();
  initConstructionFooterScene();
}

export function destroySectionsMotion() {
  if (mmContext) {
    mmContext.revert();
    mmContext = null;
  }
  while (splitInstances.length) {
    const inst = splitInstances.pop();
    inst?.revert?.();
  }
}

/* --------------------------------------------------------------------------
   Ambient Gold Glass Orb Parallax
   -------------------------------------------------------------------------- */
function initAmbientOrbParallax() {
  gsap.utils.toArray('.glass-orb').forEach((orb, i) => {
    const parent = orb.closest('section');
    if (!parent) return;
    gsap.to(orb, {
      yPercent: i % 2 === 0 ? 20 : -16,
      xPercent: i % 2 === 0 ? -8 : 10,
      ease: 'none',
      scrollTrigger: {
        trigger: parent,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1.2,
      },
    });
  });
}

/* --------------------------------------------------------------------------
   3D SplitText Editorial Headline Reveals
   -------------------------------------------------------------------------- */
function initHeadlineReveals() {
  document.querySelectorAll('[data-split-reveal]').forEach((heading) => {
    const split = splitElement(heading, { mode: 'words' });
    splitInstances.push(split);
    if (!split.targets.length) return;

    gsap.from(split.targets, {
      yPercent: 110,
      rotateX: -24,
      opacity: 0,
      transformOrigin: '50% 100%',
      duration: 0.85,
      stagger: 0.032,
      ease: 'expo.out',
      scrollTrigger: {
        trigger: heading,
        start: 'top 88%',
        once: true,
      },
    });
  });
}

/* --------------------------------------------------------------------------
   FULL-VIEWPORT-LOCKED LUXURY IMAGE GALLERIES (#exteriors & #interiors)
   Pins the entire 100vh <section> cleanly so header + luxury photos + controls
   stay 100% locked inside the viewport throughout horizontal scroll!
   -------------------------------------------------------------------------- */
function initLockedImageGallery({
  sectionId,
  trackId,
  slideSelector,
  prevId,
  nextId,
  dotSelector,
  scrollMultiplier = 1.08,
}) {
  const section = document.getElementById(sectionId);
  const track = document.getElementById(trackId);
  const prevBtn = document.getElementById(prevId);
  const nextBtn = document.getElementById(nextId);
  const slides = gsap.utils.toArray(slideSelector, section);
  const dots = Array.from(section?.querySelectorAll(dotSelector) || []);

  if (!section || !track || !slides.length) return;

  let activeIdx = 0;
  let activeTrigger = null;

  function updateUI(idx) {
    activeIdx = Math.max(0, Math.min(slides.length - 1, idx));
    if (prevBtn) prevBtn.disabled = activeIdx === 0;
    if (nextBtn) nextBtn.disabled = activeIdx === slides.length - 1;
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === activeIdx));
  }

  function jumpTo(idx) {
    const target = Math.max(0, Math.min(slides.length - 1, idx));
    if (activeTrigger) {
      const progress = target / Math.max(1, slides.length - 1);
      const y = activeTrigger.start + progress * (activeTrigger.end - activeTrigger.start);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { duration: 0.9 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    } else {
      updateUI(target);
      slides[target]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  prevBtn?.addEventListener('click', () => jumpTo(activeIdx - 1));
  nextBtn?.addEventListener('click', () => jumpTo(activeIdx + 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => jumpTo(i)));
  updateUI(0);

  mmContext.add('(min-width: 1024px)', () => {
    const getDistance = () => Math.max(track.scrollWidth - window.innerWidth, 1);
    const skewSetter = gsap.quickTo(slides, 'skewX', { duration: 0.42, ease: 'power3.out' });
    const imgElems = slides.map((s) => s.querySelector('.showcase-slide__img'));

    const tween = gsap.to(track, {
      x: () => -getDistance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${Math.round(getDistance() * scrollMultiplier)}`,
        pin: true,
        pinSpacing: true,
        scrub: 0.65,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const idx = Math.min(slides.length - 1, Math.round(self.progress * (slides.length - 1)));
          updateUI(idx);

          const vel = gsap.utils.clamp(-4, 4, self.getVelocity() / -460);
          skewSetter(vel);

          imgElems.forEach((img, i) => {
            if (!img) return;
            const slideCenter = i / Math.max(1, slides.length - 1);
            const delta = (self.progress - slideCenter) * 16;
            const dist = Math.abs(self.progress - slideCenter);
            const scale = 1.05 + Math.min(0.14, dist * 0.24);
            gsap.set(img, { xPercent: delta, scale });
          });
        },
        onScrubComplete: () => {
          skewSetter(0);
        },
      },
    });

    activeTrigger = tween.scrollTrigger;

    return () => {
      activeTrigger = null;
      skewSetter(0);
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  });

  mmContext.add('(max-width: 1023px)', () => {
    activeTrigger = null;
    const viewport = section.querySelector('.gallery-viewport');
    if (viewport) {
      viewport.addEventListener(
        'scroll',
        () => {
          const ratio = viewport.scrollLeft / Math.max(1, viewport.scrollWidth - viewport.clientWidth);
          updateUI(Math.round(ratio * (slides.length - 1)));
        },
        { passive: true }
      );
    }
  });
}

/* --------------------------------------------------------------------------
   MODERNIZED "SIX STAGES IN MOTION" — 3D Elevation Wave + Golden Ribbon
   -------------------------------------------------------------------------- */
function initModernJourneyWave() {
  const section = document.getElementById('journey');
  const track = document.getElementById('journeyTrack');
  const ribbonPath = document.getElementById('journeyRibbonPath');
  const prevBtn = document.getElementById('journeyPrevBtn');
  const nextBtn = document.getElementById('journeyNextBtn');
  const pills = Array.from(document.querySelectorAll('[data-story-jump]'));
  const cards = gsap.utils.toArray('[data-journey-step]');

  if (!section || !track || !cards.length) return;

  let activeIdx = 0;
  let activeTrigger = null;

  let ribbonLen = 0;
  if (ribbonPath && typeof ribbonPath.getTotalLength === 'function') {
    ribbonLen = ribbonPath.getTotalLength();
    gsap.set(ribbonPath, { strokeDasharray: ribbonLen, strokeDashoffset: ribbonLen });
  }

  function updateStepUI(idx) {
    activeIdx = Math.max(0, Math.min(cards.length - 1, idx));
    cards.forEach((c, i) => c.classList.toggle('is-active', i === activeIdx));
    pills.forEach((p, i) => p.classList.toggle('is-active', i === activeIdx));
    if (prevBtn) prevBtn.disabled = activeIdx === 0;
    if (nextBtn) nextBtn.disabled = activeIdx === cards.length - 1;
  }

  function jumpToStep(idx) {
    const target = Math.max(0, Math.min(cards.length - 1, idx));
    if (activeTrigger) {
      const progress = target / Math.max(1, cards.length - 1);
      const y = activeTrigger.start + progress * (activeTrigger.end - activeTrigger.start);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { duration: 0.85 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    } else {
      updateStepUI(target);
      cards[target]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  prevBtn?.addEventListener('click', () => jumpToStep(activeIdx - 1));
  nextBtn?.addEventListener('click', () => jumpToStep(activeIdx + 1));
  pills.forEach((p, i) => p.addEventListener('click', () => jumpToStep(i)));
  cards.forEach((card, i) => card.addEventListener('click', () => jumpToStep(i)));
  updateStepUI(0);

  mmContext.add('(min-width: 1024px)', () => {
    const getDistance = () => Math.max(track.scrollWidth - window.innerWidth, 1);

    const horizontalTween = gsap.to(track, {
      x: () => -getDistance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${Math.round(getDistance() * JOURNEY_SCROLL_MULTIPLIER)}`,
        pin: true,
        pinSpacing: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          const idx = Math.min(cards.length - 1, Math.round(p * (cards.length - 1)));
          updateStepUI(idx);

          // Progressive golden bezier ribbon draw
          if (ribbonPath && ribbonLen) {
            gsap.set(ribbonPath, { strokeDashoffset: ribbonLen * (1 - p) });
          }

          // Smooth 3D perspective depth wave across the 6 glass monoliths
          cards.forEach((card, i) => {
            const center = i / Math.max(1, cards.length - 1);
            const diff = p - center;
            const dist = Math.min(1, Math.abs(diff) * 2.4);
            gsap.set(card, {
              y: -14 * (1 - dist),
              scale: 1.04 - dist * 0.085,
              rotateY: gsap.utils.clamp(-10, 10, diff * 22),
              opacity: 1 - dist * 0.34,
            });
          });
        },
      },
    });

    activeTrigger = horizontalTween.scrollTrigger;

    return () => {
      activeTrigger = null;
      gsap.set(cards, { clearProps: 'transform,opacity' });
      horizontalTween.scrollTrigger?.kill();
      horizontalTween.kill();
    };
  });

  mmContext.add('(max-width: 1023px)', () => {
    activeTrigger = null;
    cards.forEach((card) => {
      gsap.from(card, {
        opacity: 0,
        y: 22,
        duration: 0.65,
        ease: 'expo.out',
        scrollTrigger: { trigger: card, start: 'top 88%', once: true },
      });
    });
  });
}

/* --------------------------------------------------------------------------
   Glass Panel, Portrait & Portal Entrance Reveals
   -------------------------------------------------------------------------- */
function initFrameReveals() {
  document.querySelectorAll('.reveal-mask').forEach((panel) => {
    gsap.from(panel, {
      opacity: 0,
      y: 26,
      scale: 0.98,
      duration: 0.8,
      ease: 'expo.out',
      scrollTrigger: { trigger: panel, start: 'top 88%', once: true },
    });
  });

  document.querySelectorAll('.team-card__media img').forEach((img) => {
    gsap.from(img, {
      scale: 1.09,
      duration: 0.92,
      ease: 'expo.out',
      scrollTrigger: { trigger: img.closest('.team-card'), start: 'top 88%', once: true },
    });
  });

  const portalCards = gsap.utils.toArray('#portals .portal-card');
  if (portalCards.length) {
    gsap.from(portalCards, {
      y: 26,
      opacity: 0,
      duration: 0.78,
      stagger: 0.09,
      ease: 'expo.out',
      scrollTrigger: { trigger: '#portals .portals-grid', start: 'top 86%', once: true },
    });
  }
}

/* --------------------------------------------------------------------------
   OPTIMIZED 60FPS ARCHITECTURAL CONSTRUCTION-SITE FOOTER CHOREOGRAPHY
   All animations start paused and run ONLY while #footerWrapper is visible.
   Exact-pin joint transforms, synchronized twin crane ropes, 3-axle truck
   circumference-matched wheels, clipped helical drum & Haus & Co prism arc.
   -------------------------------------------------------------------------- */
function initConstructionFooterScene() {
  const wrapper = document.getElementById('footerWrapper');
  const svg = document.getElementById('constructionSceneSvg');
  if (!wrapper || !svg) return;

  gsap.from('[data-footer-col]', {
    y: 28,
    opacity: 0,
    duration: 0.78,
    stagger: 0.09,
    ease: 'expo.out',
    scrollTrigger: { trigger: '#siteFooter', start: 'top 90%', once: true },
  });

  // Subtle depth parallax on distant skyline when scrolling into the footer
  gsap.fromTo(
    '#distantSkyline',
    { y: 14 },
    {
      y: 0,
      ease: 'none',
      scrollTrigger: { trigger: wrapper, start: 'top bottom', end: 'top 55%', scrub: 0.8 },
    }
  );

  const siteTimelines = [];

  // 1. Batching Silo Cyclone Rotor + Soft Rising Steam Wisps
  const siloRotor = document.getElementById('siloRotor');
  if (siloRotor) {
    const rotorState = { deg: 0 };
    siteTimelines.push(
      gsap.to(rotorState, {
        deg: 360,
        duration: 4.0,
        repeat: -1,
        ease: 'none',
        paused: true,
        onUpdate: () => {
          siloRotor.setAttribute('transform', `translate(58, 174) rotate(${rotorState.deg.toFixed(1)})`);
        },
      })
    );
  }

  siteTimelines.push(
    gsap.fromTo(
      '#siloSteam circle',
      { y: 6, opacity: 0.65, scale: 0.85 },
      {
        y: -14,
        opacity: 0,
        scale: 1.3,
        duration: 2.6,
        stagger: 0.55,
        repeat: -1,
        ease: 'sine.out',
        paused: true,
      }
    )
  );

  // 2. Tower Crane Beacon Pulse + Distant Skyline Crane Cable Bob
  siteTimelines.push(
    gsap.to(['#craneBeacon', '#craneBeaconHalo'], {
      opacity: 0.2,
      duration: 0.85,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      paused: true,
    })
  );

  siteTimelines.push(
    gsap.to('#bgCraneCable', {
      scaleY: 0.7,
      transformOrigin: '50% 0%',
      duration: 3.2,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      paused: true,
    })
  );

  // 3. Synchronized Tower Crane Trolley + Twin Hoist Ropes + Pendulum Sway
  const craneTrolley = document.getElementById('craneTrolley');
  const craneCableL = document.getElementById('craneCableL');
  const craneCableR = document.getElementById('craneCableR');
  const craneHook = document.getElementById('craneHookGroup');

  if (craneTrolley && craneCableL && craneCableR && craneHook) {
    const craneState = { x: 390, cableLen: 56, sway: -2.2 };
    const syncCrane = () => {
      craneTrolley.setAttribute('transform', `translate(${craneState.x.toFixed(1)}, 66)`);
      const hookY = (6.5 + craneState.cableLen).toFixed(1);
      craneCableL.setAttribute('y2', hookY);
      craneCableR.setAttribute('y2', hookY);
      craneHook.setAttribute('transform', `translate(0, ${hookY}) rotate(${craneState.sway.toFixed(2)})`);
    };
    syncCrane();

    siteTimelines.push(
      gsap.to(craneState, {
        sway: 2.2,
        duration: 2.2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        paused: true,
        onUpdate: syncCrane,
      })
    );

    const craneTl = gsap.timeline({ repeat: -1, paused: true, onUpdate: syncCrane });
    craneTl
      .to(craneState, { x: 536, duration: 4.4, ease: 'power2.inOut' }, 0)
      .to(craneState, { cableLen: 74, duration: 2.0, ease: 'power1.inOut' }, 2.3)
      .to(craneState, { cableLen: 44, duration: 1.9, ease: 'power2.inOut' }, 4.9)
      .to(craneState, { x: 362, duration: 4.2, ease: 'power2.inOut' }, 6.8)
      .to(craneState, { cableLen: 56, duration: 1.8, ease: 'power2.inOut' }, 10.6)
      .to(craneState, { x: 390, duration: 2.2, ease: 'power2.inOut' }, 11.2);
    siteTimelines.push(craneTl);
  }

  // 4. Layered Tropical Coconut Palm Breeze Sway (pinned cleanly to exact trunk tops)
  const palms = [
    { el: document.getElementById('palmCrown1'), x: 637, y: 162, amp: 2.6, dur: 3.2, delay: 0 },
    { el: document.getElementById('palmCrown2'), x: 958, y: 184, amp: 2.3, dur: 2.8, delay: 0.6 },
    { el: document.getElementById('palmCrown3'), x: 1396, y: 164, amp: 2.5, dur: 3.5, delay: 1.1 },
  ];
  palms.forEach(({ el, x, y, amp, dur, delay }) => {
    if (!el) return;
    const pState = { deg: -amp };
    el.setAttribute('transform', `translate(${x}, ${y}) rotate(${-amp})`);
    siteTimelines.push(
      gsap.to(pState, {
        deg: amp,
        duration: dur,
        delay,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        paused: true,
        onUpdate: () => {
          el.setAttribute('transform', `translate(${x}, ${y}) rotate(${pState.deg.toFixed(2)})`);
        },
      })
    );
  });

  // 5. Exact-Pin Sculpted Hydraulic Excavator Digging Cycle (zero joint drift!)
  const excBoom = document.getElementById('excBoom');
  const excDipper = document.getElementById('excDipper');
  const excBucket = document.getElementById('excBucket');

  if (excBoom && excDipper && excBucket) {
    const exc = { boom: 0, dipper: 0, bucket: 0 };
    const syncExcavator = () => {
      excBoom.setAttribute('transform', `translate(20, 26) rotate(${exc.boom.toFixed(2)})`);
      excDipper.setAttribute('transform', `translate(-43, -23) rotate(${exc.dipper.toFixed(2)})`);
      excBucket.setAttribute('transform', `translate(-12, 30) rotate(${exc.bucket.toFixed(2)})`);
    };
    syncExcavator();

    const excTl = gsap.timeline({ repeat: -1, repeatDelay: 0.7, paused: true, onUpdate: syncExcavator });
    excTl
      .to(exc, { boom: -13, duration: 1.25, ease: 'power2.inOut' }, 0)
      .to(exc, { dipper: 19, duration: 1.1, ease: 'power2.inOut' }, 0.15)
      .to(exc, { bucket: -32, duration: 0.65, ease: 'power2.out' }, 1.15)
      .to(exc, { boom: 10, duration: 1.45, ease: 'power2.inOut' }, 1.95)
      .to(exc, { dipper: -14, duration: 1.25, ease: 'power2.inOut' }, 2.15)
      .to(exc, { bucket: 24, duration: 0.65, ease: 'power1.inOut' }, 3.25)
      .to(exc, { boom: 0, dipper: 0, bucket: 0, duration: 1.15, ease: 'power2.inOut' }, 4.15);
    siteTimelines.push(excTl);
  }

  // 6. 3-Axle Concrete Mixer Truck Delivery Loop + Clipped Helical Drum + Haus & Co Prism Arc
  const truckPos = document.getElementById('truckPos');
  const truckFlip = document.getElementById('truckFlip');
  const truckBody = document.getElementById('truckBody');
  const wheelR1 = document.getElementById('truckWheelRear1');
  const wheelR2 = document.getElementById('truckWheelRear2');
  const wheelFront = document.getElementById('truckWheelFront');
  const drumStripes = document.getElementById('drumStripes');
  const flyingBeam = document.getElementById('flyingBeam');
  const houseWins = svg.querySelectorAll('.house-win');

  if (truckPos && truckFlip && wheelR1 && wheelR2 && wheelFront) {
    if (drumStripes) {
      const stripeState = { shift: 0 };
      siteTimelines.push(
        gsap.to(stripeState, {
          shift: 24,
          duration: 1.3,
          repeat: -1,
          ease: 'none',
          paused: true,
          onUpdate: () => {
            drumStripes.setAttribute('transform', `translate(${stripeState.shift.toFixed(1)}, 0)`);
          },
        })
      );
    }

    if (truckBody) {
      const bodyState = { y: 0 };
      siteTimelines.push(
        gsap.to(bodyState, {
          y: -1.1,
          duration: 0.22,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          paused: true,
          onUpdate: () => {
            truckBody.setAttribute('transform', `translate(0, ${bodyState.y.toFixed(2)})`);
          },
        })
      );
    }

    // Exact circumference rotation sync for 10px radius tires (360 / (2*PI*10) = 5.7296 deg/px)
    const START_X = 320;
    const END_X = 816;
    const DEG_PER_PX = 360 / (2 * Math.PI * 10);

    const truckState = { x: START_X, scaleX: 1, wheelDeg: 0 };
    let prevX = START_X;

    const syncTruck = () => {
      const dx = truckState.x - prevX;
      prevX = truckState.x;
      truckState.wheelDeg += dx * DEG_PER_PX * (truckState.scaleX >= 0 ? 1 : -1);

      truckPos.setAttribute('transform', `translate(${truckState.x.toFixed(1)}, 210)`);
      truckFlip.setAttribute(
        'transform',
        `translate(62, 0) scale(${truckState.scaleX.toFixed(4)}, 1) translate(-62, 0)`
      );
      const degStr = truckState.wheelDeg.toFixed(1);
      wheelR1.setAttribute('transform', `translate(22, 54) rotate(${degStr})`);
      wheelR2.setAttribute('transform', `translate(46, 54) rotate(${degStr})`);
      wheelFront.setAttribute('transform', `translate(100, 54) rotate(${degStr})`);
    };
    syncTruck();

    const beamState = { x: 274, y: 162, rot: 0, opacity: 0 };
    const syncBeam = () => {
      if (!flyingBeam) return;
      flyingBeam.setAttribute(
        'transform',
        `translate(${beamState.x.toFixed(1)}, ${beamState.y.toFixed(1)}) rotate(${beamState.rot.toFixed(1)})`
      );
      flyingBeam.setAttribute('opacity', beamState.opacity.toFixed(3));
    };
    syncBeam();

    const roadTl = gsap.timeline({ repeat: -1, repeatDelay: 0.75, paused: true });

    // Graceful parabolic Haus & Co stacked-diamond prism arc from Supply Hub into Modernist Villa
    roadTl
      .set(beamState, { x: 274, y: 162, rot: 0, opacity: 0, onUpdate: syncBeam }, 0)
      .to(beamState, { opacity: 1, duration: 0.16, onUpdate: syncBeam }, 0.25)
      .to(beamState, { x: 1110, duration: 2.4, ease: 'power1.inOut', onUpdate: syncBeam }, 0.25)
      .to(beamState, { y: 34, duration: 1.2, ease: 'power2.out', onUpdate: syncBeam }, 0.25)
      .to(beamState, { y: 126, duration: 1.2, ease: 'power2.in', onUpdate: syncBeam }, 1.45)
      .to(beamState, { rot: 360, duration: 2.4, ease: 'none', onUpdate: syncBeam }, 0.25)
      .to(beamState, { opacity: 0, duration: 0.2, onUpdate: syncBeam }, 2.52);

    // Drive Left -> Right along clear highway to Villa (320 -> 816)
    roadTl.to(truckState, {
      x: END_X,
      duration: 5.0,
      ease: 'power1.inOut',
      onUpdate: syncTruck,
    }, 0.55);

    // Panoramic villa windows illuminate warm golden evening light on arrival
    roadTl
      .to(houseWins, { fill: '#F0D56A', duration: 0.55, stagger: 0.14, ease: 'power2.out' }, 5.65)
      .to(houseWins, { opacity: 1, duration: 0.9 }, 6.2);

    // Flip around smoothly -> return to Supply Hub -> flip forward
    roadTl
      .to(truckState, { scaleX: -1, duration: 0.36, ease: 'power2.inOut', onUpdate: syncTruck }, 7.25)
      .to(truckState, { x: START_X, duration: 4.8, ease: 'power1.inOut', onUpdate: syncTruck }, 7.7)
      .to(houseWins, { fill: '#F3E6BE', duration: 0.75, ease: 'power2.inOut' }, 9.9)
      .to(truckState, { scaleX: 1, duration: 0.36, ease: 'power2.inOut', onUpdate: syncTruck }, 12.6);

    siteTimelines.push(roadTl);
  }

  ScrollTrigger.create({
    trigger: wrapper,
    start: 'top bottom',
    end: 'bottom top',
    onEnter: () => siteTimelines.forEach((t) => t.play()),
    onEnterBack: () => siteTimelines.forEach((t) => t.play()),
    onLeave: () => siteTimelines.forEach((t) => t.pause()),
    onLeaveBack: () => siteTimelines.forEach((t) => t.pause()),
  });
}

/* --------------------------------------------------------------------------
   Interactive Sri Lanka Regions Accordion
   -------------------------------------------------------------------------- */
function initRegionAccordion({ reducedMotion }) {
  const triggers = Array.from(document.querySelectorAll('[data-region-trigger]'));
  if (!triggers.length) return;

  triggers.forEach((trigger) => {
    const panel = trigger.nextElementSibling;
    if (!panel) return;

    trigger.addEventListener('click', () => {
      const isOpen = trigger.getAttribute('aria-expanded') === 'true';

      triggers.forEach((other) => {
        if (other !== trigger && other.getAttribute('aria-expanded') === 'true') {
          other.setAttribute('aria-expanded', 'false');
          const otherPanel = other.nextElementSibling;
          if (otherPanel) {
            gsap.to(otherPanel, { height: 0, opacity: 0, duration: reducedMotion ? 0.01 : 0.3, ease: 'power2.inOut' });
          }
        }
      });

      trigger.setAttribute('aria-expanded', String(!isOpen));

      if (!isOpen) {
        gsap.set(panel, { height: 'auto' });
        const fullHeight = panel.offsetHeight;
        gsap.fromTo(
          panel,
          { height: 0, opacity: 0 },
          { height: fullHeight, opacity: 1, duration: reducedMotion ? 0.01 : 0.42, ease: 'expo.out' }
        );
      } else {
        gsap.to(panel, { height: 0, opacity: 0, duration: reducedMotion ? 0.01 : 0.3, ease: 'power2.inOut' });
      }
    });
  });
}
