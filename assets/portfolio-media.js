// Native playback stays usable without this enhancement.
const galleryVideos = [...document.querySelectorAll('video[data-gallery-video]')];
for (const video of galleryVideos) {
  video.addEventListener('play', () => {
    for (const other of galleryVideos) {
      if (other !== video && !other.paused) other.pause();
    }
  });
}

// The initial fragment scroll may precede layout changes above the walkthrough.
// Correct either direct gallery entry, never deliberate input or history restoration.
const recoveryHash = location.hash;
const recoveryPlayer = recoveryHash === '#source-recovery'
  ? document.querySelector('#source-recovery > video')
  : recoveryHash === '#wph-videos'
    ? document.querySelector('#wph-videos .wph-featured-video > video')
    : null;
if (recoveryPlayer && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
  const interaction = new AbortController();
  for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown', 'pagehide']) {
    window.addEventListener(type, () => interaction.abort(), {
      passive: true,
      signal: interaction.signal,
    });
  }

  const correctLanding = () => {
    if (interaction.signal.aborted || location.hash !== recoveryHash) return;
    const { top, bottom } = recoveryPlayer.getBoundingClientRect();
    const navBottom = Math.max(0, document.querySelector('.premium-nav')?.getBoundingClientRect().bottom ?? 0);
    if (top < navBottom || bottom > window.innerHeight) {
      // Align the player itself, not the potentially taller two-column card.
      window.scrollBy({ top: top - navBottom - 8, behavior: 'instant' });
    }
  };

  const settleRecoveryLink = async () => {
    await document.fonts?.ready;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      correctLanding();
      // WebKit may restore the initial fragment scroll after load on reload.
      // One bounded retry is canceled immediately by any user interaction.
      setTimeout(() => {
        correctLanding();
        interaction.abort();
      }, 150);
    }));
  };

  if (document.readyState === 'complete') settleRecoveryLink();
  else window.addEventListener('load', settleRecoveryLink, { once: true });
}
