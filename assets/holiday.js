// Show the decoration annually from December 1 through January 7 (local time).
(() => {
  const today = new Date();
  const inSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 7);
  const isHome = Boolean(document.querySelector('.holiday-tree-slot'));
  if (isHome) document.documentElement.toggleAttribute('data-home-holiday-season', inSeason);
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
  if (inSeason && !document.querySelector('.holiday-village-video')) {
    const main = document.querySelector('main');
    const hero = document.querySelector('.premium-hero');
    const footer = document.querySelector('footer');
    const contents = `<video class="holiday-village-video" aria-hidden="true" muted loop playsinline preload="none"
    poster="/assets/holiday/christmas-village-poster.webp" data-src="/assets/holiday/christmas-village.mp4"
    disablepictureinpicture disableremoteplayback></video>
  <button class="holiday-village-play" type="button" aria-label="Play Christmas village animation" title="Play Christmas village animation"><span aria-hidden="true">▶</span><span class="village-play-text">Play</span></button>`;
    const scene = `<div class="holiday-village holiday-village-film">${contents}</div>`;
    const placeholder = document.querySelector('[data-home-village]');
    if (placeholder) placeholder.insertAdjacentHTML('beforeend', contents);
    else if (isHome && hero) hero.insertAdjacentHTML('beforeend', scene);
    else if (footer) footer.insertAdjacentHTML('beforebegin', scene);
    else if (main) main.insertAdjacentHTML('afterend', scene);
    else document.body.insertAdjacentHTML('beforeend', scene);
    // Autoplay only when the illustration is visible. The static poster is
    // useful before loading, when autoplay is blocked, and with reduced motion.
    const village = document.querySelector('.holiday-village-film');
    const video = village.querySelector('.holiday-village-video');
    const play = village.querySelector('.holiday-village-play');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, userPaused = false, explicitPlay = false, failed = false;
    let visibilityTimer;
    const galleryActive = () => [...document.querySelectorAll('video[data-gallery-video]')]
      .some(player => !player.paused && !player.ended);
    video.muted = true;
    video.defaultMuted = true;
    const updateControl = () => {
      const playing = !video.paused;
      const label = playing ? 'Pause Christmas village animation' : 'Play Christmas village animation';
      play.setAttribute('aria-label', label);
      play.title = label;
      play.querySelector('span').textContent = playing ? 'Ⅱ' : '▶';
      play.querySelector('.village-play-text').textContent = playing ? 'Pause' : 'Play';
    };
    const syncVillage = () => {
      if (failed || !visible || document.hidden || userPaused || galleryActive() || (motion.matches && !explicitPlay)) {
        video.pause();
        updateControl();
        return;
      }
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      video.play().catch(updateControl);
    };
    try { userPaused = sessionStorage.getItem('holiday-village-paused') === '1'; } catch { /* optional storage */ }
    play.addEventListener('click', () => {
      userPaused = !video.paused;
      explicitPlay = !userPaused;
      if (explicitPlay) {
        clearTimeout(visibilityTimer);
        visible = true;
        // An explicit choice to watch the village wins over the walkthrough.
        for (const gallery of document.querySelectorAll('video[data-gallery-video]')) {
          if (!gallery.paused) gallery.pause();
        }
      }
      try { sessionStorage.setItem('holiday-village-paused', userPaused ? '1' : '0'); } catch { /* optional storage */ }
      syncVillage();
    });
    video.addEventListener('play', updateControl);
    video.addEventListener('pause', updateControl);
    video.addEventListener('error', () => {
      failed = true;
      video.removeAttribute('src');
      video.load();
      play.hidden = true;
    });
    const motionChanged = () => { explicitPlay = false; syncVillage(); };
    if (motion.addEventListener) motion.addEventListener('change', motionChanged);
    else motion.addListener(motionChanged);
    document.addEventListener('visibilitychange', syncVillage);
    // The foreground walkthrough gets exclusive playback. Release the
    // decorative decoder so WebKit can start a user-requested movie reliably.
    document.addEventListener('play', event => {
      if (!event.target.matches?.('video[data-gallery-video]')) return;
      video.pause();
      if (video.hasAttribute('src')) {
        video.removeAttribute('src');
        video.load();
      }
      updateControl();
    }, true);
    for (const type of ['pause', 'ended']) {
      document.addEventListener(type, event => {
        if (event.target.matches?.('video[data-gallery-video]')) syncVillage();
      }, true);
    }
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        clearTimeout(visibilityTimer);
        const intersecting = entries[0].isIntersecting && entries[0].intersectionRatio >= .1;
        if (!intersecting) {
          visible = false;
          syncVillage();
          return;
        }
        // Disregard transient visibility during initial fragment restoration
        // and rapid scrolling. The full poster remains visible immediately.
        visibilityTimer = setTimeout(() => {
          visible = true;
          syncVillage();
        }, 240);
      }, {threshold: .1});
      observer.observe(village);
    } else { visible = true; syncVillage(); }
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
    if (isHome) document.documentElement.removeAttribute('data-home-snow-paused');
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
    // Measure after browser layout rather than forcing synchronous reflow
    // immediately after inserting/unhiding the seasonal elements.
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        tree.toggleAttribute('data-tree-visible', entry.isIntersecting);
      });
      observer.observe(tree);
    } else tree.setAttribute('data-tree-visible', '');
    schedule();
  }
})();
