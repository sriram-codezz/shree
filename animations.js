(() => {
  'use strict';

  /**
   * ==========================================================================
   * Shree Portfolio — Animation Controller & Configuration
   * ==========================================================================
   *
   * HOW TO CONFIGURE:
   * 1. Adjust `speed` below (`1` = default, `1.5` = 1.5x faster, `0.7` = slower).
   *    You can also override any option before this script loads by defining
   *    `window.SHREE_ANIM_CONFIG = { speed: 1.2, effects: { ... } }` in HTML.
   * 2. Toggle Lenis smooth scrolling under `lenis.enabled` (`true` / `false`),
   *    or adjust `lenis.lerp` (`0.06` = floatier, `0.15` = snappier).
   * 3. Toggle any individual effect on (`true`) or off (`false`) under `effects`.
   *    Disabling an effect ensures affected elements stay cleanly visible.
   */
  const DEFAULT_CONFIG = {
    speed: 1,
    lenis: {
      enabled: true,
      cdn: 'https://cdn.jsdelivr.net/npm/lenis@1/dist/lenis.min.js',
      lerp: 0.1
    },
    effects: {
      heroLoad: true,
      floatingBob: true,
      mouseParallax: true,
      scrollTilt: true,
      sectionReveals: true,
      projectFilters: true,
      skillsParallax: true,
      galleryMotion: true,
      timelineDraw: true,
      shineSweep: true,
      hoverMicro: true,
      copyFeedback: true,
      footerWordmark: true,
      smoothScroll: true
    }
  };

  const userConfig = (typeof window.SHREE_ANIM_CONFIG === 'object' && window.SHREE_ANIM_CONFIG) || {};
  const CONFIG = {
    speed: typeof userConfig.speed === 'number' && userConfig.speed > 0 ? userConfig.speed : DEFAULT_CONFIG.speed,
    lenis: Object.assign({}, DEFAULT_CONFIG.lenis, userConfig.lenis || {}),
    effects: Object.assign({}, DEFAULT_CONFIG.effects, userConfig.effects || {})
  };
  window.SHREE_ANIM_CONFIG = CONFIG;

  const root = document.documentElement;
  const reducedMotionMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const finePointerMQ = window.matchMedia ? window.matchMedia('(pointer: fine)') : null;
  const hoverCapableMQ = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;

  let prefersReducedMotion = Boolean(reducedMotionMQ && reducedMotionMQ.matches);
  const isIntroActive = () => root.classList.contains('is-intro');
  const scaleMs = (ms) => Math.max(0, Math.round(ms / CONFIG.speed));
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  let initialized = false;
  let lenisInstance = null;
  let skillsScheduleFn = null;
  let isScrolling = false;
  let scrollIdleTimer = null;

  const HERO_SELECTORS = [
    '[data-anim="nav"]',
    '[data-anim="hero-stamp"]',
    '[data-anim="hero-title"]',
    '[data-anim="hero-subtitle"]',
    '[data-anim="hero-ctas"]',
    '[data-anim="hero-portrait"]',
    '[data-anim="hero-card"]',
    '[data-anim="hero-orbit"]'
  ];

  const REVEAL_SELECTORS = [
    '[data-anim="section-num"]',
    '[data-anim="section-title"]',
    '[data-anim="fade-up"]',
    '[data-anim="filter-pill"]'
  ];

  /**
   * Apply global CSS custom properties and effect-disable markers.
   */
  const applyConfigFlags = () => {
    try {
      // animations.css scales durations via `calc(... * var(--anim-speed))`,
      // so playback speed > 1 maps to inverse duration scale.
      root.style.setProperty('--anim-speed', (1 / CONFIG.speed).toFixed(4));
    } catch {}

    if (prefersReducedMotion || !CONFIG.effects.floatingBob) {
      root.classList.add('anim-no-float');
      document.querySelectorAll('[data-anim="hero-orbit"], [data-float="true"]').forEach((el) => {
        el.style.animation = 'none';
      });
    }

    if (prefersReducedMotion || !CONFIG.effects.shineSweep) {
      root.classList.add('anim-no-shine');
      document.querySelectorAll('[data-shine="true"]').forEach((el) => {
        el.removeAttribute('data-shine');
      });
    }

    if (prefersReducedMotion || !CONFIG.effects.hoverMicro) {
      root.classList.add('anim-no-hover-micro');
    }

    if (prefersReducedMotion || !CONFIG.effects.smoothScroll) {
      root.style.scrollBehavior = 'auto';
    }
  };

  /**
   * Reveal all hero elements immediately without running the entrance stagger.
   */
  const revealHeroImmediately = () => {
    root.classList.remove('anim-hero-pending');
    root.classList.add('is-hero-ready', 'is-hero-settled');
    document.querySelectorAll(HERO_SELECTORS.join(', ')).forEach((el) => {
      el.classList.add('is-revealed');
    });
  };

  /**
   * Reveal all non-hero animated elements immediately (used for reduced motion
   * or when section/timeline/wordmark effects are toggled off).
   */
  const revealElementsBySelectors = (selectors) => {
    if (!selectors.length) return;
    document.querySelectorAll(selectors.join(', ')).forEach((el) => {
      el.classList.add('is-revealed');
    });
  };

  /**
   * Sequenced Hero Load (when intro fly-through is NOT active).
   */
  const runHeroSequence = () => {
    if (prefersReducedMotion || !CONFIG.effects.heroLoad) {
      revealHeroImmediately();
      return;
    }

    root.classList.add('is-hero-ready');

    const scheduleStep = (selector, delayMs, perItemStaggerMs = 0) => {
      const els = Array.from(document.querySelectorAll(selector));
      els.forEach((el, idx) => {
        const delay = scaleMs(delayMs + idx * perItemStaggerMs);
        if (delay === 0) {
          el.classList.add('is-revealed');
        } else {
          window.setTimeout(() => {
            el.classList.add('is-revealed');
          }, delay);
        }
      });
      return els.length;
    };

    // 1) Nav fade down (0ms)
    scheduleStep('[data-anim="nav"]', 0);
    // 2) Stamps pop (120ms)
    scheduleStep('[data-anim="hero-stamp"]', 120);
    // 3) Hero title line reveal (180ms, 120ms line stagger in CSS)
    scheduleStep('[data-anim="hero-title"]', 180);
    // 4) Subtitle (340ms) + CTAs (420ms)
    scheduleStep('[data-anim="hero-subtitle"]', 340);
    scheduleStep('[data-anim="hero-ctas"]', 420);
    // 5) Portrait + outer float cards 3D-tilt->flat (460ms)
    scheduleStep('[data-anim="hero-portrait"]', 460);
    scheduleStep('[data-anim="hero-card"]', 460);
    // 6) Orbit badges staggered pop (540ms + 80ms each)
    const orbitCount = scheduleStep('[data-anim="hero-orbit"]', 540, 80);
    const lastOrbitMs = 540 + Math.max(0, orbitCount - 1) * 80;

    // Remove anim-hero-pending once all hero items have triggered .is-revealed
    window.setTimeout(() => {
      root.classList.remove('anim-hero-pending');
    }, scaleMs(lastOrbitMs + 60));

    // Mark settled (~1.4s) so script.js inline mouse parallax on .outer-float-card runs cleanly
    window.setTimeout(() => {
      root.classList.add('is-hero-settled');
    }, scaleMs(1400));
  };

  /**
   * Compute --anim-delay on children of [data-stagger] containers and filter pills.
   */
  const computeStaggerDelays = () => {
    document.querySelectorAll('[data-stagger]').forEach((container) => {
      const step = parseFloat(container.dataset.stagger) || 85;
      let idx = 0;
      Array.from(container.children).forEach((child) => {
        if (child.classList.contains('filter-pill-indicator')) return;
        child.style.setProperty('--anim-delay', `${scaleMs(idx * step)}ms`);
        idx += 1;
      });
    });

    document.querySelectorAll('[data-anim="filter-pill"]').forEach((pill, idx) => {
      pill.style.setProperty('--anim-delay', `${scaleMs(idx * 55)}ms`);
    });

    document.querySelectorAll('[data-anim="section-title"]').forEach((title) => {
      title.querySelectorAll('.line-inner').forEach((line, idx) => {
        line.style.setProperty('--anim-delay', `${scaleMs(idx * 110)}ms`);
      });
    });
  };

  /**
   * Scroll reveals, 3D scroll-tilt fallback, timeline draw, and footer wordmark.
   */
  const initScrollReveals = () => {
    const tiltCards = Array.from(document.querySelectorAll('[data-anim="tilt-card"]'));
    const supportsScrollTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline', 'view()');

    if (prefersReducedMotion) {
      revealElementsBySelectors([
        ...REVEAL_SELECTORS,
        '[data-anim="tilt-card"]',
        '[data-anim="timeline"]',
        '[data-anim="wordmark"]'
      ]);
      return;
    }

    const observedTargets = [];

    if (CONFIG.effects.sectionReveals) {
      computeStaggerDelays();
      document.querySelectorAll(REVEAL_SELECTORS.join(', ')).forEach((el) => {
        observedTargets.push(el);
      });
    } else {
      revealElementsBySelectors(REVEAL_SELECTORS);
    }

    if (CONFIG.effects.scrollTilt) {
      tiltCards.forEach((card) => {
        if (!supportsScrollTimeline) {
          card.classList.add('tilt-fallback');
        }
        observedTargets.push(card);
      });
    } else {
      tiltCards.forEach((card) => {
        card.style.animation = 'none';
        card.classList.add('is-revealed');
      });
    }

    if (CONFIG.effects.timelineDraw) {
      document.querySelectorAll('[data-anim="timeline"]').forEach((el) => {
        observedTargets.push(el);
      });
    } else {
      revealElementsBySelectors(['[data-anim="timeline"]']);
    }

    if (CONFIG.effects.footerWordmark) {
      document.querySelectorAll('[data-anim="wordmark"]').forEach((el) => {
        observedTargets.push(el);
      });
    } else {
      revealElementsBySelectors(['[data-anim="wordmark"]']);
    }

    if (!observedTargets.length) return;

    const revealInViewportNow = (obs) => {
      const vh = window.innerHeight || document.documentElement.clientHeight || 900;
      observedTargets.forEach((el) => {
        if (el.classList.contains('is-revealed')) return;
        if (el.getClientRects().length === 0) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.95 && rect.bottom > 0) {
          el.classList.add('is-revealed');
          if (obs) obs.unobserve(el);
        }
      });
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          if (isIntroActive()) return;
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -45px 0px' }
      );

      observedTargets.forEach((el) => observer.observe(el));
      window.requestAnimationFrame(() => revealInViewportNow(observer));
    } else {
      observedTargets.forEach((el) => el.classList.add('is-revealed'));
    }
  };

  /**
   * Mouse parallax on [data-depth] elements (excluding .outer-float-card).
   * Writes to `el.style.translate` (clamped ±15px) so CSS keyframe transforms stay intact.
   */
  const initMouseParallax = () => {
    if (prefersReducedMotion || !CONFIG.effects.mouseParallax) return;

    const items = Array.from(document.querySelectorAll('[data-depth]'))
      .filter((el) => !el.classList.contains('outer-float-card'))
      .map((el) => ({
        el,
        depth: parseFloat(el.dataset.depth) || 0,
        curX: 0,
        curY: 0
      }));

    if (!items.length) return;

    const isEligible = () =>
      !isIntroActive() &&
      (!finePointerMQ || finePointerMQ.matches) &&
      window.innerWidth >= 768;

    let targetNormX = 0;
    let targetNormY = 0;
    let rafId = null;

    const clearTranslations = () => {
      items.forEach((item) => {
        item.curX = 0;
        item.curY = 0;
        item.el.style.translate = '';
      });
    };

    const tick = () => {
      rafId = null;
      if (!isEligible()) {
        clearTranslations();
        return;
      }

      let stillMoving = false;
      const lerpAlpha = 0.12;

      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        const destX = clamp(targetNormX * item.depth, -15, 15);
        const destY = clamp(targetNormY * item.depth, -15, 15);

        item.curX += (destX - item.curX) * lerpAlpha;
        item.curY += (destY - item.curY) * lerpAlpha;

        if (Math.abs(destX - item.curX) > 0.04 || Math.abs(destY - item.curY) > 0.04) {
          stillMoving = true;
        } else {
          item.curX = destX;
          item.curY = destY;
        }

        item.el.style.translate = `${item.curX.toFixed(2)}px ${item.curY.toFixed(2)}px`;
      }

      if (stillMoving) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener(
      'mousemove',
      (e) => {
        if (!isEligible()) return;
        const w = window.innerWidth || 1;
        const h = window.innerHeight || 1;
        targetNormX = (e.clientX / w - 0.5) * 2;
        targetNormY = (e.clientY / h - 0.5) * 2;
        scheduleTick();
      },
      { passive: true }
    );

    document.addEventListener(
      'mouseleave',
      () => {
        targetNormX = 0;
        targetNormY = 0;
        if (isEligible()) scheduleTick();
      },
      { passive: true }
    );

    window.addEventListener(
      'resize',
      () => {
        if (!isEligible()) {
          targetNormX = 0;
          targetNormY = 0;
          clearTranslations();
        }
      },
      { passive: true }
    );
  };

  /**
   * Project filter sliding indicator + capture-phase FLIP card transitions.
   */
  const initProjectFilters = () => {
    if (!CONFIG.effects.projectFilters) return;

    const pillContainer = document.querySelector('.filter-pills');
    const indicator = pillContainer ? pillContainer.querySelector('.filter-pill-indicator') : null;
    const pills = pillContainer ? Array.from(pillContainer.querySelectorAll('.filter-pill')) : [];
    const projectCards = Array.from(document.querySelectorAll('.project-card'));

    const positionIndicator = (animate) => {
      if (!pillContainer || !indicator) return;
      const activePill = pillContainer.querySelector('.filter-pill.is-active');
      if (!activePill) return;

      pillContainer.classList.add('has-indicator');

      if (!animate || prefersReducedMotion) {
        indicator.style.transition = 'none';
      }

      const x = activePill.offsetLeft;
      const y = activePill.offsetTop;
      const w = activePill.offsetWidth;
      const h = activePill.offsetHeight;

      indicator.style.width = `${w}px`;
      indicator.style.height = `${h}px`;
      indicator.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      if (!animate || prefersReducedMotion) {
        void indicator.offsetWidth;
        indicator.style.transition = '';
      }
    };

    if (pillContainer && indicator && pills.length) {
      window.requestAnimationFrame(() => positionIndicator(false));

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => positionIndicator(false)).catch(() => {});
      }

      let resizeRaf = null;
      window.addEventListener(
        'resize',
        () => {
          if (resizeRaf !== null) return;
          resizeRaf = window.requestAnimationFrame(() => {
            resizeRaf = null;
            positionIndicator(false);
          });
        },
        { passive: true }
      );
    }

    if (!pills.length || !projectCards.length) return;

    const ease = 'var(--ease-maily, cubic-bezier(0.22, 1, 0.36, 1))';
    const flipDuration = scaleMs(460);

    pills.forEach((pill) => {
      // Capture phase runs BEFORE script.js toggles .is-hidden / .is-active
      pill.addEventListener(
        'click',
        () => {
          const firstRects = new Map();
          if (!prefersReducedMotion) {
            projectCards.forEach((card) => {
              if (!card.classList.contains('is-hidden') && card.getClientRects().length > 0) {
                firstRects.set(card, card.getBoundingClientRect());
              }
            });
          }

          window.requestAnimationFrame(() => {
            positionIndicator(true);

            projectCards.forEach((card) => {
              if (card.classList.contains('is-hidden')) return;
              card.style.setProperty('--anim-delay', '0ms');
              card.classList.add('is-revealed', 'tilt-fallback');

              if (prefersReducedMotion) return;

              const prevRect = firstRects.get(card);
              if (prevRect) {
                const nextRect = card.getBoundingClientRect();
                const dx = prevRect.left - nextRect.left;
                const dy = prevRect.top - nextRect.top;

                if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
                  card.style.transition = 'none';
                  card.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
                  void card.offsetHeight;

                  card.style.transition = `transform ${flipDuration}ms ${ease}`;
                  card.style.transform = '';

                  const cleanup = () => {
                    card.style.transition = '';
                    card.style.transform = '';
                  };
                  const onEnd = (e) => {
                    if (e.propertyName === 'transform') {
                      card.removeEventListener('transitionend', onEnd);
                      cleanup();
                    }
                  };
                  card.addEventListener('transitionend', onEnd);
                  window.setTimeout(cleanup, flipDuration + 60);
                }
              } else {
                card.classList.remove('is-filtering-in');
                void card.offsetWidth;
                card.classList.add('is-filtering-in');

                const clearFilterIn = () => card.classList.remove('is-filtering-in');
                card.addEventListener('animationend', clearFilterIn, { once: true });
                window.setTimeout(clearFilterIn, scaleMs(650));
              }
            });

            if (skillsScheduleFn) skillsScheduleFn();
          });
        },
        true
      );
    });
  };

  /**
   * Skills scroll depth ([data-speed]) via passive scroll + rAF, clamped ±18px.
   */
  const initSkillsParallax = () => {
    if (prefersReducedMotion || !CONFIG.effects.skillsParallax) return;

    const skillsSection = document.getElementById('skills');
    if (!skillsSection) return;

    const items = Array.from(skillsSection.querySelectorAll('[data-speed]')).map((el) => ({
      el,
      card: el.closest('.bento-card') || el,
      speed: parseFloat(el.dataset.speed) || 0
    }));

    if (!items.length) return;

    let rafId = null;

    const update = () => {
      rafId = null;
      if (isIntroActive()) return;

      const vh = window.innerHeight || document.documentElement.clientHeight || 900;
      const centerY = vh * 0.5;

      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        const rect = item.card.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;

        const cardCenter = rect.top + rect.height * 0.5;
        const delta = cardCenter - centerY;
        const y = clamp(delta * item.speed * 0.22, -18, 18);
        item.el.style.translate = `0px ${y.toFixed(2)}px`;
      }
    };

    skillsScheduleFn = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', skillsScheduleFn, { passive: true });
    window.addEventListener('resize', skillsScheduleFn, { passive: true });
    window.requestAnimationFrame(update);
  };

  /**
   * Gallery counter roll (#deck-counter) & active image crossfade pulse.
   */
  const initGalleryMotion = () => {
    if (prefersReducedMotion || !CONFIG.effects.galleryMotion) return;

    const counterEl = document.getElementById('deck-counter');
    const deckEl = document.getElementById('showcase-deck');
    if (!counterEl || !deckEl) return;

    const parseCounter = (text) => {
      const match = String(text || '').match(/(\d+)\s*\/\s*(\d+)/);
      if (!match) return null;
      return {
        index: parseInt(match[1], 10),
        total: parseInt(match[2], 10)
      };
    };

    let current = parseCounter(counterEl.textContent) || { index: 7, total: 11 };
    let counterTimer = null;
    let imgTimer = null;

    const triggerMotion = (dir) => {
      counterEl.classList.remove('is-roll-up', 'is-roll-down');
      void counterEl.offsetWidth;
      counterEl.classList.add(dir === 'up' ? 'is-roll-up' : 'is-roll-down');

      window.clearTimeout(counterTimer);
      const clearCounter = () => counterEl.classList.remove('is-roll-up', 'is-roll-down');
      counterEl.addEventListener('animationend', clearCounter, { once: true });
      counterTimer = window.setTimeout(clearCounter, scaleMs(450));

      deckEl.querySelectorAll('.deck-card img.is-crossfading').forEach((img) => {
        img.classList.remove('is-crossfading');
      });

      const activeImg = deckEl.querySelector('.deck-card[data-offset="0"] img');
      if (activeImg) {
        void activeImg.offsetWidth;
        activeImg.classList.add('is-crossfading');

        window.clearTimeout(imgTimer);
        const clearImg = () => activeImg.classList.remove('is-crossfading');
        activeImg.addEventListener('animationend', clearImg, { once: true });
        imgTimer = window.setTimeout(clearImg, scaleMs(550));
      }
    };

    const observer = new MutationObserver(() => {
      const next = parseCounter(counterEl.textContent);
      if (!next || next.index === current.index) return;

      let delta = next.index - current.index;
      if (next.total > 2) {
        if (delta < -next.total / 2) delta += next.total;
        if (delta > next.total / 2) delta -= next.total;
      }
      const dir = delta >= 0 ? 'up' : 'down';
      current = next;

      window.requestAnimationFrame(() => triggerMotion(dir));
    });

    observer.observe(counterEl, {
      childList: true,
      characterData: true,
      subtree: true
    });
  };

  /**
   * Subtle desktop cursor tilt ([data-tilt="true"]), max 6deg.
   * Active only once .is-revealed and avoided during active scrolling so
   * scroll-driven animation-timeline never conflicts.
   */
  const initHoverTilt = () => {
    if (prefersReducedMotion || !CONFIG.effects.hoverMicro) return;
    if (hoverCapableMQ && !hoverCapableMQ.matches) return;

    const cards = Array.from(document.querySelectorAll('[data-tilt="true"]'));
    if (!cards.length) return;

    const supportsScrollTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline', 'view()');

    cards.forEach((card) => {
      let rafId = null;
      let targetRX = 0;
      let targetRY = 0;
      let hovering = false;

      const clearTilt = () => {
        hovering = false;
        targetRX = 0;
        targetRY = 0;
        card.classList.remove('is-tilting');
        card.style.removeProperty('--tilt-x');
        card.style.removeProperty('--tilt-y');
      };

      const applyTilt = () => {
        rafId = null;
        if (!hovering || isScrolling || window.innerWidth < 768 || !card.classList.contains('is-revealed')) {
          if (!hovering || isScrolling) clearTilt();
          return;
        }
        card.style.setProperty('--anim-delay', '0ms');
        card.classList.add('is-tilting');
        card.style.setProperty('--tilt-x', `${targetRX.toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${targetRY.toFixed(2)}deg`);
      };

      card.addEventListener(
        'mousemove',
        (e) => {
          if (isIntroActive() || isScrolling || window.innerWidth < 768) return;
          if (!card.classList.contains('is-revealed')) return;

          const rect = card.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;

          // Avoid colliding with view() scroll timeline while card is still entering bottom 28%
          if (supportsScrollTimeline && card.matches('[data-anim="tilt-card"]')) {
            const vh = window.innerHeight || 900;
            if (rect.top > vh * 0.72) return;
          }

          hovering = true;
          const normX = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
          const normY = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);

          targetRY = normX * 6;
          targetRX = -normY * 6;

          if (rafId === null) {
            rafId = window.requestAnimationFrame(applyTilt);
          }
        },
        { passive: true }
      );

      card.addEventListener(
        'mouseleave',
        () => {
          if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
          clearTilt();
        },
        { passive: true }
      );
    });
  };

  /**
   * Copy email button visual feedback (.is-copied for 1500ms).
   */
  const initCopyFeedback = () => {
    if (!CONFIG.effects.copyFeedback) return;

    const copyBtn = document.getElementById('copy-email-btn');
    if (!copyBtn) return;

    let timer = null;
    copyBtn.addEventListener('click', () => {
      copyBtn.classList.add('is-copied');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        copyBtn.classList.remove('is-copied');
      }, 1500);
    });
  };

  /**
   * Optional Lenis smooth scroll with graceful fallback to native smooth scroll.
   */
  const initSmoothScroll = () => {
    if (prefersReducedMotion || !CONFIG.effects.smoothScroll) return;

    const handleAnchorClicks = () => {
      document.addEventListener('click', (e) => {
        const link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
        if (!link) return;

        const href = link.getAttribute('href');
        if (!href || href === '#') return;

        const targetEl = href === '#top' ? document.body : document.querySelector(href);
        if (!targetEl) return;

        if (lenisInstance) {
          e.preventDefault();
          lenisInstance.scrollTo(href === '#top' ? 0 : targetEl, { offset: 0 });
          if (window.history && typeof window.history.replaceState === 'function') {
            try {
              window.history.replaceState(null, '', href);
            } catch {}
          }
        }
      });
    };

    handleAnchorClicks();

    if (!CONFIG.lenis.enabled || !CONFIG.lenis.cdn) return;

    const startLenis = () => {
      if (typeof window.Lenis !== 'function' || lenisInstance) return;
      try {
        root.style.scrollBehavior = 'auto';
        lenisInstance = new window.Lenis({
          lerp: typeof CONFIG.lenis.lerp === 'number' ? CONFIG.lenis.lerp : 0.1,
          smoothWheel: true
        });

        if (typeof lenisInstance.on === 'function') {
          lenisInstance.on('scroll', () => {
            if (skillsScheduleFn) skillsScheduleFn();
          });
        }

        const raf = (time) => {
          if (lenisInstance) {
            lenisInstance.raf(time);
            window.requestAnimationFrame(raf);
          }
        };
        window.requestAnimationFrame(raf);
      } catch {
        lenisInstance = null;
      }
    };

    if (typeof window.Lenis === 'function') {
      startLenis();
      return;
    }

    try {
      const script = document.createElement('script');
      script.src = CONFIG.lenis.cdn;
      script.async = true;
      script.onload = startLenis;
      script.onerror = () => {
        // Offline / CDN blocked: fall back cleanly to native smooth scroll
      };
      document.head.appendChild(script);
    } catch {}
  };

  /**
   * Track active scrolling state so hover tilt never fights scroll-timeline.
   */
  const initScrollActivityTracker = () => {
    window.addEventListener(
      'scroll',
      () => {
        isScrolling = true;
        window.clearTimeout(scrollIdleTimer);
        scrollIdleTimer = window.setTimeout(() => {
          isScrolling = false;
        }, 160);
      },
      { passive: true }
    );
  };

  /**
   * Start all scroll, interactive, and smooth-scroll systems.
   */
  const startInteractiveSystems = () => {
    initScrollActivityTracker();
    initScrollReveals();
    initMouseParallax();
    initProjectFilters();
    initSkillsParallax();
    initGalleryMotion();
    initHoverTilt();
    initCopyFeedback();
    initSmoothScroll();
  };

  /**
   * Entry point: coordinate with intro.js before initializing Hero Load & Lenis.
   */
  const bootstrap = () => {
    if (initialized) return;
    initialized = true;

    applyConfigFlags();

    if (prefersReducedMotion) {
      revealHeroImmediately();
      startInteractiveSystems();
      return;
    }

    if (isIntroActive()) {
      // Intro fly-through is running: do NOT hide sections, run hero load, or start Lenis yet.
      const observer = new MutationObserver(() => {
        if (!isIntroActive()) {
          observer.disconnect();
          window.requestAnimationFrame(() => {
            revealHeroImmediately();
            startInteractiveSystems();
          });
        }
      });

      observer.observe(root, {
        attributes: true,
        attributeFilter: ['class']
      });
      return;
    }

    runHeroSequence();
    startInteractiveSystems();
  };

  if (document.readyState === 'complete') {
    bootstrap();
  } else {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  }
})();
