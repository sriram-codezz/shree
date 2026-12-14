(() => {
  'use strict';

  const CONFIG = {
    speed: 1,
    eyebrowText: 'Portfolio 2026',
    titleLines: ['Shree', 'Codezz'],
    decor: true,
    keepDecor: false,
    focusY: 0.55,
    overviewScale: 0.36,
    cardRadius: 28,
    blurMaxFlight: 3,
    blurMaxWhip: 12
  };

  const root = document.documentElement;
  const stageEl = document.getElementById('intro-stage');
  const sheetEl = document.getElementById('intro-sheet');
  const uiEl = document.getElementById('intro-ui');
  const fogEl = document.getElementById('intro-fog');
  const tiltShiftEl = document.getElementById('intro-tiltshift');
  const blurEl = document.getElementById('intro-blur');
  const eyebrowEl = document.getElementById('intro-eyebrow');
  const eyebrowTextEl = document.getElementById('intro-eyebrow-text');
  const titleEl = document.getElementById('intro-display-title');
  const line1El = document.getElementById('intro-title-line-1');
  const line2El = document.getElementById('intro-title-line-2');
  const skipBtn = document.getElementById('intro-skip');

  const cleanupClasses = () => {
    root.classList.remove('is-intro', 'intro-pending', 'intro-lite');
    if (uiEl && uiEl.parentNode) uiEl.remove();
  };

  if (!root.classList.contains('is-intro') || !stageEl || !sheetEl || typeof window.gsap === 'undefined') {
    cleanupClasses();
    return;
  }

  try {
    sessionStorage.setItem('shree_intro_seen', '1');
  } catch {}

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);

  const isLite = window.innerWidth <= 768 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  if (isLite) {
    root.classList.add('intro-lite');
  }

  if (eyebrowTextEl) eyebrowTextEl.textContent = CONFIG.eyebrowText;
  if (line1El) line1El.textContent = CONFIG.titleLines[0] || '';
  if (line2El) line2El.textContent = CONFIG.titleLines[1] || '';

  // Force all scroll-reveal elements visible during the fly-through
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));

  // Wait for fonts + images (capped at 1.5s) before measuring and playing
  const waitForReady = async () => {
    const imgs = Array.from(sheetEl.querySelectorAll('img'));
    imgs.forEach((img) => {
      img.setAttribute('loading', 'eager');
    });

    const fontReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const imgPromises = imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      if (typeof img.decode === 'function') {
        return img.decode().catch(() => {});
      }
      return new Promise((res) => {
        img.addEventListener('load', res, { once: true });
        img.addEventListener('error', res, { once: true });
      });
    });

    await Promise.race([
      Promise.all([fontReady, ...imgPromises]),
      new Promise((res) => setTimeout(res, 1500))
    ]);
  };

  const buildPopSpec = () => {
    const heroEls = [
      { el: document.querySelector('.site-header'), z: 220 },
      { el: document.querySelector('.hero-kicker'), z: 160 },
      { el: document.querySelector('.hero-title'), z: 120, isH1: true },
      { el: document.querySelector('.hero-subtitle'), z: 80 },
      { el: document.querySelector('.hero-cta-row'), z: 90 }
    ].filter((item) => item.el);

    const rawNonHero = [];
    document.querySelectorAll('main section h2').forEach((el) => rawNonHero.push({ el, z: 140 }));
    document.querySelectorAll('.project-card').forEach((el, idx) => {
      rawNonHero.push({ el, z: idx % 2 === 0 ? 85 : 55 });
    });
    const iconHeights = [150, 120, 165, 110, 140];
    document.querySelectorAll('.bento-icon').forEach((el, idx) => {
      rawNonHero.push({ el, z: iconHeights[idx % iconHeights.length] });
    });
    const chipHeights = [75, 130, 95, 160, 80, 145, 115, 175, 105];
    Array.from(document.querySelectorAll('.skill-chip-list li')).slice(0, 9).forEach((el, idx) => {
      rawNonHero.push({ el, z: chipHeights[idx] });
    });
    document.querySelectorAll('.timeline-item, .achievement-card').forEach((el) => rawNonHero.push({ el, z: 60 }));
    const communityEl = document.querySelector('.community-band');
    if (communityEl) rawNonHero.push({ el: communityEl, z: 65 });
    document.querySelectorAll('.contact-actions .btn-dark-pill, .contact-actions .btn-light-pill, .contact-link-tile').forEach((el) => {
      rawNonHero.push({ el, z: 90 });
    });

    const maxNonHero = isLite ? Math.max(0, 20 - heroEls.length) : rawNonHero.length;
    const zScale = isLite ? 0.5 : 1;

    const nonHeroEls = rawNonHero.slice(0, maxNonHero).map((item) => ({
      el: item.el,
      z: Math.round(item.z * zScale)
    }));

    heroEls.forEach((item) => {
      item.z = Math.round(item.z * zScale);
      item.el.dataset.z = String(item.z);
    });
    nonHeroEls.forEach((item) => {
      item.el.dataset.z = String(item.z);
    });

    return { heroEls, nonHeroEls };
  };

  const applyPreserve3D = (popItems) => {
    const marked = [];
    popItems.forEach(({ el }) => {
      let cur = el.parentElement;
      while (cur && cur !== sheetEl) {
        if (!cur.classList.contains('intro-3d')) {
          cur.classList.add('intro-3d');
          marked.push(cur);
        }
        cur = cur.parentElement;
      }
    });
    return marked;
  };

  const createDecorChips = (heroEl) => {
    if (!CONFIG.decor || isLite || !heroEl) return [];
    const specs = [
      { label: '</>', left: '5%', top: '12%', rot: -10, z: 180, dur: 3.4 },
      { label: '{ }', left: '88%', top: '15%', rot: 12, z: 160, dur: 4.1 },
      { label: '>_', left: '9%', top: '62%', rot: 8, z: 120, dur: 3.8 },
      { label: '⚡', left: '86%', top: '58%', rot: -9, z: 150, dur: 4.5 },
      { label: '★', left: '16%', top: '10%', rot: 14, z: 195, dur: 3.2 }
    ];
    const chips = [];
    const idleTweens = [];

    specs.forEach((spec) => {
      const chip = document.createElement('div');
      chip.className = 'intro-decor-chip';
      chip.textContent = spec.label;
      chip.style.left = spec.left;
      chip.style.top = spec.top;
      chip.dataset.z = String(spec.z);
      heroEl.appendChild(chip);

      gsap.set(chip, { z: spec.z, rotation: spec.rot });
      const tw = gsap.to(chip, {
        y: '+=12',
        rotation: spec.rot + (spec.rot > 0 ? 4 : -4),
        duration: spec.dur,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      });
      chips.push(chip);
      idleTweens.push(tw);
    });

    return { chips, idleTweens };
  };

  waitForReady().then(() => {
    const gsap = window.gsap;
    const vh = window.innerHeight || 900;
    const clientW = document.documentElement.clientWidth || window.innerWidth;

    stageEl.style.perspective = `${Math.round(1.2 * vh)}px`;
    sheetEl.style.width = `${clientW}px`;

    const headerEl = document.querySelector('.site-header');
    const heroSection = document.querySelector('.hero');
    const headerH = headerEl ? headerEl.offsetHeight : 0;
    const heroSecH = heroSection ? heroSection.offsetHeight : vh * 0.85;

    // Combined top hero + header sheet acts as the hero card container
    const heroTop = 0;
    const heroHeight = headerH + heroSecH;
    const docHeight = sheetEl.scrollHeight;

    const FOCUS_Y = CONFIG.focusY * vh;
    const Y_open = heroTop + 0.7 * heroHeight;
    const Y_overview = docHeight - ((0.90 - CONFIG.focusY) * vh) / CONFIG.overviewScale;
    const S_card = Math.min(0.75, Math.max(isLite ? 0.54 : 0.35, (0.55 * vh) / heroHeight));
    const cardClipH = Math.min(heroHeight, (0.55 * vh) / S_card);
    const Y_card = heroTop + ((0.55 - 0.41) * vh) / S_card;

    const cardFrameEl = document.createElement('div');
    cardFrameEl.className = 'intro-card-frame';
    cardFrameEl.setAttribute('aria-hidden', 'true');
    cardFrameEl.style.height = `${cardClipH.toFixed(1)}px`;
    cardFrameEl.style.borderRadius = `${(CONFIG.cardRadius / S_card).toFixed(1)}px`;
    sheetEl.insertBefore(cardFrameEl, sheetEl.firstChild);

    const { heroEls, nonHeroEls } = buildPopSpec();
    const marked3D = applyPreserve3D([...heroEls, ...nonHeroEls]);
    const decorState = createDecorChips(heroSection);
    const decorChips = decorState.chips || [];
    const decorTweens = decorState.idleTweens || [];

    const nonHeroSetters = nonHeroEls.map((item) => ({
      z: item.z,
      setZ: gsap.quickSetter(item.el, 'z', 'px')
    }));

    const cam = {
      y: Y_open,
      tilt: 62,
      z: 260,
      s: 1,
      pop: 1,
      blur: 0,
      clip: 0
    };

    let prevY = cam.y;
    let prevTime = 0;
    let smoothedBlur = 0;
    let lastPop = -1;
    let lastClipKey = '';
    let lastTiltKey = '';
    let lastBlurStr = '';
    let finished = false;
    let tl = null;
    let skipTween = null;

    const applyCamera = () => {
      sheetEl.style.transform =
        `translate3d(0, ${FOCUS_Y.toFixed(2)}px, ${cam.z.toFixed(2)}px) ` +
        `rotateX(${cam.tilt.toFixed(3)}deg) ` +
        `scale(${cam.s.toFixed(5)}) ` +
        `translate3d(0, ${(-cam.y).toFixed(2)}px, 0)`;

      if (Math.abs(cam.pop - lastPop) > 0.0005) {
        lastPop = cam.pop;
        for (let i = 0; i < nonHeroSetters.length; i += 1) {
          nonHeroSetters[i].setZ(nonHeroSetters[i].z * cam.pop);
        }
      }

      if (cam.clip <= 0.001) {
        if (lastClipKey !== '') {
          lastClipKey = '';
          sheetEl.style.clipPath = '';
        }
      } else {
        const bottomInset = Math.max(0, docHeight - cardClipH) * cam.clip;
        const radius = (CONFIG.cardRadius * cam.clip) / Math.max(0.2, cam.s);
        const nextClip = `inset(0px 0px ${bottomInset.toFixed(1)}px 0px round ${radius.toFixed(1)}px)`;
        if (nextClip !== lastClipKey) {
          lastClipKey = nextClip;
          sheetEl.style.clipPath = nextClip;
        }
      }

      const tiltFactor = Math.min(1, Math.max(0, cam.tilt / 50));
      const tiltKey = tiltFactor.toFixed(3);
      if (tiltKey !== lastTiltKey) {
        lastTiltKey = tiltKey;
        if (fogEl) fogEl.style.opacity = tiltKey;
        if (tiltShiftEl && !isLite) tiltShiftEl.style.opacity = tiltKey;
      }

      // Motion blur from camera screen-space velocity (quantized to reduce blur kernel churn)
      if (blurEl && !isLite) {
        const now = tl ? tl.time() : 0;
        const dt = Math.max(0.016, Math.abs(now - prevTime));
        const vel = Math.abs(cam.y - prevY) * cam.s / dt;
        prevY = cam.y;
        prevTime = now;

        const isWhip = now >= 6.4 && now <= 8.7;
        const cap = isWhip ? CONFIG.blurMaxWhip : CONFIG.blurMaxFlight;
        const divisor = isWhip ? 220 : 480;
        const rawBlur = cam.tilt < 2 && Math.abs(cam.s - 1) < 0.02 && vel < 40
          ? 0
          : Math.min(cap, vel / divisor);
        const lerpAlpha = isWhip ? 0.34 : 0.24;
        smoothedBlur += (rawBlur - smoothedBlur) * lerpAlpha;
        if (smoothedBlur < 0.08) smoothedBlur = 0;
        cam.blur = smoothedBlur;
        const qBlur = Math.round(smoothedBlur * 4) / 4;
        const bf = qBlur > 0 ? `blur(${qBlur}px)` : 'none';
        if (bf !== lastBlurStr) {
          lastBlurStr = bf;
          blurEl.style.backdropFilter = bf;
          blurEl.style.webkitBackdropFilter = bf;
        }
      }
    };

    const completeCleanup = () => {
      if (finished) return;
      finished = true;

      decorTweens.forEach((tw) => tw.kill());
      decorChips.forEach((chip) => chip.remove());
      if (cardFrameEl.parentNode) cardFrameEl.remove();

      const allEls = [
        stageEl,
        sheetEl,
        ...heroEls.map((i) => i.el),
        ...nonHeroEls.map((i) => i.el)
      ];
      gsap.set(allEls, { clearProps: 'all' });
      sheetEl.style.willChange = '';
      stageEl.style.perspective = '';
      marked3D.forEach((el) => el.classList.remove('intro-3d'));

      cleanupClasses();
      window.scrollTo(0, 0);
      document.querySelectorAll('.pill-nav .nav-link').forEach((l) => l.classList.remove('is-active'));
    };

    // Initialize hero pop-out heights before fade-in
    heroEls.forEach((item) => {
      if (item.isH1) {
        gsap.set(item.el, { z: item.z, y: -40, clipPath: 'inset(0 0 100% 0)' });
      } else {
        gsap.set(item.el, { z: item.z });
      }
    });

    applyCamera();

    // Build single GSAP master timeline at exact 0.00 - 10.80s reference timing
    tl = gsap.timeline({
      paused: true,
      onUpdate: applyCamera,
      onComplete: completeCleanup
    });

    // Fade sheet in over 150ms (no FOUC)
    root.classList.remove('intro-pending');
    tl.fromTo(sheetEl, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'power1.out' }, 0);

    // 0.00 - 0.65s OPEN: hero layers drop flat in a stagger + H1 clip reveal
    const nonH1Hero = heroEls.filter((i) => !i.isH1).map((i) => i.el);
    const h1Item = heroEls.find((i) => i.isH1);

    tl.to(nonH1Hero, { z: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05 }, 0);
    if (h1Item) {
      tl.to(h1Item.el, {
        z: 0,
        y: 0,
        clipPath: 'inset(0 0 0% 0)',
        duration: 0.65,
        ease: 'expo.out'
      }, 0.05);
    }

    // Camera Z
    tl.to(cam, { z: 0, duration: 0.9, ease: 'power3.out' }, 0);

    // Camera Tilt
    tl.to(cam, { tilt: 56, duration: 0.9, ease: 'power2.out' }, 0)
      .to(cam, { tilt: 50, duration: 3.7, ease: 'sine.inOut' }, 0.9)
      .to(cam, { tilt: 0, duration: 1.6, ease: 'power2.inOut' }, 4.6);

    // Camera Y with smooth hyperbolic landing curve so 8.30s sits at ~18% vh and 8.75s half-covers title line 2 (~31% vh)
    const Y_whipMid = Y_overview + 0.55 * (Y_card - Y_overview);
    const u830 = (8.30 - 7.45) / (9.30 - 7.45);
    const pScale830 = 0.5 * (1 - Math.cos(Math.PI * ((8.30 - 6.55) / 2.75)));
    const S_830 = CONFIG.overviewScale + (S_card - CONFIG.overviewScale) * pScale830;
    const Y_land18 = heroTop + ((0.55 - 0.18) * vh) / S_830;
    const r830 = Math.min(0.95, Math.max(0.65, (Y_whipMid - Y_land18) / Math.max(1, Y_whipMid - Y_card)));
    const landK = Math.max(1.5, (r830 - u830) / (u830 * (1 - r830)));
    const landEase = (u) => ((landK + 1) * u) / (landK * u + 1);

    tl.to(cam, { y: Y_overview, duration: 5.9, ease: 'power2.inOut' }, 0.3)
      .to(cam, { y: Y_whipMid, duration: 0.9, ease: 'power3.in' }, 6.55)
      .to(cam, { y: Y_card, duration: 1.85, ease: landEase }, 7.45)
      .to(cam, { y: FOCUS_Y, duration: 0.9, ease: 'power3.inOut' }, 9.9);

    // Camera Scale
    tl.to(cam, { s: CONFIG.overviewScale, duration: 1.6, ease: 'power2.inOut' }, 4.6)
      .to(cam, { s: S_card, duration: 2.75, ease: 'power2.inOut' }, 6.55)
      .to(cam, { s: 1, duration: 0.9, ease: 'power3.inOut' }, 9.9);

    // Pop-out layers
    tl.to(cam, { pop: 0.15, duration: 1.6, ease: 'power2.inOut' }, 4.6)
      .to(cam, { pop: 0.7, duration: 1.2, ease: 'power2.in' }, 6.2)
      .to(cam, { pop: 0, duration: 0.9, ease: 'power2.out' }, 7.4);

    // Card clip & crisp hero card frame (starts only after pop = 0 at 8.3s)
    tl.to(cam, { clip: 1, duration: 0.7, ease: 'power2.inOut' }, 8.3)
      .to(cam, { clip: 0, duration: 0.9, ease: 'power3.inOut' }, 9.9);
    tl.to(cardFrameEl, { opacity: 1, duration: 0.5, ease: 'power2.out' }, 8.3)
      .to(cardFrameEl, { opacity: 0, duration: 0.45, ease: 'power2.in' }, 9.9);

    // Reveal title block only once card is covering [16%..] (invisible behind card until uncovered), then exit cleanly
    if (eyebrowEl) {
      tl.to(eyebrowEl, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 8.1)
        .to(eyebrowEl, { opacity: 0, y: -24, duration: 0.45, ease: 'power2.in' }, 9.9);
    }
    if (titleEl) {
      tl.set(titleEl, { opacity: 1 }, 8.05)
        .to(titleEl, { opacity: 0, y: -32, duration: 0.45, ease: 'power2.in' }, 9.9);
    }

    if (!CONFIG.keepDecor && decorChips.length > 0) {
      tl.to(decorChips, { opacity: 0, duration: 0.4, ease: 'power2.in' }, 9.9);
    }

    tl.timeScale(CONFIG.speed);
    tl.play(0);

    // Expose timeline hook for verification/inspection
    window.__SHREE_INTRO__ = { tl, cam, CONFIG };

    const triggerSkip = (e) => {
      if (finished || skipTween) return;
      if (e && e.type === 'keydown' && e.key !== 'Escape') return;
      if (tl) tl.kill();

      if (eyebrowEl) gsap.to(eyebrowEl, { opacity: 0, y: -20, duration: 0.35, ease: 'power2.in' });
      if (titleEl) gsap.to(titleEl, { opacity: 0, y: -20, duration: 0.35, ease: 'power2.in' });
      if (skipBtn) gsap.to(skipBtn, { opacity: 0, duration: 0.25 });
      gsap.to(cardFrameEl, { opacity: 0, duration: 0.25 });
      if (!CONFIG.keepDecor && decorChips.length > 0) {
        gsap.to(decorChips, { opacity: 0, duration: 0.35 });
      }
      heroEls.forEach((item) => {
        gsap.to(item.el, { z: 0, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.45, ease: 'power2.out' });
      });

      skipTween = gsap.to(cam, {
        y: FOCUS_Y,
        tilt: 0,
        z: 0,
        s: 1,
        pop: 0,
        blur: 0,
        clip: 0,
        duration: 0.7,
        ease: 'power3.inOut',
        onUpdate: applyCamera,
        onComplete: completeCleanup
      });
    };

    if (skipBtn) {
      skipBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerSkip(e);
      });
    }
    window.addEventListener('keydown', triggerSkip, { passive: true });
    stageEl.addEventListener('click', triggerSkip, { once: true });
    window.addEventListener('wheel', triggerSkip, { once: true, passive: true });
    window.addEventListener('touchstart', triggerSkip, { once: true, passive: true });
  });
})();
