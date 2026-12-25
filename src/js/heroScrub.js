/**
 * heroScrub.js
 * Pure-White Luxury House Splash Screen + Scroll-Controlled Video Hero +
 * Still-Hold Macro Zoom & Advanced 3D Aperture Merge into Pure White (#FFFFFF).
 * (Skip Intro button and caption card backgrounds removed per request)
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { splitElement } from './splitText.js';

export const HERO_SCROLL_LENGTH = '+=420%';

const VIDEO_DURATION_FALLBACK = 10.0;
const CANVAS_FRAME_COUNT = 96;

let activeObjectUrl = null;
let rafLoopId = null;

function isMobileSafariOrTouchWebKit() {
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(ua);
  return isIOS || (isSafari && window.matchMedia('(pointer: coarse)').matches);
}

function createCanvasSequenceController(canvas, heroCard) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const images = new Array(CANVAS_FRAME_COUNT).fill(null);
  let lastDrawnIndex = -1;
  let active = false;

  function drawCover(img) {
    if (!ctx || !img || !img.naturalWidth) return;
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = heroCard.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    if (lastDrawnIndex >= 0) {
      const img = findNearestLoaded(lastDrawnIndex);
      if (img) drawCover(img);
    }
  }

  function findNearestLoaded(targetIdx) {
    if (images[targetIdx]) return images[targetIdx];
    for (let offset = 1; offset < CANVAS_FRAME_COUNT; offset += 1) {
      if (targetIdx - offset >= 0 && images[targetIdx - offset]) return images[targetIdx - offset];
      if (targetIdx + offset < CANVAS_FRAME_COUNT && images[targetIdx + offset]) {
        return images[targetIdx + offset];
      }
    }
    return null;
  }

  function loadFrame(index) {
    return new Promise((resolve) => {
      if (images[index]) return resolve(images[index]);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        images[index] = img;
        if (active && (index === 0 || Math.abs(index - lastDrawnIndex) <= 2)) drawCover(img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = `./media/frames/frame-${String(index + 1).padStart(3, '0')}.webp`;
    });
  }

  async function preloadProgressive(onFirstFrameReady, onProgress) {
    let loadedFrames = 0;
    const trackLoad = async (index) => {
      const res = await loadFrame(index);
      loadedFrames += 1;
      onProgress?.(Math.min(1, loadedFrames / CANVAS_FRAME_COUNT));
      return res;
    };

    await trackLoad(0);
    resizeCanvas();
    drawCover(images[0]);
    onFirstFrameReady?.();

    const ordered = [];
    const seen = new Set([0]);
    const pushIfNew = (i) => {
      if (i >= 0 && i < CANVAS_FRAME_COUNT && !seen.has(i)) {
        seen.add(i);
        ordered.push(i);
      }
    };
    pushIfNew(CANVAS_FRAME_COUNT - 1);
    for (const step of [8, 4, 2, 1]) {
      for (let i = 0; i < CANVAS_FRAME_COUNT; i += step) pushIfNew(i);
    }
    for (let i = 0; i < ordered.length; i += 6) {
      await Promise.all(ordered.slice(i, i + 6).map(trackLoad));
    }
  }

  let preloadPromise = null;

  return {
    activate(onFirstFrameReady, onProgress) {
      if (active) return preloadPromise || Promise.resolve();
      active = true;
      heroCard.classList.add('use-canvas');
      window.addEventListener('resize', resizeCanvas, { passive: true });
      preloadPromise = preloadProgressive(onFirstFrameReady, onProgress);
      return preloadPromise;
    },
    renderProgress(progress) {
      if (!active) return;
      const idx = Math.max(0, Math.min(CANVAS_FRAME_COUNT - 1, Math.round(progress * (CANVAS_FRAME_COUNT - 1))));
      if (idx === lastDrawnIndex && images[idx]) return;
      lastDrawnIndex = idx;
      const img = findNearestLoaded(idx);
      if (img) drawCover(img);
    },
  };
}

function dismissPreloader(preloader, fillEl) {
  if (!preloader || preloader.dataset.dismissed === 'true') return;
  preloader.dataset.dismissed = 'true';

  const tl = gsap.timeline({
    onComplete: () => {
      preloader.style.display = 'none';
      document.body.classList.remove('is-loading');
      ScrollTrigger.refresh(true);
    },
  });

  if (fillEl) tl.to(fillEl, { scaleX: 1, duration: 0.35, ease: 'power3.out' }, 0);
  tl.to('.preloader__inner', { y: -18, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0.2);
  tl.to(preloader, {
    clipPath: 'inset(0% 0% 100% 0%)',
    duration: 0.78,
    ease: 'expo.inOut',
  }, 0.32);
}

function preloadAllDocumentImages(onProgress) {
  const imgs = Array.from(document.images);
  if (!imgs.length) {
    onProgress?.(1);
    return Promise.resolve();
  }

  let settled = 0;
  const markDone = () => {
    settled += 1;
    onProgress?.(Math.min(1, settled / imgs.length));
  };

  return Promise.all(
    imgs.map((img) => {
      // Ensure lazy-loaded offscreen images actually download while splash is visible
      if (img.loading === 'lazy') {
        img.loading = 'eager';
      }
      if (img.complete && img.naturalWidth > 0) {
        markDone();
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        const finish = () => {
          markDone();
          resolve();
        };
        img.addEventListener('load', finish, { once: true });
        img.addEventListener('error', finish, { once: true });
      });
    })
  );
}

async function fetchVideoWithProgress(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const totalHeader = res.headers.get('content-length');
  const totalBytes = totalHeader ? Number(totalHeader) : 0;

  if (!res.body || typeof res.body.getReader !== 'function') {
    const blob = await res.blob();
    onProgress?.(1);
    return blob;
  }

  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      if (totalBytes > 0) {
        onProgress?.(Math.min(0.96, received / totalBytes));
      } else {
        // Smooth asymptotic estimate if Content-Length header is absent
        onProgress?.(Math.min(0.92, 1 - Math.exp(-received / 2_500_000)));
      }
    }
  }

  onProgress?.(0.98);
  return new Blob(chunks, { type: 'video/mp4' });
}

export function initHeroScrub({ reducedMotion = false } = {}) {
  const preloader = document.getElementById('preloader');
  const preloaderFill = document.getElementById('preloaderFill');
  const heroSection = document.getElementById('heroSection');
  const heroStage = document.getElementById('heroStage');
  const heroCard = document.getElementById('heroCard');
  const heroMediaInner = document.getElementById('heroMediaInner');
  const heroCanvasReveal = document.getElementById('heroCanvasReveal');
  const heroPoster = document.getElementById('heroPoster');
  const heroVideo = document.getElementById('heroVideo');
  const heroCanvas = document.getElementById('heroCanvas');
  const heroFinale = document.getElementById('heroFinale');
  const heroWordmark = document.getElementById('heroWordmark');
  const heroTagline = document.getElementById('heroTagline');
  const heroFinaleActions = document.getElementById('heroFinaleActions');
  const heroScrollCue = document.getElementById('heroScrollCue');
  const nav = document.getElementById('siteNav');

  if (!heroSection || !heroStage || !heroCard) return;

  if (reducedMotion) {
    document.body.classList.remove('is-loading');
    if (preloader) preloader.style.display = 'none';
    if (heroPoster) heroPoster.src = './media/hero-end-poster.webp';
    if (heroVideo) heroVideo.style.display = 'none';
    if (nav) {
      nav.classList.add('is-scrolled');
    }
    return;
  }

  // Smooth luxury splash entrance + real weighted asset progress bar
  gsap.from('.preloader__inner', {
    y: 22,
    opacity: 0,
    scale: 0.96,
    duration: 0.7,
    ease: 'expo.out',
  });

  const progressState = { video: 0, images: 0, shell: 0 };
  const updatePreloaderBar = () => {
    if (!preloaderFill) return;
    const weighted =
      progressState.video * 0.65 +
      progressState.images * 0.25 +
      progressState.shell * 0.10;
    const scale = Math.max(0.08, Math.min(0.99, weighted));
    gsap.to(preloaderFill, {
      scaleX: scale,
      duration: 0.25,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };
  updatePreloaderBar();

  const minSplashElapsed = new Promise((r) => window.setTimeout(r, 450));

  const allImagesPromise = preloadAllDocumentImages((ratio) => {
    progressState.images = ratio;
    updatePreloaderBar();
  });

  const shellReadyPromise = Promise.all([
    document.fonts?.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((r) => window.addEventListener('load', r, { once: true })),
  ]).then(() => {
    progressState.shell = 1;
    updatePreloaderBar();
  });

  let mediaReadyResolve = null;
  const mediaReadyPromise = new Promise((r) => {
    mediaReadyResolve = r;
  });

  Promise.all([minSplashElapsed, mediaReadyPromise, allImagesPromise, shellReadyPromise]).then(() => {
    dismissPreloader(preloader, preloaderFill);
  });

  // Video / Canvas Scrubbing Engine
  const canvasController = createCanvasSequenceController(heroCanvas, heroCard);
  let usingCanvasFallback = isMobileSafariOrTouchWebKit();
  let videoDuration = VIDEO_DURATION_FALLBACK;
  let videoReady = false;
  let targetProgress = 0;
  let currentProgress = 0;
  let slowSeekStrikes = 0;

  if (usingCanvasFallback) {
    canvasController
      .activate(null, (ratio) => {
        progressState.video = ratio;
        updatePreloaderBar();
      })
      .then(() => {
        progressState.video = 1;
        updatePreloaderBar();
        mediaReadyResolve?.();
      });
  } else if (heroVideo) {
    const isNarrow = window.innerWidth < 768;
    const videoUrl = isNarrow ? './media/hero-mobile.mp4' : './media/hero-desktop.mp4';

    const attachReadyVideoBlob = (blobUrl) =>
      new Promise((resolve) => {
        const onReady = () => {
          if (heroVideo.duration && Number.isFinite(heroVideo.duration)) {
            videoDuration = heroVideo.duration;
          }
          heroVideo.currentTime = 0;
          heroVideo.pause();
          videoReady = true;
          progressState.video = 1;
          updatePreloaderBar();
          resolve();
        };

        heroVideo.addEventListener('loadeddata', onReady, { once: true });
        heroVideo.addEventListener('canplaythrough', onReady, { once: true });
        heroVideo.addEventListener('error', resolve, { once: true });
        heroVideo.src = blobUrl;
        heroVideo.load();
      });

    fetchVideoWithProgress(videoUrl, (ratio) => {
      progressState.video = ratio;
      updatePreloaderBar();
    })
      .then(async (blob) => {
        const blobUrl = URL.createObjectURL(blob);
        activeObjectUrl = blobUrl;
        await attachReadyVideoBlob(blobUrl);
        mediaReadyResolve?.();
      })
      .catch(() => {
        // Fallback to native video element stream or 96-frame canvas sequence
        heroVideo.addEventListener(
          'canplaythrough',
          () => {
            if (heroVideo.duration && Number.isFinite(heroVideo.duration)) {
              videoDuration = heroVideo.duration;
            }
            videoReady = true;
            heroVideo.pause();
            progressState.video = 1;
            updatePreloaderBar();
            mediaReadyResolve?.();
          },
          { once: true }
        );
        heroVideo.addEventListener(
          'error',
          () => {
            usingCanvasFallback = true;
            canvasController
              .activate(null, (ratio) => {
                progressState.video = ratio;
                updatePreloaderBar();
              })
              .then(() => {
                progressState.video = 1;
                updatePreloaderBar();
                mediaReadyResolve?.();
              });
          },
          { once: true }
        );
        heroVideo.src = videoUrl;
        heroVideo.load();
      });
  } else {
    progressState.video = 1;
    updatePreloaderBar();
    mediaReadyResolve?.();
  }

  const tickMedia = () => {
    currentProgress += (targetProgress - currentProgress) * 0.2;

    if (usingCanvasFallback) {
      canvasController.renderProgress(currentProgress);
    } else if (heroVideo && videoReady && heroVideo.readyState >= 2) {
      const desiredTime = currentProgress * Math.max(0.1, videoDuration - 0.04);
      const diff = Math.abs(heroVideo.currentTime - desiredTime);

      if (diff > 0.015 && !heroVideo.seeking) {
        const seekStart = performance.now();
        try {
          if (typeof heroVideo.fastSeek === 'function' && diff > 0.45) {
            heroVideo.fastSeek(desiredTime);
          } else {
            heroVideo.currentTime = desiredTime;
          }
        } catch {
          // Ignore transient seek state
        }

        heroVideo.addEventListener(
          'seeked',
          () => {
            const elapsed = performance.now() - seekStart;
            if (elapsed > 150) {
              slowSeekStrikes += 1;
              if (slowSeekStrikes >= 8 && !usingCanvasFallback) {
                usingCanvasFallback = true;
                canvasController.activate();
              }
            } else {
              slowSeekStrikes = Math.max(0, slowSeekStrikes - 1);
            }
          },
          { once: true }
        );
      }
    }

    rafLoopId = window.requestAnimationFrame(tickMedia);
  };
  rafLoopId = window.requestAnimationFrame(tickMedia);

  // SplitText 3D setup for Finale Wordmark
  const wordmarkSplit = splitElement(heroWordmark, { mode: 'chars' });
  const captions = Array.from(document.querySelectorAll('[data-hero-caption]'));

  gsap.set(wordmarkSplit.targets, { yPercent: 120, rotateX: -40, opacity: 0, transformOrigin: '50% 100%' });
  gsap.set([heroTagline, heroFinaleActions], { y: 22, opacity: 0 });
  gsap.set('.hero-finale__mark', { scale: 0.72, rotation: -12, opacity: 0 });
  gsap.set(captions, { opacity: 0, y: 36, scale: 0.94, filter: 'blur(8px)' });

  // ==========================================================================
  // MASTER PINNED GSAP TIMELINE (0 -> 100 normalized units)
  //   00 - 66 : Video scrubs 0s -> 10s + pure backgroundless floating captions
  //   66 - 80 : Still-Hold Finale -> macro Ken Burns push + 3D wordmark reveal
  //   80 - 100: Seamless 3D Aperture Merge into Pure White (#FFFFFF) screen
  // ==========================================================================
  const videoProxy = { progress: 0 };

  const heroTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: heroSection,
      start: 'top top',
      end: HERO_SCROLL_LENGTH,
      pin: heroStage,
      scrub: 0.45,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (heroFinale) heroFinale.classList.toggle('is-interactive', self.progress > 0.7);
        heroCard.classList.toggle('has-elevation', self.progress > 0.84);
        if (nav) {
          nav.classList.toggle('is-scrolled', self.progress > 0.85);
        }
      },
    },
  });

  heroTl.to(heroScrollCue, { opacity: 0, y: -16, duration: 4.5, ease: 'power2.out' }, 0);

  heroTl.to(
    videoProxy,
    {
      progress: 1,
      duration: 66,
      ease: 'none',
      onUpdate: () => {
        targetProgress = videoProxy.progress;
      },
    },
    0
  );

  const captionWindows = [
    { start: 3, exit: 15.5 },
    { start: 18.5, exit: 31 },
    { start: 34, exit: 46.5 },
    { start: 49.5, exit: 62 },
  ];

  captions.forEach((cap, i) => {
    const win = captionWindows[i];
    if (!win) return;
    heroTl
      .to(
        cap,
        { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 4.2, ease: 'expo.out' },
        win.start
      )
      .to(
        cap,
        { opacity: 0, y: -28, scale: 0.96, filter: 'blur(6px)', duration: 3.8, ease: 'power2.in' },
        win.exit - 3.8
      );
  });

  // Still-Hold Finale + Macro Depth Zoom (100% backgroundless text over sunlit video)
  heroTl
    .to(heroMediaInner, { scale: 1.075, duration: 15, ease: 'power1.inOut' }, 66)
    .to(heroFinale, { opacity: 1, y: 0, duration: 3.5, ease: 'power3.out' }, 66.5)
    .to('.hero-finale__mark', { scale: 1, rotation: 0, opacity: 1, duration: 5, ease: 'expo.out' }, 67)
    .to(
      wordmarkSplit.targets,
      {
        yPercent: 0,
        rotateX: 0,
        opacity: 1,
        stagger: 0.35,
        duration: 5.5,
        ease: 'expo.out',
      },
      67.5
    )
    .to(heroTagline, { y: 0, opacity: 1, duration: 5, ease: 'power3.out' }, 71)
    .to(heroFinaleActions, { y: 0, opacity: 1, duration: 5, ease: 'power3.out' }, 73);

  // Seamless 3D Aperture Merge into Pure White Website Screen
  heroTl
    .to(heroCanvasReveal, { opacity: 1, duration: 13, ease: 'power2.inOut' }, 80)
    .to(
      heroCard,
      {
        scale: () => (window.innerWidth < 768 ? 0.92 : 0.85),
        borderRadius: () => (window.innerWidth < 768 ? '20px' : '30px'),
        rotateX: 3.2,
        yPercent: -1.5,
        duration: 10,
        ease: 'power2.in',
      },
      81
    )
    .to(
      heroCard,
      {
        rotateX: 0,
        yPercent: 1.8,
        duration: 9,
        ease: 'expo.out',
      },
      91
    )
    .to(heroMediaInner, { scale: 1.0, duration: 16, ease: 'power2.out' }, 82);

  return () => {
    if (rafLoopId) cancelAnimationFrame(rafLoopId);
    if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  };
}
