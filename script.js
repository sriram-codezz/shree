(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 3D perspective page fly-through startup (2-layer camera rig: tilt + scroll plane)
  const pageTilt = document.getElementById('page-tilt');
  const pagePlane = document.getElementById('page-plane');
  const skipBtn = document.getElementById('intro-skip');
  const navLinksAll = Array.from(document.querySelectorAll('.pill-nav .nav-link'));
  let tiltAnim = null;
  let planeAnim = null;
  let introFinished = false;

  const finishStartup = () => {
    if (introFinished) return;
    introFinished = true;
    if (tiltAnim) { tiltAnim.cancel(); tiltAnim = null; }
    if (planeAnim) { planeAnim.cancel(); planeAnim = null; }
    if (pageTilt) pageTilt.style.transform = '';
    if (pagePlane) {
      pagePlane.style.transform = '';
      pagePlane.style.filter = '';
    }
    document.body.classList.remove('is-intro');
    document.body.classList.add('is-ready');
    if (window.scrollY < 260) {
      navLinksAll.forEach((link) => link.classList.remove('is-active'));
    }
  };

  if (prefersReducedMotion || !pageTilt || !pagePlane || typeof pagePlane.animate !== 'function') {
    finishStartup();
  } else {
    const startFlythrough = () => {
      if (introFinished) return;
      const vh = window.innerHeight || 820;
      const totalH = pagePlane.scrollHeight;
      const sweepMax = Math.max(800, totalH - vh);
      const midSweep = Math.round(sweepMax * 0.45);
      const zoomSweep = Math.round(sweepMax * 0.55);

      tiltAnim = pageTilt.animate(
        [
          { offset: 0, transform: 'rotateX(32deg) scale(0.76)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { offset: 0.12, transform: 'rotateX(32deg) scale(0.76)', easing: 'cubic-bezier(0.35, 0, 0.25, 1)' },
          { offset: 0.54, transform: 'rotateX(26deg) scale(0.72)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { offset: 0.68, transform: 'rotateX(16deg) scale(0.46)', easing: 'cubic-bezier(0.76, 0, 0.24, 1)' },
          { offset: 0.86, transform: 'rotateX(14deg) scale(0.84)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { offset: 1, transform: 'rotateX(0deg) scale(1)' }
        ],
        { duration: 3400, fill: 'forwards' }
      );

      planeAnim = pagePlane.animate(
        [
          { offset: 0, transform: 'translate3d(0, 0px, 0)', filter: 'blur(0px)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { offset: 0.12, transform: 'translate3d(0, 0px, 0)', filter: 'blur(0px)', easing: 'cubic-bezier(0.35, 0, 0.25, 1)' },
          { offset: 0.34, transform: `translate3d(0, -${midSweep}px, 0)`, filter: 'blur(0px)', easing: 'cubic-bezier(0.35, 0, 0.25, 1)' },
          { offset: 0.54, transform: `translate3d(0, -${sweepMax}px, 0)`, filter: 'blur(0px)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { offset: 0.68, transform: `translate3d(0, -${zoomSweep}px, 0)`, filter: 'blur(0.6px)', easing: 'cubic-bezier(0.76, 0, 0.24, 1)' },
          { offset: 0.86, transform: 'translate3d(0, 0px, 0)', filter: 'blur(0px)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { offset: 1, transform: 'translate3d(0, 0px, 0)', filter: 'blur(0px)' }
        ],
        { duration: 3400, fill: 'forwards' }
      );

      planeAnim.onfinish = finishStartup;
    };

    if (document.readyState === 'complete') {
      requestAnimationFrame(startFlythrough);
    } else {
      window.addEventListener('load', () => requestAnimationFrame(startFlythrough), { once: true });
      window.setTimeout(() => {
        if (!planeAnim && !introFinished) startFlythrough();
      }, 450);
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        finishStartup();
      });
    }
    window.addEventListener('keydown', (e) => {
      if (!introFinished && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) {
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
        if (!introFinished) return;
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
