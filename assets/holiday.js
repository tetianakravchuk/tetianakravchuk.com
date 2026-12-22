// Show the decoration annually from December 1 through January 7 (local time).
(() => {
  const decorations = document.querySelectorAll('.holiday-garland, .holiday-santa, .holiday-tree');
  const today = new Date();
  const inSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 7);
  decorations.forEach(decoration => { decoration.hidden = !inSeason; });
})();
