/**
 * Interactive Smoke-Cloud Video Projection Exhibit over the #strains header.
 * Hovering over "קטלוג הזנים" or its intro zone first lets the #51F7AE color shift glow,
 * then blooms an organic billowing smoke cloud that silently projects the 10-second clip,
 * before dissipating cleanly back into the text.
 */
export function initSmokeCloudExhibit(): void {
  const stage = document.getElementById('strainsCloudStage') as HTMLElement | null;
  const video = document.getElementById('strainsCloudVideo') as HTMLVideoElement | null;
  if (!stage || !video) return;

  type ExhibitState = 'idle' | 'priming' | 'playing' | 'dissipating';
  let state: ExhibitState = 'idle';
  let primeTimer = 0;
  let safetyTimer = 0;
  let dissipateTimer = 0;
  let pointerInside = false;
  let awaitingReenter = false;

  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;

  function clearTimers() {
    window.clearTimeout(primeTimer);
    window.clearTimeout(safetyTimer);
    window.clearTimeout(dissipateTimer);
  }

  function finishProjection() {
    if (state !== 'playing') return;
    state = 'dissipating';
    window.clearTimeout(safetyTimer);

    stage!.classList.remove('cloud-open');
    stage!.classList.add('cloud-dissipating');

    dissipateTimer = window.setTimeout(() => {
      video!.pause();
      try {
        video!.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
      stage!.classList.remove('cloud-dissipating');
      state = 'idle';
      // If pointer is still resting on the area, wait until it leaves & re-enters
      awaitingReenter = pointerInside;
    }, 950);
  }

  function startProjection() {
    if (state === 'playing' || state === 'dissipating') return;
    state = 'playing';
    stage!.classList.remove('cloud-dissipating');
    stage!.classList.add('cloud-open');

    video!.muted = true;
    try {
      video!.currentTime = 0;
    } catch {
      // Ignore if stream hasn't buffered yet
    }

    const playPromise = video!.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay fallback: if blocked, dissolve gracefully back to text
        finishProjection();
      });
    }

    // Safety ceiling slightly above the 10s clip in case ended event is delayed
    window.clearTimeout(safetyTimer);
    safetyTimer = window.setTimeout(() => {
      finishProjection();
    }, 11500);
  }

  video.addEventListener('ended', finishProjection);

  stage.addEventListener('pointerenter', (e) => {
    pointerInside = true;
    // Touch taps are handled by click so scrolling past on mobile doesn't accidentally fire
    if (e.pointerType === 'touch') return;
    if (state !== 'idle' || awaitingReenter) return;

    state = 'priming';
    // Brief beat so the user sees the #51F7AE green hover color transition first,
    // and then the smoke cloud blooms open smoothly.
    primeTimer = window.setTimeout(() => {
      if (state === 'priming' && pointerInside) {
        startProjection();
      }
    }, 360);
  });

  stage.addEventListener('pointerleave', () => {
    pointerInside = false;
    awaitingReenter = false;
    if (state === 'priming') {
      window.clearTimeout(primeTimer);
      state = 'idle';
    }
  });

  // Also allow intentional tap/click (great for mobile or re-watching on click)
  stage.addEventListener('click', () => {
    if (state === 'idle') {
      clearTimers();
      awaitingReenter = false;
      state = 'priming';
      primeTimer = window.setTimeout(() => {
        startProjection();
      }, 240);
    }
  });
}
