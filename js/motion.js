/* Animações da LP Debutantes — referência de movimento: casamomo.at
   Lenis (scroll suave) + GSAP / ScrollTrigger / SplitText */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const done = () => { window.__motionReady = true; root.classList.remove('anim'); };
  if (reduce || !window.gsap || !window.ScrollTrigger) { done(); return; }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const EASE = 'expo.out';

  /* ---------- scroll suave ---------- */
  let lenis = null;
  try {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } catch (e) { lenis = null; }
  window.__lenis = lenis;

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id.length > 1 && document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(target, { duration: 1.6 }) : target.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- botões: letras rolando no hover ---------- */
  $$('.btn > span.tx').forEach(label => {
    const txt = label.textContent;
    label.setAttribute('aria-label', txt);
    label.innerHTML = [...txt].map((c, i) =>
      `<span class="ch" aria-hidden="true" data-ch="${c === ' ' ? ' ' : c}" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`
    ).join('');
    label.classList.add('roll');
  });

  /* ---------- helpers ---------- */
  const rise = (el, vars = {}) => gsap.fromTo(el,
    { yPercent: 70, opacity: 0, clipPath: 'inset(0% -6% 100% -6%)' },
    { yPercent: 0, opacity: 1, clipPath: 'inset(-40% -6% -40% -6%)', duration: 1.25, ease: EASE,
      clearProps: 'clipPath', ...vars });

  const onEnter = (trigger, fn, start = 'top 82%') =>
    ScrollTrigger.create({ trigger, start, once: true, onEnter: fn });

  const mobile = window.matchMedia('(max-width: 1024px)').matches;
  const lines = (el) => {
    // no celular as quebras do desktop (<br class="d">) ficam ocultas; tirá-las evita que o SplitText quebre a linha no lugar errado
    if (mobile) document.querySelectorAll(el + ' br.d').forEach(br => br.replaceWith(' '));
    return SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln' }).lines;
  };

  const unveil = (box, delay = 0) => {           // foto entrando de baixo para cima
    gsap.set(box, { clipPath: 'inset(100% 0% 0% 0%)', '--s': 1.22 });
    return () => gsap.to(box, { clipPath: 'inset(0% 0% 0% 0%)', '--s': 1, duration: 1.5,
      ease: 'expo.inOut', delay, clearProps: 'clipPath' });
  };

  const init = () => {
    /* ---------- intro (topo) ---------- */
    const hero = $('.s-hero');
    const subLines = lines('#t-sub');
    const tl = gsap.timeline({ defaults: { ease: EASE }, onStart: done });
    tl.from('.s-hdr > *', { y: -24, opacity: 0, duration: 1.1, stagger: 0.08, clearProps: 'transform,opacity' }, 0)
      .from('.i-hero', { scale: 1.18, opacity: 0, duration: 2.2, ease: 'power3.out' }, 0)
      .from('.tex, .hero-grad', { opacity: 0, duration: 1.6 }, 0.2)
      .add(rise('#t-eye', { duration: 1.1 }), 0.45)
      .add(rise('#t-h1a', { duration: 1.3 }), 0.55)
      .add(rise('#t-h1b', { duration: 1.3 }), 0.68)
      .from(subLines, { yPercent: 105, duration: 1.1, stagger: 0.08 }, 0.85)
      .from('.btn-w', { y: 30, opacity: 0, duration: 1.1 }, 1.1)
      .from('.scroll', { opacity: 0, scale: 0.8, duration: 1.2 }, 1.3);

    /* ---------- topo fica parado e a vitrine sobe por cima ---------- */
    const mom = $('.s-car');
    gsap.fromTo(mom, { clipPath: 'inset(9% 7% 0% 7% round 28px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: mom, start: 'top bottom', end: 'top 15%', scrub: true } });
    const vcs = $$('.vc');
    gsap.set(vcs, { clipPath: 'inset(100% 0% 0% 0%)' });
    onEnter(mom, () => gsap.to(vcs, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.out',
      stagger: 0.05, clearProps: 'clipPath' }), 'top bottom');
    // escurecimento leve da foto e parallax do texto, calculados pela posição real da vitrine
    // (sem ScrollTrigger: não fica preso escuro se as medidas mudarem depois do carregamento)
    const dim = $('.hero-dim');
    let fxTick = false;
    const heroFx = () => {
      fxTick = false;
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - mom.getBoundingClientRect().top) / vh));
      dim.style.opacity = (p * 0.35).toFixed(3);
      hero.style.setProperty('--hy', (-90 * p).toFixed(1) + 'px');
    };
    const queueFx = () => { if (!fxTick) { fxTick = true; requestAnimationFrame(heroFx); } };
    window.addEventListener('scroll', queueFx, { passive: true });
    window.addEventListener('resize', queueFx);
    if (lenis) lenis.on('scroll', queueFx);
    heroFx();

    /* ---------- títulos ---------- */
    const titles = [['#t-uma', '#t-tres'], ['#t-esc', '#t-oela'], ['#t-ja', '#t-aqui'],
                    ['#t-pb'], ['#t-perg'], ['#t-ela', '#t-quinze']];
    titles.forEach(group => {
      const els = group.map(s => $(s)).filter(Boolean);
      gsap.set(els, { yPercent: 70, opacity: 0, clipPath: 'inset(0% -6% 100% -6%)' });
      onEnter(els[0], () => els.forEach((el, i) => rise(el, { delay: i * 0.14 })), 'top 85%');
    });

    /* ---------- três entradas e três formatos ---------- */
    [['.card', 0.12], ['.opc', 0.14]].forEach(([sel, gap]) => {
      const items = $$(sel);
      const plays = items.map((el, i) => unveil(el, i * gap));
      onEnter(items[0], () => plays.forEach(p => p()), 'top 85%');
    });

    /* ---------- botões soltos ---------- */
    ['.btn-car', '.btn-ent', '.btn-opc', '.btn-gal', '.btn-sob', '.btn-a'].map(b => [b, b]).forEach(([btn, trg]) => {
      gsap.set(btn, { y: 30, opacity: 0 });
      onEnter(trg, () => gsap.to(btn, { y: 0, opacity: 1, duration: 1.1, ease: EASE }), 'top 92%');
    });

    /* ---------- galeria ---------- */
    $$('.s-gal > .ph').forEach((img, i) => {
      const play = unveil(img, (i % 3) * 0.1);
      onEnter(img, play, 'top 92%');
    });

    /* ---------- sobre ---------- */
    onEnter('.i-priscila', unveil('.i-priscila'), 'top 85%');
    gsap.set('.logo-s', { opacity: 0, y: 20 });
    onEnter('.logo-s', () => gsap.to('.logo-s', { opacity: 1, y: 0, duration: 1.2, ease: EASE }));
    const photos = ['.i-priscila-equipe', '.i-priscila-vestido'].map((s, i) => unveil(s, i * 0.15));
    onEnter('.i-priscila-equipe', () => photos.forEach(p => p()), 'top 92%');

    // texto da Priscila acende palavra por palavra conforme a rolagem
    const words = SplitText.create('#t-bio', { type: 'words', wordsClass: 'wd', tag: 'span' }).words;
    gsap.fromTo(words, { opacity: 0.22 }, { opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: '#t-bio', start: 'top 88%', end: 'bottom 72%', scrub: true } });

    /* ---------- FAQ ---------- */
    const faqs = $$('.s-faq > .fq');
    gsap.set(faqs, { y: 40, opacity: 0 });
    onEnter(faqs[0], () => gsap.to(faqs, { y: 0, opacity: 1, duration: 1.1, ease: EASE, stagger: 0.08 }), 'top 92%');
    faqs.forEach(d => {
      const sum = $('summary', d), ans = $('.ans', d);
      sum.addEventListener('click', e => {
        e.preventDefault();
        if (d.dataset.busy) return;
        d.dataset.busy = 1;
        const end = () => { delete d.dataset.busy; ScrollTrigger.refresh(); lenis && lenis.resize(); };
        if (!d.open) {
          d.open = true;
          gsap.fromTo(ans, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.6,
            ease: 'power3.out', clearProps: 'height', onComplete: end });
        } else {
          gsap.to(ans, { height: 0, opacity: 0, duration: 0.45, ease: 'power3.inOut',
            onComplete: () => { d.open = false; gsap.set(ans, { clearProps: 'all' }); end(); } });
        }
      });
    });

    /* ---------- chamada final e rodapé ---------- */
    const venha = lines('#t-venha');
    gsap.set(venha, { yPercent: 105 });
    onEnter('#t-venha', () => gsap.to(venha, { yPercent: 0, duration: 1.1, ease: EASE, stagger: 0.1 }), 'top 90%');
    gsap.set('.rule', { scaleX: 0, transformOrigin: '0 50%' });
    gsap.set(['.logo-f', '#t-addr', '.soc'], { y: 24, opacity: 0 });
    onEnter('.s-ftr', () => {
      gsap.to('.rule', { scaleX: 1, duration: 1.6, ease: 'expo.inOut' });
      gsap.to(['.logo-f', '#t-addr', '.soc'], { y: 0, opacity: 1, duration: 1.1, ease: EASE, stagger: 0.08, delay: 0.3 });
    }, 'top 95%');

    ScrollTrigger.refresh();
  };

  const start = () => { try { init(); } catch (e) { console.error(e); done(); } };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
