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
    const house = (style, outer = false) => `<span class="village-house village-house-${style}${outer ? ' village-house-outer' : ''}">
      <span class="village-chimney"><span class="village-smoke"><i></i><i></i><i></i></span></span>
      <span class="village-wall">
        <i class="village-window village-window-a"></i><i class="village-window village-window-b"></i>
        <i class="village-window village-window-c"></i><i class="village-window village-window-d"></i>
        <i class="village-door"><b></b></i><i class="village-lantern"></i>
      </span>
      <span class="village-roof"><i></i></span><span class="village-attic"></span>
      <span class="village-roof-snow"></span><span class="village-eaves"></span>
    </span>`;
    const fir = (extra = '') => `<span class="village-fir ${extra}"><i></i><b></b></span>`;
    const reindeer = (lead = false) => `<span class="village-reindeer${lead ? ' village-reindeer-lead' : ''}">
      <i class="reindeer-tail"></i><i class="reindeer-body"></i>
      <i class="reindeer-leg reindeer-leg-back"></i><i class="reindeer-leg reindeer-leg-front"></i>
      <i class="reindeer-neck"></i><i class="reindeer-head"></i><i class="reindeer-ear"></i>
      <i class="reindeer-antler reindeer-antler-a"></i><i class="reindeer-antler reindeer-antler-b"></i>
      <i class="reindeer-eye"></i><i class="reindeer-nose"></i><i class="reindeer-collar"></i>
    </span>`;
    const flight = `<span class="village-flight-track" aria-hidden="true">
      <span class="village-flight-art">
        <span class="village-flight-trail"><i></i><i></i><i></i><i></i><i></i></span>
        <span class="village-sleigh">
          <span class="village-gift village-gift-green"></span><span class="village-gift village-gift-gold"></span><span class="village-gift village-gift-red"></span>
          <span class="village-santa"><i class="village-santa-body"></i><i class="village-santa-arm"></i><i class="village-santa-head"></i><i class="village-santa-beard"></i><i class="village-santa-hat"></i><i class="village-santa-eye"></i></span>
          <span class="village-sleigh-basket"></span><span class="village-sleigh-runner"></span>
        </span>
        <span class="village-reins"></span>
        ${reindeer()}${reindeer(true)}
      </span>
    </span>`;
    const scene = `<div class="holiday-village" aria-hidden="true">
  <span class="village-moon"></span><span class="village-stars"></span>
  <span class="village-hills"></span><span class="village-forest"></span>\n  ${flight}
  <div class="village-street">
    ${fir('village-fir-outer')}${house('rose', true)}
    ${house('sage')}${fir('village-fir-small')}
    ${house('chapel')}${fir('village-fir-small')}
    ${house('blue')}${house('gold', true)}${fir('village-fir-outer')}
  </div>
  <span class="village-snowbank"></span><span class="village-footprints"></span>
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
