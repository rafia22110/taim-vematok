/**
 * Astro-inspired interactive cursor glow, spotlight cards,
 * scroll-reveal choreography, and realistic table-reservation funnel
 * leading into the Knesset legalization petition modal.
 */
export function initAstroEffects(): void {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ========================================================
  // 1. GLOBAL MOUSE-TRACKING COLOR GRADIENT AURA
  // ========================================================
  let cursorX = window.innerWidth * 0.5;
  let cursorY = window.innerHeight * 0.35;
  let rafCursor = 0;

  const flushCursor = () => {
    rafCursor = 0;
    root.style.setProperty('--mx', `${cursorX}px`);
    root.style.setProperty('--my', `${cursorY}px`);
    const nx = cursorX / Math.max(window.innerWidth, 1);
    const ny = cursorY / Math.max(window.innerHeight, 1);
    // Dynamic hue shift subtly glides between emerald, champagne gold & warm rose-gold
    root.style.setProperty('--mx-pct', `${(nx * 100).toFixed(2)}%`);
    root.style.setProperty('--my-pct', `${(ny * 100).toFixed(2)}%`);
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      cursorX = e.clientX;
      cursorY = e.clientY;
      if (!rafCursor) {
        rafCursor = requestAnimationFrame(flushCursor);
      }
    },
    { passive: true }
  );

  // ========================================================
  // 2. ASTRO SPOTLIGHT & SUBTLE 3D SHEEN ON CARDS
  // ========================================================
  const spotlightCards = document.querySelectorAll<HTMLElement>(
    '.munch-card, .strain-card, .seat-card, .counter-wrapper, .booking-console'
  );

  spotlightCards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--card-x', `${x}px`);
      card.style.setProperty('--card-y', `${y}px`);

      if (!reducedMotion && !card.classList.contains('counter-wrapper') && !card.classList.contains('booking-console')) {
        const px = (x / rect.width - 0.5) * 2;
        const py = (y / rect.height - 0.5) * 2;
        card.style.setProperty('--tilt-x', `${(-py * 3.5).toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${(px * 3.5).toFixed(2)}deg`);
      }
    });

    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    });
  });

  // ========================================================
  // 3. TOP SCROLL PROGRESS BAR & NAVBAR ELEVATION
  // ========================================================
  const progressBar = document.getElementById('scrollProgress');
  const navbar = document.getElementById('navbar');

  const onScroll = () => {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    if (progressBar) {
      progressBar.style.transform = `scaleX(${pct})`;
    }
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 40);
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // ========================================================
  // 4. SMOOTH SCROLL-REVEAL CHOREOGRAPHY
  // ========================================================
  const revealEls = document.querySelectorAll<HTMLElement>(
    '.munch-card, .strain-card, .seat-card, .counter-wrapper, .booking-console, .stage-head, section .eyebrow, section .sec-title, section .lead'
  );

  if (!reducedMotion && 'IntersectionObserver' in window) {
    revealEls.forEach((el, idx) => {
      el.classList.add('astro-reveal');
      el.style.transitionDelay = `${(idx % 4) * 55}ms`;
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  // ========================================================
  // 5. REALISTIC RESERVATION FUNNEL -> KNESSET PETITION TRAP
  // ========================================================
  const openModalFn = (window as unknown as { openKnessetModal?: (contextNote?: string) => void })
    .openKnessetModal;

  // Hook every [data-reserve-trigger] button (Hero CTA, Seat cards)
  const extraTriggers = document.querySelectorAll<HTMLElement>('[data-reserve-trigger]');
  extraTriggers.forEach((btn) => {
    const triggerModal = () => {
      const zone = btn.getAttribute('data-zone') || '';
      const note = zone ? `ביקשת לשמור: ${zone}` : '';
      if (typeof openModalFn === 'function') {
        openModalFn(note);
      } else {
        document.getElementById('openReserveBtn')?.click();
      }
    };
    btn.addEventListener('click', triggerModal);
    if (btn.getAttribute('role') === 'button') {
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerModal();
        }
      });
    }
  });

  // Interactive Booking Console selectors (Guests, Time, Zone)
  const bookingState = {
    guests: '4 חברים',
    time: '21:30',
    zone: 'ספת החבורה הגדולה',
  };

  const summaryEl = document.getElementById('bookingSummary');
  const updateSummary = () => {
    if (summaryEl) {
      summaryEl.textContent = `שולחן ל-${bookingState.guests} · הערב ב-${bookingState.time} · ${bookingState.zone}`;
    }
  };
  updateSummary();

  document.querySelectorAll<HTMLButtonElement>('[data-booking-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.getAttribute('data-booking-group') as keyof typeof bookingState | null;
      const value = btn.getAttribute('data-booking-value');
      if (!group || !value) return;

      bookingState[group] = value;
      document
        .querySelectorAll<HTMLButtonElement>(`[data-booking-group="${group}"]`)
        .forEach((sibling) => sibling.classList.toggle('active', sibling === btn));
      updateSummary();
    });
  });

  const confirmBookingBtn = document.getElementById('confirmBookingBtn');
  if (confirmBookingBtn) {
    confirmBookingBtn.addEventListener('click', () => {
      const note = `ביקשת לשמור: ${bookingState.zone} ל-${bookingState.guests} הערב ב-${bookingState.time}`;
      if (typeof openModalFn === 'function') {
        openModalFn(note);
      } else {
        document.getElementById('openReserveBtn')?.click();
      }
    });
  }
}
