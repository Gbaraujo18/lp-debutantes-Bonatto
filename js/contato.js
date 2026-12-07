/* Contato — liga os botões ao WhatsApp com mensagem por seção, links das redes e barra fixa no celular.
   O número e os links ficam em window.PB_CONTATO, no <head> do index.html. */
(() => {
  const C = window.PB_CONTATO || {};
  const num = String(C.whatsapp || '').replace(/\D/g, '');

  const MSG = {
    atelie:   'Olá! Vim pelo site e quero conhecer o ateliê para o vestido de debutante.',
    vitrine:  'Olá! Vi a vitrine de vestidos no site e quero conhecer o ateliê.',
    prova:    'Olá! Vim pelo site e quero agendar uma prova de vestido de debutante.',
    formatos: 'Olá! Vim pelo site e quero agendar uma prova. Quero entender as opções: sob medida, primeira locação ou vestidos do acervo.',
    valores:  'Olá! Vim pelo site, vi os valores e quero agendar uma visita ao ateliê.',
    visita:   'Olá! Vim pelo site e quero agendar uma visita ao ateliê.'
  };

  // devolve o link do WhatsApp com a mensagem, ou null se o número ainda não foi preenchido
  const wa = (texto) => num ? `https://wa.me/${num}?text=${encodeURIComponent(texto)}` : null;
  window.PB_WA = wa;

  const track = (secao) => {
    try {
      if (window.gtag) gtag('event', 'whatsapp_click', { secao });
      if (window.fbq) fbq('track', 'Contact', { secao });
      if (window.dataLayer) dataLayer.push({ event: 'whatsapp_click', secao });
    } catch (e) {}
  };
  window.PB_TRACK = track;

  document.querySelectorAll('[data-wa]').forEach(a => {
    const key = a.dataset.wa;
    const url = wa(MSG[key] || MSG.visita);
    if (!url) return;                      // sem número: o botão continua levando ao fim da página
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.addEventListener('click', () => track(key));
  });

  [['.soc-ig', C.instagram], ['.soc-fb', C.facebook]].forEach(([sel, url]) => {
    const a = document.querySelector(sel);
    if (!a) return;
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    else { a.removeAttribute('href'); a.style.cursor = 'default'; a.setAttribute('aria-disabled', 'true'); }
  });

  /* barra fixa no celular: aparece depois do topo e some na chamada final e no rodapé */
  const bar = document.querySelector('.wa-bar');
  const start = document.querySelector('.s-car');
  const stops = [document.querySelector('.s-cta'), document.querySelector('.s-ftr')].filter(Boolean);
  if (!bar || !start) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    const past = start.getBoundingClientRect().top < vh * 0.35;
    const atEnd = stops.some(s => { const r = s.getBoundingClientRect(); return r.top < vh && r.bottom > 0; });
    const lbOpen = document.querySelector('.lb.open');
    bar.classList.toggle('on', past && !atEnd && !lbOpen);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  document.addEventListener('pb:lightbox', onScroll);
  update();
})();

/* FAQ em grade: perguntas da mesma linha com a mesma altura (desktop) */
(() => {
  const grid = document.querySelector('.faq-grid');
  if (!grid) return;
  const sums = [...grid.querySelectorAll('.fq > summary')];
  const fit = () => {
    sums.forEach(s => { s.style.minHeight = ''; });
    if (window.matchMedia('(max-width: 1024px)').matches) return;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length || 3;
    for (let i = 0; i < sums.length; i += cols) {
      const row = sums.slice(i, i + cols);
      const h = Math.max(...row.map(s => s.getBoundingClientRect().height));
      row.forEach(s => { s.style.minHeight = h + 'px'; });
    }
  };
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fit, 120); });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(fit);
})();
