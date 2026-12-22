// Show the decoration annually from December 1 through January 7 (local time).
(() => {
  const garland = document.querySelector('.holiday-garland');
  if (!garland) return;
  const today = new Date();
  garland.hidden = !(today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 7));
})();
