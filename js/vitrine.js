/* Vitrine — carrossel contínuo + foto ampliada (lightbox)
   - desliza sozinho; desacelera até parar com o mouse em cima
   - arrastar com mouse ou dedo; a rolagem da página dá um empurrão extra
   - clique abre a foto inteira, que cresce a partir do próprio quadro */
(() => {
  const vit = document.querySelector('.vit');
  const track = vit && vit.querySelector('.vit-track');
  const lb = document.querySelector('.lb');
  if (!vit || !track || !lb) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobQ = window.matchMedia('(max-width: 1024px)');
  const touch = () => mobQ.matches || !window.matchMedia('(hover:hover)').matches;
  const items = [...track.children];
  const originals = items.filter(b => !b.hasAttribute('aria-hidden'));
  const N = originals.length;
  const SRC = originals.map(b => b.querySelector('img').getAttribute('src'));
  const ALT = originals.map(b => b.querySelector('img').getAttribute('alt'));

  /* ---------------- carrossel ---------------- */
  let setW = 0, x = 0, mult = 1, target = 1, boost = 0, last = performance.now(), visible = true, running = false;
  let drag = null, moved = false, pauseUntil = 0, snap = null;

  const measure = () => {
    setW = items[N].offsetLeft - items[0].offsetLeft;
  };
  const wrap = () => {
    if (!setW) return;
    while (x <= -setW) x += setW;
    while (x > 0) x -= setW;
  };
  const paint = () => { track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`; };
  const cardW = () => items[0].getBoundingClientRect().width || 300;

  const tick = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    mult += (target - mult) * Math.min(1, dt * 3.2);
    if (snap) {                                   // celular: assenta suavemente no quadro mais próximo
      const k = Math.min(1, (t - snap.t0) / snap.d);
      const e = 1 - Math.pow(1 - k, 3);
      x = snap.from + (snap.to - snap.from) * e;
      if (k >= 1) snap = null;
    } else if (!drag) {
      // celular: ritmo mais lento e uma pausa depois do toque, para não sair andando logo em seguida
      const speed = touch() ? cardW() / 16 : cardW() / 11;
      const rest = t < pauseUntil ? 0 : 1;
      x -= speed * mult * rest * dt + boost * dt;
      boost *= Math.pow(0.04, dt);
    }
    wrap(); paint();
    if (visible && !lb.classList.contains('open')) requestAnimationFrame(tick); else running = false;
  };
  const run = () => { if (running || reduce) return; running = true; last = performance.now(); requestAnimationFrame(tick); };

  if (reduce) {
    vit.classList.add('no-js');
    items.slice(N).forEach(b => b.remove());
  } else {
    measure();
    window.addEventListener('resize', () => { measure(); wrap(); paint(); });
    window.addEventListener('load', measure);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); }).observe(vit);

    const hoverable = window.matchMedia('(hover:hover)').matches;
    if (hoverable) {
      vit.addEventListener('pointerenter', () => { target = 0; });
      vit.addEventListener('pointerleave', () => { target = 1; });
    }
    // só o foco de teclado pausa (no celular o toque também dá foco ao quadro)
    vit.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) target = 0; });
    vit.addEventListener('focusout', () => { target = 1; });

    // arrastar
    vit.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      snap = null;
      if (touch()) pauseUntil = performance.now() + 2600;
      drag = { sx: e.clientX, sy: e.clientY, x0: x, lx: e.clientX, lt: performance.now(), v: 0, id: e.pointerId, on: false };
      moved = false;
    });
    vit.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.on) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }   // rolagem vertical no celular
        drag.on = true; moved = true; vit.classList.add('is-drag');
        try { vit.setPointerCapture(e.pointerId); } catch (_) {}
      }
      const now = performance.now();
      drag.v = (e.clientX - drag.lx) / Math.max(1, now - drag.lt) * 1000;
      drag.lx = e.clientX; drag.lt = now;
      drag.dx = dx; x = drag.x0 + dx; wrap(); paint();
    });
    const endDrag = () => {
      if (!drag) return;
      if (drag.on) {
        if (touch()) {
          // no celular: sem arremesso. Avança no máximo um quadro e assenta nele.
          const w = (items[1].offsetLeft - items[0].offsetLeft) || cardW();
          const cur = drag.x0 + drag.dx;                      // posição sem dar a volta
          const n0 = Math.round(drag.x0 / w);
          const moved1 = cur - n0 * w;
          let n = n0;
          if (moved1 < -w * 0.2 || drag.v < -250) n = n0 - 1;  // arrastou para a esquerda: próximo quadro
          else if (moved1 > w * 0.2 || drag.v > 250) n = n0 + 1;
          const to = n * w;
          snap = { from: cur, to, t0: performance.now(), d: Math.min(520, 260 + Math.abs(to - cur) * 0.9) };
          boost = 0; pauseUntil = performance.now() + 2600;
        } else {
          boost = Math.max(-2500, Math.min(2500, -drag.v));
        }
      }
      drag = null; vit.classList.remove('is-drag');
    };
    vit.addEventListener('pointerup', endDrag);
    vit.addEventListener('pointercancel', endDrag);
    vit.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopImmediatePropagation(); moved = false; } }, true);

    // vitrine em ritmo constante: a rolagem da página não acelera mais o carrossel
    run();
  }

  /* ---------------- foto ampliada ---------------- */
  const img = lb.querySelector('.lb-img');
  const bg = lb.querySelector('.lb-bg');
  const nEl = lb.querySelector('.lb-n');
  lb.querySelector('.lb-t').textContent = String(N).padStart(2, '0');
  const ui = [...lb.querySelectorAll('.lb-btn, .lb-cnt, .lb-cta')];
  const cta = lb.querySelector('.lb-cta');
  const G = window.gsap;
  let cur = 0, opener = null, busy = false;

  const fitBox = () => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const mob = vw < 641;
    let h = vh * (mob ? 0.74 : 0.8), w = h * 532 / 749;
    const maxW = vw * (mob ? 0.9 : 0.8);
    if (w > maxW) { w = maxW; h = w * 749 / 532; }
    return { w, h, l: (vw - w) / 2, t: (vh - h) / 2 - vh * 0.04 };
  };
  const place = () => {
    const b = fitBox();
    Object.assign(img.style, { width: b.w + 'px', height: b.h + 'px', left: b.l + 'px', top: b.t + 'px' });
    return b;
  };
  const setPhoto = (i) => {
    cur = (i + N) % N;
    img.src = SRC[cur]; img.alt = ALT[cur];
    nEl.textContent = String(cur + 1).padStart(2, '0');
    if (cta) {
      const url = window.PB_WA && window.PB_WA(`Olá! Vi a foto ${cur + 1} da vitrine no site e quero provar um vestido parecido.`);
      if (url) { cta.href = url; cta.target = '_blank'; cta.rel = 'noopener'; }
      else { cta.href = '#agendar'; cta.removeAttribute('target'); }
    }
  };
  const visibleCard = (i) => {
    const vw = window.innerWidth;
    const cands = items.filter(b => +b.dataset.i === i);
    let best = null, bestD = Infinity;
    cands.forEach(b => {
      const r = b.getBoundingClientRect();
      if (r.right > 0 && r.left < vw) {
        const d = Math.abs(r.left + r.width / 2 - vw / 2);
        if (d < bestD) { bestD = d; best = b; }
      }
    });
    return best;
  };
  const lockScroll = (on) => {
    const l = window.__lenis;
    if (l) on ? l.stop() : l.start();
    document.documentElement.style.overflow = on ? 'hidden' : '';
  };

  const open = (btn) => {
    if (busy) return;
    opener = btn;
    setPhoto(+btn.dataset.i);
    lb.hidden = false; lb.classList.add('open');
    document.dispatchEvent(new Event('pb:lightbox'));
    lockScroll(true);
    const b = place();
    if (!G || reduce) { lb.querySelector('.lb-x').focus(); return; }
    busy = true;
    G.killTweensOf([img, bg, ui]);
    if (touch()) {
      G.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' });
      G.fromTo(img, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'power2.out', onComplete: () => { busy = false; } });
      G.fromTo(ui, { opacity: 0 }, { opacity: 1, duration: 0.35, delay: 0.15 });
      lb.querySelector('.lb-x').focus({ preventScroll: true });
      return;
    }
    const r = btn.getBoundingClientRect();
    G.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
    G.fromTo(img, { x: r.left - b.l, y: r.top - b.t, scale: r.width / b.w, borderRadius: 0 },
      { x: 0, y: 0, scale: 1, duration: 0.65, ease: 'power3.inOut', onComplete: () => { busy = false; } });
    G.fromTo(ui, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05, delay: 0.45 });
    lb.querySelector('.lb-x').focus({ preventScroll: true });
  };

  const close = () => {
    if (busy || lb.hidden) return;
    const finish = () => {
      lb.hidden = true; lb.classList.remove('open');
      document.dispatchEvent(new Event('pb:lightbox'));
      G && G.set([img, bg, ui], { clearProps: 'all' }); place();
      lockScroll(false);
      const back = visibleCard(cur) || opener;
      back && back.focus({ preventScroll: true });
      run();
    };
    if (!G || reduce) { finish(); return; }
    busy = true;
    if (touch()) {
      G.to(ui, { opacity: 0, duration: 0.15 });
      G.to(bg, { opacity: 0, duration: 0.3, ease: 'power1.inOut' });
      G.to(img, { opacity: 0, scale: 0.98, duration: 0.28, ease: 'power1.in', onComplete: () => { busy = false; finish(); } });
      return;
    }
    const card = visibleCard(cur);
    const b = fitBox();
    G.to(ui, { opacity: 0, duration: 0.2 });
    G.to(bg, { opacity: 0, duration: 0.55, ease: 'power2.inOut', delay: 0.1 });
    if (card) {
      const r = card.getBoundingClientRect();
      G.to(img, { x: r.left - b.l, y: r.top - b.t, scale: r.width / b.w, duration: 0.55, ease: 'power3.inOut',
        onComplete: () => { busy = false; finish(); } });
    } else {
      G.to(img, { opacity: 0, scale: 0.92, duration: 0.4, ease: 'power2.in', onComplete: () => { busy = false; finish(); } });
    }
  };

  const go = (dir) => {
    if (busy) return;
    if (!G || reduce) { setPhoto(cur + dir); return; }
    busy = true;
    const dx = touch() ? 20 : 60;
    G.to(img, { x: -dx * dir, opacity: 0, duration: touch() ? 0.2 : 0.28, ease: 'power2.in', onComplete: () => {
      setPhoto(cur + dir);
      const show = () => G.fromTo(img, { x: dx * dir, opacity: 0 }, { x: 0, opacity: 1, duration: touch() ? 0.35 : 0.55, ease: touch() ? 'power2.out' : 'expo.out',
        onComplete: () => { busy = false; } });
      img.complete ? show() : img.addEventListener('load', show, { once: true });
    } });
  };

  items.forEach(b => b.addEventListener('click', () => open(b)));
  if (cta) cta.addEventListener('click', e => {
    if (cta.getAttribute('href').startsWith('#')) {        // sem número: fecha e leva à chamada final
      e.preventDefault(); e.stopImmediatePropagation();
      close();
      setTimeout(() => {
        const t = document.querySelector('#agendar');
        window.__lenis ? window.__lenis.scrollTo(t, { duration: 1.4 }) : t.scrollIntoView({ behavior: 'smooth' });
      }, 900);
    } else if (window.PB_TRACK) window.PB_TRACK('vitrine-foto-' + (cur + 1));
  });
  lb.querySelector('.lb-x').addEventListener('click', close);
  lb.querySelector('.lb-prev').addEventListener('click', () => go(-1));
  lb.querySelector('.lb-next').addEventListener('click', () => go(1));
  bg.addEventListener('click', close);
  window.addEventListener('resize', () => { if (!lb.hidden) place(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'Tab') {                       // mantém o foco dentro da foto ampliada
      const f = [...lb.querySelectorAll('.lb-cta, .lb-btn')];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  // deslizar no celular
  let sw = null;
  img.addEventListener('pointerdown', e => { sw = { x: e.clientX, y: e.clientY }; });
  img.addEventListener('pointerup', e => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    else if (dy > 90) close();
  });
})();
