/*! Portfolio template by Alessio Lavigna (https://alessiolavigna.com) — MIT */
// Preloader della home, senza librerie. Tempi e curve presi dal template EDDY:
// lettere 0,9 s expo.out ogni 0,06 s, pausa 0,35 s, secondo giro (uscita 0,6 s expo.in),
// tendina 1,3 s expo.inOut che taglia via schermo e nome.
// Si vede solo il nome in ink bleed, che resta fino all'uscita con la tendina.
// Si vede una volta per sessione; con ?intro nell'indirizzo si rivede sempre.
(() => {
  const root = document.documentElement;
  const pre = document.querySelector('.preloader');
  if (!pre || !root.classList.contains('pl')) { pre?.remove(); return; }
  const EASE = { out: 'cubic-bezier(.16,1,.3,1)', in: 'cubic-bezier(.7,0,.84,0)', io: 'cubic-bezier(.87,0,.13,1)' };
  const P = { letter: 900, stagger: 60, pause: 350, out: 600, wait: 50, settle: .35, curtain: 1300, hero: 450, dry: 500 };
  const NAME = (window.SITE && window.SITE.name) || document.title;

  const word = pre.querySelector('.preloader__word');
  const chars = [];
  // One box per word: on phones the first word goes to the top, the second to the bottom.
  let group = null;
  for (const c of NAME) {
    if (c === ' ') { word.insertAdjacentHTML('beforeend', '<span class="pl-sp"></span>'); group = null; continue; }
    if (!group) { group = document.createElement('span'); group.className = 'pl-w'; word.append(group); }
    const m = document.createElement('span');
    m.className = 'pl-m';
    m.innerHTML = '<span class="pl-ch"><span class="pl-s"></span><span class="pl-i" aria-hidden="true"></span></span>';
    m.querySelector('.pl-s').textContent = c;
    m.querySelector('.pl-i').textContent = c;
    group.append(m);
    chars.push(m.firstChild);
  }

  // Forza dell'inchiostro proporzionale alla dimensione del testo
  const fs = parseFloat(getComputedStyle(word).fontSize);
  pre.querySelector('#pl-ink feMorphology').setAttribute('radius', (fs * .006).toFixed(2));
  pre.querySelector('#pl-ink feGaussianBlur').setAttribute('stdDeviation', (fs * .028).toFixed(2));

  const n = chars.length;

  // 1. le lettere salgono nelle maschere già gonfie d'inchiostro
  chars.forEach((ch, i) => {
    const delay = i * P.stagger;
    ch.animate([{ transform: 'translateY(115%)' }, { transform: 'translateY(0)' }],
      { duration: P.letter, delay, easing: EASE.out, fill: 'forwards' });
  });

  // 2. secondo giro: ogni lettera esce in alto e rientra da sotto, sempre con l'inchiostro
  const second = (n - 1) * P.stagger + P.letter + P.pause;
  const loop = P.out + P.letter;
  const split = P.out / loop;
  chars.forEach((ch, i) => {
    const delay = second + i * P.stagger;
    ch.animate([
      { transform: 'translateY(0)', easing: EASE.in },
      { transform: 'translateY(-115%)', offset: split },
      { transform: 'translateY(115%)', offset: split, easing: EASE.out },
      { transform: 'translateY(0)' }
    ], { duration: loop, delay, fill: 'forwards' });
  });

  const lastIn = (n - 1) * P.stagger + P.out;
  const curtainAt = second + lastIn + P.letter * P.settle + P.wait;

  // La tendina parte quando la home ha finito di caricare (e non prima della fine del secondo giro).
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
  const timeline = new Promise(r => setTimeout(r, curtainAt));
  Promise.all([loaded, timeline]).then(curtain);

  // 3. la tendina sale dal basso e taglia via il fondo grigio e il nome, che resta fermo
  function curtain() {
    pre.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }],
      { duration: P.curtain, easing: EASE.io, fill: 'forwards' });
    setTimeout(() => root.classList.add('pl-reveal'), P.hero);
    setTimeout(finish, P.curtain);
  }

  function finish() {
    root.classList.remove('pl', 'pl-reveal');
    pre.remove();
    try { sessionStorage.setItem('pl-done', '1'); } catch {}
  }
})();
