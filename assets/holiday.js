// Show the decoration annually from December 1 through January 7 (local time).
(() => {
  const decorations = document.querySelectorAll('.holiday-garland, .holiday-santa, .holiday-tree-slot, .holiday-tree, .holiday-snowfall, .holiday-snow-toggle');
  const today = new Date();
  const inSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 7);
  decorations.forEach(decoration => { decoration.hidden = !inSeason; });
  const snow = document.querySelector('.holiday-snowfall');
  const toggle = document.querySelector('.holiday-snow-toggle');
  if (inSeason && snow && toggle) {
    toggle.addEventListener('click', () => {
      const paused = snow.toggleAttribute('data-paused');
      toggle.textContent = paused ? 'Resume snow' : 'Pause snow';
    });
  }
  const slot = document.querySelector('.holiday-tree-slot');
  const tree = document.querySelector('.holiday-tree');
  const dismiss = document.querySelector('.holiday-tree-dismiss');
  if (inSeason && slot && tree && dismiss) {
    let disabled = false;
    let pending = false;
    const update = () => {
      pending = false;
      const nav = document.querySelector('.premium-nav');
      const navBottom = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
      const docked = !disabled && slot.getBoundingClientRect().bottom <= navBottom;
      tree.classList.toggle('is-docked', docked);
      dismiss.hidden = !docked;
    };
    const schedule = () => {
      if (!pending) {
        pending = true;
        requestAnimationFrame(update);
      }
    };
    dismiss.addEventListener('click', () => {
      disabled = true;
      update();
      document.querySelector('.premium-nav .brand')?.focus({ preventScroll: true });
    });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    update();
  }
})();
