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
  const MOB = window.matchMedia('(max-width: 1024px)');

  /* ---------- scroll suave ---------- */
  let lenis = null;
  try {
    lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1 });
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
  // entrada sutil: só um leve deslocamento com fade
  const rise = (el, vars = {}) => gsap.fromTo(el,
    { y: 18, opacity: 0 },
    { y: 0, opacity: 1, duration: 1.1, ease: EASE, clearProps: 'transform', ...vars });

  const onEnter = (trigger, fn, start = 'top 82%') =>
    ScrollTrigger.create({ trigger, start, once: true, onEnter: fn });

  const mobile = window.matchMedia('(max-width: 1024px)').matches;
  const lines = (el) => {
    // no celular as quebras do desktop (<br class="d">) ficam ocultas; tirá-las evita que o SplitText quebre a linha no lugar errado
    if (mobile) document.querySelectorAll(el + ' br.d').forEach(br => br.replaceWith(' '));
    return SplitText.create(el, { type: 'lines', linesClass: 'ln' }).lines;
  };

  const unveil = (box, delay = 0) => {           // foto surgindo com fade e um zoom bem leve
    gsap.set(box, { opacity: 0, '--s': 1.05 });
    return () => gsap.to(box, { opacity: 1, '--s': 1, duration: 1.4, ease: 'power2.out', delay });
  };

  const init = () => {
    /* ---------- intro (topo) ---------- */
    const hero = $('.s-hero');
    const subLines = lines('#t-sub');
    const tl = gsap.timeline({ defaults: { ease: EASE }, onStart: done });
    tl.from('.s-hdr > *', { opacity: 0, duration: 0.9, stagger: 0.06, clearProps: 'transform,opacity' }, 0)
      .from('.i-hero', { scale: 1.04, opacity: 0, duration: 1.6, ease: 'power2.out' }, 0)
      .from('.tex, .hero-grad', { opacity: 0, duration: 1.2 }, 0.1)
      .add(rise('#t-eye', { duration: 1 }), 0.3)
      .add(rise('#t-h1a'), 0.38)
      .add(rise('#t-h1b'), 0.46)
      .from(subLines, { y: 12, opacity: 0, duration: 1, stagger: 0.06 }, 0.56)
      .from('.btn-w', { y: 30, opacity: 0, duration: 1.1 }, 0.72)
      .from('.scroll', { opacity: 0, duration: 1 }, 0.9);

    /* ---------- topo fica parado e a vitrine sobe por cima ---------- */
    const mom = $('.s-car');
    const vcs = $$('.vc');
    gsap.set(vcs, { opacity: 0 });
    onEnter(mom, () => gsap.to(vcs, { opacity: 1, duration: 1.2, ease: 'power1.out',
      stagger: 0.02, clearProps: 'opacity' }), 'top bottom');
    // escurecimento leve da foto e parallax do texto, calculados pela posição real da vitrine
    // (sem ScrollTrigger: não fica preso escuro se as medidas mudarem depois do carregamento)
    const dim = $('.hero-dim');
    let fxTick = false;
    const heroFx = () => {
      fxTick = false;
      const vh = window.innerHeight;
      // no celular o topo rola normalmente: sem escurecer nem deslocar o texto
      if (MOB.matches) { dim.style.opacity = 0; hero.style.setProperty('--hy', '0px'); return; }
      const p = Math.min(1, Math.max(0, (vh - mom.getBoundingClientRect().top) / vh));
      dim.style.opacity = (p * 0.22).toFixed(3);
      hero.style.setProperty('--hy', (-40 * p).toFixed(1) + 'px');
    };
    const queueFx = () => { if (!fxTick) { fxTick = true; requestAnimationFrame(heroFx); } };
    window.addEventListener('scroll', queueFx, { passive: true });
    window.addEventListener('resize', queueFx);
    if (lenis) lenis.on('scroll', queueFx);
    heroFx();

    /* ---------- títulos ---------- */
    const titles = [['#t-uma', '#t-tres'], ['#t-esc', '#t-oela'], ['#t-ja', '#t-aqui'],
                    ['#t-pb'], ['#t-perg'], ['#t-ela', '#t-quinze'], ['#t-val1', '#t-val2']];
    titles.forEach(group => {
      const els = group.map(s => $(s)).filter(Boolean);
      gsap.set(els, { y: 18, opacity: 0 });
      onEnter(els[0], () => els.forEach((el, i) => rise(el, { delay: i * 0.1 })), 'top 88%');
    });

    /* ---------- três entradas e três formatos ---------- */
    [['.card', 0.08], ['.opc', 0.08]].forEach(([sel, gap]) => {
      const items = $$(sel);
      const plays = items.map((el, i) => unveil(el, i * gap));
      onEnter(items[0], () => plays.forEach(p => p()), 'top 85%');
    });

    /* ---------- valores: cartões surgem em fade, um a um ---------- */
    const pvs = $$('.s-val .pv, .s-val .pw');
    if (pvs.length) {
      gsap.set(pvs, { y: 14, opacity: 0 });
      onEnter(pvs[0], () => gsap.to(pvs, { y: 0, opacity: 1, duration: 1, ease: EASE, stagger: 0.06,
        clearProps: 'transform,opacity' }), 'top 90%');
    }

    /* ---------- botões soltos ---------- */
    ['.btn-car', '.btn-ent', '.btn-opc', '.btn-val', '.btn-gal', '.btn-sob', '.btn-a'].map(b => [b, b]).forEach(([btn, trg]) => {
      gsap.set(btn, { y: 30, opacity: 0 });
      onEnter(trg, () => gsap.to(btn, { y: 0, opacity: 1, duration: 1.1, ease: EASE }), 'top 92%');
    });

    /* ---------- galeria ---------- */
    $$('.s-gal > .ph').forEach((img, i) => {
      const play = unveil(img, (i % 3) * 0.06);
      onEnter(img, play, 'top 92%');
    });

    /* ---------- sobre ---------- */
    onEnter('.i-priscila', unveil('.i-priscila'), 'top 85%');
    gsap.set('.logo-s', { opacity: 0 });
    onEnter('.logo-s', () => gsap.to('.logo-s', { opacity: 1, duration: 1, ease: EASE }));
    const photos = ['.i-priscila-equipe', '.i-priscila-vestido'].map((s, i) => unveil(s, i * 0.08));
    onEnter('.i-priscila-equipe', () => photos.forEach(p => p()), 'top 92%');

    // texto da Priscila acende palavra por palavra conforme a rolagem
    const words = SplitText.create('#t-bio', { type: 'words', wordsClass: 'wd', tag: 'span' }).words;
    gsap.fromTo(words, { opacity: 0.6 }, { opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: '#t-bio', start: 'top 88%', end: 'bottom 72%', scrub: true } });

    /* ---------- FAQ ---------- */
    const faqs = $$('.s-faq .fq');
    gsap.set(faqs, { opacity: 0 });
    onEnter(faqs[0], () => gsap.to(faqs, { opacity: 1, duration: 0.8, ease: 'power2.out', stagger: 0.03 }), 'top 94%');
    faqs.forEach(d => {
      const sum = $('summary', d), ans = $('.ans', d);
      sum.addEventListener('click', e => {
        e.preventDefault();
        if (d.dataset.busy) return;
        d.dataset.busy = 1;
        const end = () => { delete d.dataset.busy; ScrollTrigger.refresh(); lenis && lenis.resize(); };
        if (!d.open) {
          // uma pergunta aberta por vez: fecha a que estiver aberta
          faqs.forEach(o => { if (o !== d && o.open && !o.dataset.busy) {
            const oa = $('.ans', o);
            gsap.to(oa, { height: 0, opacity: 0, duration: 0.4, ease: 'power3.inOut',
              onComplete: () => { o.open = false; gsap.set(oa, { clearProps: 'all' }); } });
          } });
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
    gsap.set(venha, { y: 12, opacity: 0 });
    onEnter('#t-venha', () => gsap.to(venha, { y: 0, opacity: 1, duration: 1, ease: EASE, stagger: 0.06 }), 'top 92%');
    gsap.set('.rule', { scaleX: 0, transformOrigin: '0 50%' });
    gsap.set(['.logo-f', '#t-addr', '.soc'], { y: 8, opacity: 0 });
    onEnter('.s-ftr', () => {
      gsap.to('.rule', { scaleX: 1, duration: 1.2, ease: 'power2.inOut' });
      gsap.to(['.logo-f', '#t-addr', '.soc'], { y: 0, opacity: 1, duration: 0.9, ease: EASE, stagger: 0.05, delay: 0.15 });
    }, 'top 95%');

    ScrollTrigger.refresh();
  };

  const start = () => { try { init(); } catch (e) { console.error(e); done(); } };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
