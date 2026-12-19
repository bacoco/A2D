(() => {
  const images = new URL('images/', document.currentScript.src);
  const dialog = document.querySelector('#cinema');
  const stage = dialog.querySelector('.stage');
  const movies = [...document.querySelectorAll('.screen')];
  const nav = [...document.querySelectorAll('.themes a')];
  const sections = nav.map(a => document.querySelector(a.hash));
  function syncTheme() {
    const current = sections.filter(el => el.getBoundingClientRect().top <= innerHeight * .35).pop() || sections[0];
    nav.forEach((a,i) => {
      if (sections[i] === current) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll',syncTheme,{passive:true});
  window.addEventListener('resize',syncTheme);
  syncTheme();
  let restore;
  function pauseOthers(active) {
    for (const v of document.querySelectorAll('video')) if (v !== active) v.pause();
  }
  function enlarge(screen) {
    const v = screen.querySelector('video');
    const running = !v.paused;
    pauseOthers(v);
    const original = screen.parentNode;
    const slot = document.createElement('div');
    slot.style.height = screen.offsetHeight + 'px';
    original.replaceChild(slot, screen);
    stage.append(screen);
    dialog.querySelector('h2').textContent = screen.dataset.title;
    dialog.querySelector('a').href = v.src;
    restore = () => {
      v.pause();
      slot.replaceWith(screen);
    };
    dialog.showModal();
    if (running) v.play().catch(() => {});
  }
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.addEventListener('close', () => restore?.());

  for (const screen of movies) {
    const {movie, count, title} = screen.dataset;
    const find = (selector) => screen.querySelector(selector);
    const v = find('video');
    const start = find('.start');
    const slide = find('.slide');
    const status = find('[role=status]');
    const toggle = find('.toggle');
    let index = 0;
    let unavailable = false;
    function page(n) {
      index = Math.max(0, Math.min(n, count - 1));
      slide.src = new URL(movie + '-' + index + '.webp?v=19', images).href;
      slide.alt = title + ', étape ' + (index + 1);
      find('.count').textContent = (index + 1) + ' / ' + count;
      find('[data-dir="-1"]').disabled = index === 0;
      find('[data-dir="1"]').disabled = index === count - 1;
    }
    function steps(enabled) {
      pauseOthers();
      slide.hidden = find('.arrows').hidden = !enabled;
      v.hidden = enabled;
      start.hidden = enabled || v.controls;
      toggle.textContent = enabled ? 'Retour à la vidéo' : 'Voir étape par étape';
      toggle.hidden = unavailable;
      if (enabled) page(index);
    }
    function fallback() {
      unavailable = true;
      status.hidden = false;
      status.textContent = 'Lecture vidéo indisponible. Parcourez les images avec les flèches.';
      steps(true);
    }
    function play() {
      if (unavailable) return steps(true);
      pauseOthers(v);
      start.hidden = true;
      v.controls = true;
      v.play().catch((err) => {
        if (err.name === 'NotSupportedError') fallback();
        else if (err.name !== 'AbortError') start.hidden = false;
      });
    }
    v.controls = false;
    start.hidden = false;
    start.onclick = play;
    v.onplay = () => pauseOthers(v);
    v.onerror = fallback;
    toggle.onclick = () => steps(slide.hidden);
    for (const btn of screen.querySelectorAll('[data-dir]')) {
      btn.onclick = () => page(index + Number(btn.dataset.dir));
    }
    find('.enlarge-film').onclick = () => enlarge(screen);
    if (movie === 'decouvrir') {
      for (const btn of document.querySelectorAll('.watch')) btn.onclick = () => {
        enlarge(screen);
        if (!unavailable) {
          steps(false);
          v.currentTime = 0;
          play();
        }
      };
    }
  }
})();
