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
// Only correct the initial landing, never deliberate input or history restoration.
const recoveryPlayer = document.querySelector('#source-recovery > video');
if (recoveryPlayer && location.hash === '#source-recovery' &&
    performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
  const interaction = new AbortController();
  for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown', 'pagehide']) {
    window.addEventListener(type, () => interaction.abort(), {
      passive: true,
      signal: interaction.signal,
    });
  }

  const settleRecoveryLink = async () => {
    await document.fonts?.ready;
    requestAnimationFrame(() => {
      if (!interaction.signal.aborted && location.hash === '#source-recovery') {
        const { top, bottom } = recoveryPlayer.getBoundingClientRect();
        const navBottom = document.querySelector('.premium-nav')?.getBoundingClientRect().bottom ?? 0;
        if (top < Math.max(0, navBottom) || bottom > window.innerHeight) {
          recoveryPlayer.parentElement.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      }
      interaction.abort();
    });
  };

  if (document.readyState === 'complete') settleRecoveryLink();
  else window.addEventListener('load', settleRecoveryLink, { once: true });
}
