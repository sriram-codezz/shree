(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Kinetic 3-beat startup sequence
  const startupEl = document.getElementById('startup-intro');
  const skipBtn = document.getElementById('intro-skip');
  const countEl = document.getElementById('intro-count');
  const typedEl = document.getElementById('intro-typed');
  const timers = [];
  let introFinished = false;

  const finishStartup = () => {
    if (introFinished) return;
    introFinished = true;
    timers.forEach((id) => clearTimeout(id));
    if (startupEl) startupEl.classList.add('is-done');
    document.body.classList.remove('is-intro');
    document.body.classList.add('is-ready');
  };

  if (prefersReducedMotion || !startupEl) {
    finishStartup();
  } else {
    startupEl.dataset.beat = '1';

    // Beat 2: concentric rings + 00 -> 27 counter
    timers.push(window.setTimeout(() => {
      if (introFinished) return;
      startupEl.dataset.beat = '2';
      if (countEl) {
        const start = performance.now();
        const dur = 580;
        const tick = (now) => {
          if (introFinished) return;
          const p = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = Math.round(eased * 27);
          countEl.textContent = String(val).padStart(2, '0');
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, 880));

    // Beat 3: flash to warm alabaster + type "Sriram Kumar (Shree)"
    timers.push(window.setTimeout(() => {
      if (introFinished) return;
      startupEl.dataset.beat = '3';
      startupEl.classList.add('is-light');
      if (typedEl) {
        const targetText = 'Sriram Kumar (Shree)';
        let idx = 0;
        const typeNext = () => {
          if (introFinished) return;
          idx += 1;
          typedEl.textContent = targetText.slice(0, idx);
          if (idx < targetText.length) {
            timers.push(window.setTimeout(typeNext, 26));
          }
        };
        typeNext();
      }
    }, 1660));

    timers.push(window.setTimeout(finishStartup, 2600));

    if (skipBtn) {
      skipBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        finishStartup();
      });
    }
    startupEl.addEventListener('click', finishStartup, { once: true });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        finishStartup();
      }
    }, { once: true });
  }

  // Smooth scroll progress bar (rAF throttled)
  const progressBar = document.getElementById('scroll-progress');
  let scrollTicking = false;
  const updateScrollUI = () => {
    scrollTicking = false;
    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
  };

  const header = document.querySelector('.site-header');
  const navLinks = Array.from(document.querySelectorAll('.pill-nav .nav-link'));
  const sections = navLinks
    .map((link) => document.getElementById(link.dataset.section))
    .filter(Boolean);

  // Sticky header backdrop on scroll
  const syncHeaderScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 18);
    if (window.scrollY < 260) {
      navLinks.forEach((link) => link.classList.remove('is-active'));
    }
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  };
  window.addEventListener('scroll', syncHeaderScroll, { passive: true });
  syncHeaderScroll();

  // Active pill nav tracking
  if ('IntersectionObserver' in window && sections.length > 0) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.dataset.section === id);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 }
    );
    sections.forEach((sec) => navObserver.observe(sec));
  }

  // Mobile navigation drawer
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    const closeDrawer = () => {
      drawer.hidden = true;
      menuBtn.setAttribute('aria-expanded', 'false');
    };

    menuBtn.addEventListener('click', () => {
      const nextOpen = drawer.hidden;
      drawer.hidden = !nextOpen;
      menuBtn.setAttribute('aria-expanded', String(nextOpen));
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });
  }

  // Project filter pills
  const filterBtns = Array.from(document.querySelectorAll('.filter-pill'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      projectCards.forEach((card) => {
        const categories = (card.dataset.category || '').trim().split(/\s+/);
        const match = filter === 'all' || categories.includes(filter);
        card.classList.toggle('is-hidden', !match);
        if (match) {
          card.classList.add('is-visible');
        }
      });
    });
  });

  // Scroll reveal animation with subtle sibling stagger
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  revealEls.forEach((el) => {
    const parent = el.parentElement;
    if (!parent) return;
    const siblings = Array.from(parent.children).filter((c) => c.classList.contains('reveal'));
    const idx = siblings.indexOf(el);
    if (idx > 0 && siblings.length <= 6) {
      el.style.setProperty('--reveal-delay', `${idx * 65}ms`);
    }
  });

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -50px 0px', threshold: 0.06 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Subtle desktop mouse parallax on outer floating cards
  const parallaxCards = Array.from(document.querySelectorAll('[data-parallax]'));
  if (!prefersReducedMotion && parallaxCards.length > 0) {
    const hero = document.querySelector('.hero');
    if (hero) {
      hero.addEventListener('mousemove', (e) => {
        if (window.innerWidth < 920) return;
        const rect = hero.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;

        parallaxCards.forEach((card) => {
          const depth = Number(card.dataset.parallax) || 16;
          const baseRot = card.classList.contains('outer-float-left') ? -4 : 4;
          card.style.transform = `translate3d(${(relX * depth).toFixed(1)}px, ${(relY * depth).toFixed(1)}px, 0) rotate(${baseRot}deg)`;
        });
      });

      hero.addEventListener('mouseleave', () => {
        parallaxCards.forEach((card) => {
          card.style.transform = '';
        });
      });
    }
  }

  // Copy email with toast feedback
  const copyBtn = document.getElementById('copy-email-btn');
  const toast = document.getElementById('toast');
  let toastTimer = null;

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2400);
  };

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'shree.prof.oz@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
        showToast(`Copied ${email}`);
      } catch {
        showToast(email);
      }
    });
  }

  // Fanned showcase deck + lightbox
  const deck = document.getElementById('showcase-deck');
  const deckCards = deck ? Array.from(deck.querySelectorAll('.deck-card')) : [];
  const prevBtn = document.getElementById('deck-prev');
  const nextBtn = document.getElementById('deck-next');
  const counterEl = document.getElementById('deck-counter');
  const lightbox = document.getElementById('photo-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.querySelector('.lightbox-close');

  if (deckCards.length > 0) {
    let activeIdx = 6; // Start centered on Sunset Lantern (index 6 of 11)
    const total = deckCards.length;

    const renderDeck = () => {
      deckCards.forEach((card, i) => {
        let diff = i - activeIdx;
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;

        if (Math.abs(diff) <= 2) {
          card.dataset.offset = String(diff);
        } else {
          card.dataset.offset = 'hidden';
        }
      });

      if (counterEl) {
        counterEl.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      }
    };

    const stepDeck = (delta) => {
      activeIdx = (activeIdx + delta + total) % total;
      renderDeck();
    };

    if (prevBtn) prevBtn.addEventListener('click', () => stepDeck(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepDeck(1));

    deckCards.forEach((card, i) => {
      card.addEventListener('click', () => {
        if (i !== activeIdx) {
          activeIdx = i;
          renderDeck();
          return;
        }
        if (lightbox && lightboxImg && lightboxCaption) {
          const img = card.querySelector('img');
          lightboxImg.src = card.dataset.full || (img ? img.src : '');
          lightboxImg.alt = img ? img.alt : '';
          lightboxCaption.textContent = card.dataset.caption || '';
          lightbox.showModal();
        }
      });
    });

    // Touch swipe support on mobile
    let touchStartX = null;
    deck.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    deck.addEventListener('touchend', (e) => {
      if (touchStartX === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 40) {
        stepDeck(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    renderDeck();
  }

  if (lightbox) {
    if (lightboxClose) {
      lightboxClose.addEventListener('click', () => lightbox.close());
    }

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) {
        lightbox.close();
      }
    });
  }
})();
