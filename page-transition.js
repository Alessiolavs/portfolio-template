/*! Portfolio template by Alessio Lavigna (https://alessiolavigna.com) — MIT */
// Passaggio tra pagine con un cerchio che si allarga dal punto del clic.
// Usa le View Transitions tra documenti (nessuna libreria); dove non sono supportate, la navigazione resta normale.
(() => {
  const KEY = 'page-transition-point';
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');

  // Prima di lasciare la pagina: salva il punto del clic sui link interni.
  document.addEventListener('click', e => {
    const link = e.target.closest?.('a[href]');
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || link.target === '_blank' || url.protocol === 'mailto:') return;
    sessionStorage.setItem(KEY, JSON.stringify({ x: e.clientX, y: e.clientY, at: Date.now() }));
  }, true);

  // All'arrivo: la nuova pagina si rivela dentro un cerchio che parte dal punto salvato.
  addEventListener('pagereveal', e => {
    if (!e.viewTransition) return;
    if (reduced.matches) { e.viewTransition.skipTransition(); return; }
    let point = null;
    try { point = JSON.parse(sessionStorage.getItem(KEY)); } catch {}
    sessionStorage.removeItem(KEY);
    if (!point || Date.now() - point.at > 4000) point = { x: innerWidth / 2, y: innerHeight / 2 };
    const radius = Math.max(...[[0, 0], [innerWidth, 0], [0, innerHeight], [innerWidth, innerHeight]]
      .map(([x, y]) => Math.hypot(x - point.x, y - point.y)));
    e.viewTransition.ready.then(() => {
      document.documentElement.animate({
        clipPath: [
          'circle(0px at ' + point.x + 'px ' + point.y + 'px)',
          'circle(' + radius + 'px at ' + point.x + 'px ' + point.y + 'px)',
        ],
      }, {
        duration: 760,
        easing: 'cubic-bezier(.45,0,.2,1)',
        pseudoElement: '::view-transition-new(root)',
      });
    });
  });
})();
