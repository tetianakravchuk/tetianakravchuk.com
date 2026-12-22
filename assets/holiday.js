// Show the decoration annually from December 1 through January 7 (local time).
(() => {
  const decorations = document.querySelectorAll('.holiday-garland, .holiday-santa, .holiday-tree, .holiday-snowfall, .holiday-snow-toggle');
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
})();
