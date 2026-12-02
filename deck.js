(() => {
  const stage = document.getElementById('stage');
  const slides = [...document.querySelectorAll('.slide')];
  const wipe = document.getElementById('wipe');
  const dots = document.getElementById('dots');
  const hint = document.getElementById('hint');
  let cur = -1, busy = false;

  // --- fit 1920x1080 stage into any screen
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  addEventListener('resize', fit); fit();

  // --- split titles into letters
  document.querySelectorAll('.split').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...n.textContent].forEach(c => {
            const s = document.createElement('span');
            s.className = 'ch'; s.textContent = c === ' ' ? ' ' : c; s.style.setProperty('--i', i++);
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  });

  // --- typing effect text
  document.querySelectorAll('.type').forEach(el => { el.dataset.full = el.textContent; });

  // --- dots
  slides.forEach((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', 'Snímka ' + (i + 1));
    b.onclick = e => { e.stopPropagation(); go(i); };
    dots.appendChild(b);
  });

  function restart(slide) {
    // re-trigger CSS animations by re-inserting the node
    const clone = slide.cloneNode(true);
    slide.replaceWith(clone);
    slides[slides.indexOf(slide)] = clone;
    return clone;
  }

  function countUp(el, extraDelay = 0) {
    const from = +el.dataset.from, to = +el.dataset.to, dur = +el.dataset.dur || 1000;
    const delay = (+el.dataset.delay || 0) + extraDelay;
    el.textContent = from;
    setTimeout(() => {
      const t0 = performance.now();
      const step = now => {
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, delay);
  }

  function typeIn(el, delay) {
    const full = el.dataset.full; el.textContent = ' ';
    setTimeout(() => {
      let i = 0;
      const t = setInterval(() => { el.textContent = full.slice(0, ++i); if (i >= full.length) clearInterval(t); }, 55);
    }, delay);
  }

  function animateIn(slide) {
    const cardDelay = el => parseFloat(getComputedStyle(el.closest('[style*="--d"]') || el).getPropertyValue('--d')) * 1000 || 0;
    slide.querySelectorAll('.count').forEach(el => countUp(el, el.dataset.delay ? 0 : cardDelay(el) + 250));
    slide.querySelectorAll('.type').forEach(el => typeIn(el, cardDelay(el) + 300));
  }

  function show(i) {
    slides.forEach(s => s.classList.remove('active'));
    const fresh = restart(slides[i]);
    fresh.classList.add('active');
    animateIn(fresh);
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
    cur = i;
    history.replaceState(null, '', '#' + (i + 1));
  }

  function go(i, withWipe = true) {
    if (busy || i < 0 || i >= slides.length || i === cur) return;
    if (!withWipe || cur < 0) { show(i); return; }
    busy = true;
    wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go');
    setTimeout(() => show(i), 520);
    setTimeout(() => { wipe.classList.remove('go'); busy = false; }, 1150);
  }
  const next = () => go(cur + 1, true);
  const prev = () => go(cur - 1, false);

  addEventListener('keydown', e => {
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === 'Home') go(0, false);
    else if (e.key === 'End') go(slides.length - 1, false);
    else if (e.key === 'f' || e.key === 'F') {
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    } else if (e.key === 'r' || e.key === 'R') { const k = cur; cur = -1; show(k); }
  });
  addEventListener('click', e => { if (e.button === 0) next(); });
  addEventListener('contextmenu', e => { e.preventDefault(); prev(); });
  let tx = null;
  addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 40) dx < 0 ? next() : prev();
    tx = null;
  });

  setTimeout(() => hint.classList.add('hide'), 5000);
  const start = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1)) || 1) - 1));
  show(start);
})();
