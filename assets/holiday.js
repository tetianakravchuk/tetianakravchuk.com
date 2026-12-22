// Show the decoration annually from December 1 through January 7 (local time).
(() => {
  const today = new Date();
  const inSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 7);
  const isHome = Boolean(document.querySelector('.holiday-tree-slot'));
  // All static pages load this shared asset; create the same decoration outside
  // main content so existing forms, menus, downloads and demos stay untouched.
  if (inSeason && !isHome && !document.querySelector('.holiday-site-dock')) {
    document.body.insertAdjacentHTML('beforeend', `<div class="holiday-snowfall" aria-hidden="true" hidden>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
    <i class="holiday-flake"></i>
  </div>
      <aside class="holiday-site-dock" aria-label="Holiday decorations">
        <div class="holiday-dock-controls">
          <button class="holiday-snow-toggle" type="button" aria-label="Pause snow" title="Pause snow">Snow on</button>
          <button class="holiday-site-dismiss" type="button" aria-label="Hide floating Christmas tree" title="Hide floating Christmas tree">×</button>
        </div>
        <a class="holiday-tree is-docked" href="/assets/resume/Tetiana_Kravchuk_Resume.pdf" download aria-label="Download my résumé from the Christmas tree">
            <span class="holiday-tree-scene" aria-hidden="true">
              <span class="holiday-tree-art">
                <span class="holiday-tree-star"></span>
                <span class="holiday-tree-trunk"></span>
                <span class="holiday-tree-branches holiday-tree-bottom"></span>
                <span class="holiday-tree-branches holiday-tree-middle"></span>
                <span class="holiday-tree-branches holiday-tree-top"></span>
                <span class="holiday-tree-garland tree-garland-top"></span>
                <span class="holiday-tree-garland tree-garland-middle"></span>
                <span class="holiday-tree-garland tree-garland-bottom"></span>
                <span class="holiday-tree-light"></span>
                <span class="holiday-tree-light"></span>
                <span class="holiday-tree-light"></span>
                <span class="holiday-tree-light"></span>
                <span class="holiday-tree-light"></span>
                <span class="holiday-tree-light"></span>
                <span class="holiday-tree-light"></span>
                <span class="holiday-tree-light"></span>
                <span class="holiday-tree-light"></span>
                <span class="holiday-ornament ornament-red"></span>
                <span class="holiday-ornament ornament-gold"></span>
                <span class="holiday-ornament ornament-blue"></span>
                <span class="holiday-ornament ornament-pink"></span>
                <span class="holiday-ornament ornament-silver"></span>
                <span class="holiday-ornament ornament-green"></span>
                <span class="holiday-ornament ornament-amber"></span>
                <span class="holiday-ornament ornament-ruby"></span>
                <span class="holiday-ornament ornament-pearl"></span>
                <span class="holiday-ornament ornament-champagne"></span>
                <span class="holiday-tree-skirt"></span>
              </span>
            </span>
            <span class="holiday-tree-label">Download my résumé <span aria-hidden="true">↓</span></span>
            <span class="holiday-tree-dock-label" aria-hidden="true">Résumé ↓</span>
          </a>
      </aside>`);
    const panel = document.querySelector('.holiday-site-dock');
    const close = panel.querySelector('.holiday-site-dismiss');
    close.addEventListener('click', () => {
      panel.classList.add('tree-dismissed');
      panel.querySelector('.holiday-tree').hidden = true;
      close.hidden = true;
      const toggle = panel.querySelector('.holiday-snow-toggle');
      if (getComputedStyle(toggle).display !== 'none') toggle.focus({ preventScroll: true });
      else document.querySelector('main')?.focus({ preventScroll: true });
    });
  }
  // The village is in normal document flow, not an overlay. Keep its larger
  // homepage scene near the hero and place the smaller scene before the footer
  // elsewhere. The light strand sits between navigation and page content.
  if (inSeason && !document.querySelector('.holiday-village')) {
    const main = document.querySelector('main');
    const hero = document.querySelector('.premium-hero');
    const footer = document.querySelector('footer');
    const scene = `<div class="holiday-village" aria-hidden="true">
  <span class="village-moon"></span><span class="village-stars"></span>
  <span class="village-hills"></span>
  <div class="village-street">
    <span class="village-fir village-fir-outer"></span><span class="village-fir village-fir-small"></span>
    <span class="village-house village-house-rose village-house-outer">
      <span class="village-chimney"></span><span class="village-wall"><i class="village-window village-window-a"></i><i class="village-window village-window-b"></i><i class="village-door"></i></span>
      <span class="village-roof"><i></i></span>
    </span>
    <span class="village-house village-house-sage">
      <span class="village-chimney"></span><span class="village-wall"><i class="village-window village-window-a"></i><i class="village-window village-window-b"></i><i class="village-door"></i></span>
      <span class="village-roof"><i></i></span>
    </span>
    <span class="village-house village-house-chapel">
      <span class="village-chimney"></span><span class="village-wall"><i class="village-window village-window-a"></i><i class="village-window village-window-b"></i><i class="village-door"></i></span>
      <span class="village-roof"><i></i></span><span class="village-steeple-star">✦</span>
    </span>
    <span class="village-house village-house-blue">
      <span class="village-chimney"></span><span class="village-wall"><i class="village-window village-window-a"></i><i class="village-window village-window-b"></i><i class="village-door"></i></span>
      <span class="village-roof"><i></i></span>
    </span>
    <span class="village-house village-house-gold village-house-outer">
      <span class="village-chimney"></span><span class="village-wall"><i class="village-window village-window-a"></i><i class="village-window village-window-b"></i><i class="village-door"></i></span>
      <span class="village-roof"><i></i></span>
    </span>
    <span class="village-fir village-fir-small"></span><span class="village-fir village-fir-outer"></span>
  </div>
  <span class="village-snowbank"></span>
</div>`;
    if (isHome && hero) hero.insertAdjacentHTML('beforeend', scene);
    else if (footer) footer.insertAdjacentHTML('beforebegin', scene);
    else if (main) main.insertAdjacentHTML('afterend', scene);
    else document.body.insertAdjacentHTML('beforeend', scene);
    if (!isHome && main) main.insertAdjacentHTML('beforebegin', `<div class="holiday-page-lights" aria-hidden="true"><div class="holiday-page-strands"><span class="holiday-strand"><i></i><i></i><i></i><i></i></span><span class="holiday-strand"><i></i><i></i><i></i><i></i></span><span class="holiday-strand"><i></i><i></i><i></i><i></i></span><span class="holiday-strand"><i></i><i></i><i></i><i></i></span><span class="holiday-strand"><i></i><i></i><i></i><i></i></span><span class="holiday-strand"><i></i><i></i><i></i><i></i></span><span class="holiday-strand"><i></i><i></i><i></i><i></i></span></div></div>`);
  }
  const decorations = document.querySelectorAll('.holiday-garland, .holiday-santa, .holiday-tree-slot, .holiday-tree, .holiday-snowfall, .holiday-snow-toggle');
  decorations.forEach(decoration => { decoration.hidden = !inSeason; });
  const snow = document.querySelector('.holiday-snowfall');
  const toggle = document.querySelector('.holiday-snow-toggle');
  if (inSeason && snow && toggle) {
    const setPaused = paused => {
      snow.toggleAttribute('data-paused', paused);
      toggle.textContent = isHome ? (paused ? 'Resume snow' : 'Pause snow') : (paused ? 'Snow off' : 'Snow on');
      if (!isHome) {
        const label = paused ? 'Resume snow' : 'Pause snow';
        toggle.setAttribute('aria-label', label);
        toggle.title = label;
      }
    };
    // Keep the visitor's snow choice across links, without tracking them.
    try { setPaused(sessionStorage.getItem('holiday-snow-paused') === '1'); } catch { setPaused(false); }
    toggle.addEventListener('click', () => {
      const paused = !snow.hasAttribute('data-paused');
      setPaused(paused);
      try { sessionStorage.setItem('holiday-snow-paused', paused ? '1' : '0'); } catch { /* optional storage */ }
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
