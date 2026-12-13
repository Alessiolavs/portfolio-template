/*! Portfolio template by Alessio Lavigna (https://alessiolavigna.com) — MIT */
(() => {
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const small = matchMedia('(max-width:700px) and (orientation:portrait)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const TARGETS = '.disciplines a, header > a, #panel a, .about article a, .legal article a, footer a, .back, nav button, #menu, .res-copy, .res-git';
  const REST = 10;
  const LABEL_DELAY = 300, LABEL_REVEAL = 350, LABEL_H = 29, LABEL_GAP = 8;
  const LABEL = { it: 'Scopri progetto', en: 'View project' }[document.documentElement.lang] || 'Scopri progetto';

  const cursor = document.createElement('div');
  cursor.className = 'cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<span class="cursor-green"></span><span class="cursor-label"></span>';
  const green = cursor.firstChild, label = cursor.lastChild;
  label.textContent = LABEL;
  document.body.append(cursor);

  const enabled = () => fine.matches && !small.matches;
  // La X di chiusura: si usa il quadrato dell'icona, non tutta l'area del link.
  const rectOf = el => (el.matches('.back') && el.querySelector('img') || el).getBoundingClientRect();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const cur = { x: 0, y: 0, w: REST, h: REST };
  const vel = { x: 0, y: 0 };
  let mouse = null, visible = false, target = null, labelSince = 0, press = null;
  let toneNode = null, toneValue = '0 0 0';

  function show() { if (!visible) { visible = true; cursor.classList.add('on'); } }
  function hide() { visible = false; cursor.classList.remove('on'); setTarget(null); }

  function move(x, y) {
    const first = !mouse;
    // Direzione del mouse, smorzata: serve alla goccia per partire nel verso del movimento.
    if (!first) {
      vel.x = vel.x * .7 + (x - mouse.x) * .3;
      vel.y = vel.y * .7 + (y - mouse.y) * .3;
    }
    mouse = { x, y };
    if (first) { cur.x = mouse.x - REST / 2; cur.y = mouse.y - REST / 2; }
    show();
  }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') move(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener('mouseout', e => { if (!e.relatedTarget) hide(); });

  // Iframe dello stesso sito (il ritratto 3D in About): il mouse dentro l'iframe non arriva
  // alla pagina, quindi si ascolta anche lì e si riportano le coordinate nella pagina.
  function bindFrame(frame) {
    const attach = () => {
      let win;
      try { win = frame.contentWindow; win.document; } catch { return; }
      if (!win || win.__cursorBound) return;
      win.__cursorBound = true;
      win.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = frame.getBoundingClientRect();
        move(e.clientX + r.left, e.clientY + r.top);
      }, { passive: true });
      // Click nella zona di prossimità anche quando il mouse è sopra l'iframe
      // (es. vicino alla X in About): il clic arriva all'iframe e qui lo giriamo al bersaglio agganciato.
      win.addEventListener('pointerdown', e => {
        press = null;
        if (!enabled() || e.pointerType !== 'mouse' || e.button !== 0 || modified(e) || !target) return;
        const r = frame.getBoundingClientRect();
        press = { target, x: e.clientX + r.left, y: e.clientY + r.top };
      }, true);
      // Il clic si gira al rilascio del tasto: il ritratto può bloccare l'evento click, il pointerup no.
      let fired = false;
      const fire = e => {
        const p = press;
        if (!p || e.button !== 0 || modified(e)) return false;
        const r = frame.getBoundingClientRect();
        if (Math.hypot(e.clientX + r.left - p.x, e.clientY + r.top - p.y) > 6) { press = null; return false; }
        press = null;
        p.target.click();
        return true;
      };
      win.addEventListener('pointerup', e => { fired = fire(e); if (fired) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
      win.addEventListener('click', e => {
        if (fired) { fired = false; e.preventDefault(); e.stopImmediatePropagation(); return; }
        if (fire(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
      }, true);
    };
    frame.addEventListener('load', attach);
    attach();
  }
  document.querySelectorAll('iframe').forEach(bindFrame);
  addEventListener('blur', hide);


  // Ink bleed (variante D) progressivo.
  // Il quadratino tocca la scritta, si dissolve nel punto di ingresso e da lì
  // l'inchiostro si espande lettera per lettera verso le estremità.
  const INK = '.disciplines a, header > a, .about article a, .legal article a:not(.back), footer a, .back, .res-git';
  const LEVELS = 16;          // gradini di intensità condivisi tra tutte le lettere
  // Valori definitivi dell'effetto.
  // absorb: ms in cui la goccia si allunga fino alla scritta · dissolve: ms in cui si scioglie dopo il contatto
  // spread: ms di ritardo per pixel dal punto di arrivo · front: px che partono insieme
  // swell / dry: ms di gonfiamento e di ritorno di una lettera · strength: intensità · range: px di aggancio
  const cfg = { absorb: 200, dissolve: 650, spread: 2, front: 28, swell: 280, dry: 260, strength: 1, range: 40 };
  const svgNS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(svgNS, 'svg');
  defs.setAttribute('width', '0');
  defs.setAttribute('height', '0');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.position = 'absolute';
  function buildFilters() {
    let filters = '';
    for (let i = 1; i <= LEVELS; i++) {
      const k = i / LEVELS * cfg.strength;
      filters += '<filter id="ink-' + i + '" x="-80%" y="-60%" width="260%" height="220%">'
        + '<feMorphology in="SourceGraphic" operator="dilate" radius="' + (.5 * k).toFixed(3) + '"/>'
        + '<feGaussianBlur stdDeviation="' + (.05 + 1.15 * k).toFixed(3) + '"/>'
        + '<feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 14 -6"/>'
        + '</filter>';
    }
    defs.innerHTML = filters;
  }
  buildFilters();
  document.body.append(defs);


  // Filtro "goo" per link: fonde goccia e lettere vicine mentre la goccia si scioglie.
  const gooDefs = document.createElementNS(svgNS, 'svg');
  gooDefs.setAttribute('width', '0');
  gooDefs.setAttribute('height', '0');
  gooDefs.setAttribute('aria-hidden', 'true');
  gooDefs.style.position = 'absolute';
  document.body.append(gooDefs);
  let gooCount = 0;

  const inks = new Map();
  document.querySelectorAll(INK).forEach(link => {
    // La X del dettaglio: l'icona intera si comporta come un'unica lettera.
    const icon = link.querySelector('img');
    let letters;
    if (icon) {
      letters = [{ span: icon, icon: true, k: 0, from: 0, at: 0, level: 0 }];
    } else {
      const text = link.textContent;
      if (!text.trim() || link.children.length) return;
      link.setAttribute('aria-label', link.getAttribute('aria-label') || text.trim());
      link.textContent = '';
      letters = [...text].map(char => {
        const span = document.createElement('span');
        span.className = 'ink-ch';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = char === ' ' ? '\u00a0' : char;
        link.append(span);
        return { span, k: 0, from: 0, at: 0, level: 0 };
      });
    }
    link.classList.add('ink');
    const drop = document.createElement('span');
    drop.className = 'ink-drop';
    drop.setAttribute('aria-hidden', 'true');
    drop.innerHTML = '<svg width="0" height="0" style="display:block;overflow:visible"><path/></svg>';
    link.append(drop);
    const gooId = 'ink-goo-' + (++gooCount);
    const goo = document.createElementNS(svgNS, 'filter');
    goo.id = gooId;
    for (const [k, v] of [['x', '-100%'], ['y', '-250%'], ['width', '300%'], ['height', '600%']]) goo.setAttribute(k, v);
    goo.innerHTML = '<feGaussianBlur in="SourceGraphic" stdDeviation="0"/>'
      + '<feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7"/>';
    gooDefs.append(goo);
    inks.set(link, { letters, drop, gooId, gooBlur: goo.firstChild, goo: 0, active: false, since: 0, ox: 0, oy: 0 });
  });

  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  function setInk(link, on) {
    const ink = inks.get(link);
    if (!ink) return;
    const now = performance.now();
    ink.active = on;
    ink.since = now;
    cursor.classList.toggle('in-ink', on);
    if (on) {
      // Punto di ingresso: il centro del quadratino, portato sul bordo della scritta.
      const r = link.getBoundingClientRect();
      ink.size = cur.w;
      ink.sx = cur.x + cur.w / 2 - r.left;
      ink.sy = cur.y + cur.h / 2 - r.top;
      // Punto di arrivo: sopra la lettera più vicina al quadratino.
      let best = Infinity;
      for (const l of ink.letters) {
        const b = l.span.getBoundingClientRect();
        const cx = b.left + b.width / 2 - r.left, cy = b.top + b.height / 2 - r.top;
        const d = Math.hypot(cx - ink.sx, cy - ink.sy);
        if (d < best && (l.icon || l.span.textContent.trim())) { best = d; ink.ox = cx; ink.oy = cy; }
      }
      // Traiettoria curva: la goccia parte nella direzione del mouse e poi gira verso la scritta.
      const dist = Math.hypot(ink.ox - ink.sx, ink.oy - ink.sy);
      const speed = Math.hypot(vel.x, vel.y);
      const reach = clamp(dist * .8 + speed * 1.5, 10, 70);
      const ux = speed > .3 ? vel.x / speed : (ink.ox - ink.sx) / (dist || 1);
      const uy = speed > .3 ? vel.y / speed : (ink.oy - ink.sy) / (dist || 1);
      // Se il mouse va già verso la scritta, la curva si raddrizza: niente svolta.
      const align = Math.max(0, (ux * (ink.ox - ink.sx) + uy * (ink.oy - ink.sy)) / (dist || 1));
      const straight = align * align;
      const mx = (ink.sx + ink.ox) / 2, my = (ink.sy + ink.oy) / 2;
      ink.cx = ink.sx + ux * reach + (mx - ink.sx - ux * reach) * straight;
      ink.cy = ink.sy + uy * reach + (my - ink.sy - uy * reach) * straight;
      // La testa della goccia tocca le lettere dopo l'allungamento: da lì parte tutto il resto.
      ink.contact = now + cfg.absorb;
      ink.round = 0;
      for (const l of ink.letters) {
        const b = l.span.getBoundingClientRect();
        const d = Math.hypot(b.left + b.width / 2 - r.left - ink.ox, b.top + b.height / 2 - r.top - ink.oy);
        l.from = l.k;
        l.at = ink.contact + Math.max(0, d - cfg.front) * cfg.spread;
      }
    } else {
      for (const l of ink.letters) { l.from = l.k; l.at = now; }
    }
  }

  function stepInk(now) {
    for (const ink of inks.values()) {
      // Goccia: la testa corre verso la scritta e la coda la segue, quindi si allunga.
      // Solo quando la testa tocca le lettere la goccia inizia a rimpicciolire.
      const t = now - ink.since;
      const head = ease(t / cfg.absorb);
      const tail = ease(t / (cfg.absorb * 2.2));
      const shrink = now < ink.contact ? 1 : 1 - ease((now - ink.contact) / cfg.dissolve);
      const size = ink.size * shrink;
      // Scrive nello stile solo quando il valore cambia: niente ricalcoli di stile inutili a ogni fotogramma.
      const vis = ink.active && size > .3 ? 'visible' : 'hidden';
      if (ink.vis !== vis) { ink.vis = vis; ink.drop.style.visibility = vis; }
      if (!ink.active && !ink.goo && !ink.letters.some(l => l.level)) continue;
      if (ink.active && size > .3) {
        const bez = (p, a, c, b) => (1 - p) * (1 - p) * a + 2 * (1 - p) * p * c + p * p * b;
        const hx = bez(head, ink.sx, ink.cx, ink.ox), hy = bez(head, ink.sy, ink.cy, ink.oy);
        const tx = bez(tail, ink.sx, ink.cx, ink.ox), ty = bez(tail, ink.sy, ink.cy, ink.oy);
        const len = Math.hypot(hx - tx, hy - ty);
        const angle = Math.atan2(hy - ty, hx - tx);
        // Forma a goccia: testa tonda verso la scritta, coda appuntita verso il punto di partenza.
        const R = size / 2, L = len + size, c = L - R;
        const svg = ink.drop.firstChild;
        svg.setAttribute('width', L);
        svg.setAttribute('height', size);
        const tailX = Math.max(0, c - R - len * .15);
        svg.firstChild.setAttribute('d',
          'M' + tailX + ' ' + R
          + 'C' + (tailX + (c - tailX) * .55) + ' ' + R + ' ' + c + ' 0 ' + c + ' 0'
          + 'A' + R + ' ' + R + ' 0 1 1 ' + c + ' ' + size
          + 'C' + c + ' ' + size + ' ' + (tailX + (c - tailX) * .55) + ' ' + R + ' ' + tailX + ' ' + R + 'Z');
        ink.drop.style.width = L + 'px';
        ink.drop.style.height = size + 'px';
        ink.drop.style.transformOrigin = (size / 2) + 'px 50%';
        ink.drop.style.transform = 'translate(' + (tx - size / 2) + 'px,' + (ty - size / 2) + 'px) rotate(' + angle + 'rad)';
      }
      // Fusione goccia-lettere: cresce mentre la goccia arriva, cala mentre si scioglie.
      const gooGoal = ink.active ? 1.6 * cfg.strength * (now < ink.contact ? head : shrink) : 0;
      ink.goo = reduced.matches ? 0 : ink.goo + (gooGoal - ink.goo) * .25;
      if (ink.goo < .02) ink.goo = 0;
      const link = ink.drop.parentNode;
      if (ink.goo) {
        ink.gooBlur.setAttribute('stdDeviation', ink.goo.toFixed(3));
        if (ink.filterOn !== true) { ink.filterOn = true; link.style.filter = 'url(#' + ink.gooId + ')'; }
      } else if (ink.filterOn) { ink.filterOn = false; link.style.filter = ''; }
      for (const l of ink.letters) {
        let k;
        if (reduced.matches) k = ink.active ? 1 : 0;
        else if (ink.active) k = now < l.at ? l.from : l.from + (1 - l.from) * ease((now - l.at) / cfg.swell);
        else k = l.from * (1 - ease((now - l.at) / cfg.dry));
        l.k = k;
        const level = Math.round(k * LEVELS);
        if (level !== l.level) {
          l.level = level;
          const wet = level > LEVELS / 3;
          // L'icona non ha un colore di testo: diventa nera con brightness(0).
          l.span.style.filter = (level ? 'url(#ink-' + level + ')' : '') + (l.icon && wet ? ' brightness(0)' : '');
          l.span.classList.toggle('wet', wet);
        }
      }
    }
  }

  function setTarget(next) {
    if (next === target) return;
    if (target) { target.classList.remove('is-near'); setInk(target, false); }
    if (next) { next.classList.add('is-near'); setInk(next, true); }
    target = next;
  }

  // Bersaglio più vicino entro 14 px dal rettangolo visibile, escludendo elementi nascosti, inerti o coperti.
  let targetCache = null, targetCacheAt = 0;
  function findTarget() {
    let best = null, bestDistance = Infinity;
    // Elenco dei bersagli ricalcolato al massimo ogni 500 ms, non a ogni fotogramma.
    const now = performance.now();
    if (!targetCache || now - targetCacheAt > 500) { targetCache = [...document.querySelectorAll(TARGETS)]; targetCacheAt = now; }
    for (const el of targetCache) {
      if (el.closest('[inert],[hidden]') || !el.getClientRects().length) continue;
      const r = rectOf(el);
      if (!r.width || !r.height) continue;
      const dx = Math.max(r.left - mouse.x, 0, mouse.x - r.right);
      const dy = Math.max(r.top - mouse.y, 0, mouse.y - r.bottom);
      const distance = Math.hypot(dx, dy);
      if (distance > cfg.range || distance >= bestDistance) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.pointerEvents === 'none') continue;
      const hit = document.elementFromPoint(clamp(mouse.x, r.left + 1, r.right - 1), clamp(mouse.y, r.top + 1, r.bottom - 1));
      if (!hit || !(hit === el || el.contains(hit))) continue;
      best = el; bestDistance = distance;
    }
    return best;
  }

  // Nero su sfondo CSS chiaro, bianco su sfondo CSS scuro.
  function tone(node) {
    if (node === toneNode) return toneValue;
    toneNode = node;
    toneValue = '0 0 0';
    for (let n = node; n && n.nodeType === 1; n = n.parentElement) {
      const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
      if (!m || (m[3] !== undefined && +m[3] < .5)) continue;
      const light = (.2126 * m[0] + .7152 * m[1] + .0722 * m[2]) / 255;
      toneValue = light < .5 ? '255 255 255' : '0 0 0';
      break;
    }
    return toneValue;
  }

  // Scheda del carosello sotto il mouse (la home la marca con .active).
  function hoveringCard() {
    const main = document.querySelector('body[data-view="index"] > main');
    if (!main || document.body.classList.contains('project-open') || main.classList.contains('drag')) return false;
    const r = main.getBoundingClientRect();
    if (mouse.x < r.left || mouse.x > r.right || mouse.y < r.top || mouse.y > r.bottom) return false;
    return Boolean(main.querySelector('.card.active'));
  }

  const easeOut = t => 1 - Math.pow(1 - t, 3);

  function frame(now) {
    requestAnimationFrame(frame);
    stepInk(now);
    const on = enabled();
    document.documentElement.classList.toggle('has-cursor', on);
    if (!on || !mouse) { if (target) setTarget(null); return; }

    setTarget(visible ? findTarget() : null);
    const wantLabel = visible && !target && hoveringCard();
    if (wantLabel && !labelSince) labelSince = now;
    if (!wantLabel) labelSince = 0;
    const labelTime = labelSince ? now - labelSince - LABEL_DELAY : -1;

    // Il quadratino resta sempre un quadratino: nessun contenitore attorno a link e pulsanti.
    let tx, ty, tw, th, rgb;
    // Resources (desktop): sopra una riga il quadratino si mette a fianco del titolo della risorsa.
    const under = document.elementFromPoint(mouse.x, mouse.y);
    const resRow = (!target || target.matches('.res-copy')) && under?.closest?.('.res-row');
    const resName = resRow && resRow.querySelector('.res-name');
    let snapped = false;
    if (resName && resName.getClientRects().length) {
      const r = resName.getBoundingClientRect();
      tw = th = REST; tx = r.left - REST - 12; ty = r.top + r.height / 2 - REST / 2;
      snapped = true;
    } else if (!target && labelTime >= 0) {
      tw = label.offsetWidth + 16; th = LABEL_H;
      tx = mouse.x - tw / 2; ty = mouse.y - LABEL_GAP - th;
    } else {
      tw = th = REST; tx = mouse.x - REST / 2; ty = mouse.y - REST / 2;
    }
    rgb = tone(under);

    const kp = reduced.matches ? 1 : snapped ? .1 : .14;
    const ks = reduced.matches ? 1 : .24;
    cur.x += (tx - cur.x) * kp;
    cur.y += (ty - cur.y) * kp;
    cur.w += (tw - cur.w) * ks;
    cur.h += (th - cur.h) * ks;
    const settled = Math.abs(cur.w - tw) < .8 && Math.abs(cur.h - th) < .8;

    // Targhetta verde: rivelazione per scala dopo il ritardo, spenta subito all'uscita.
    const reveal = labelTime >= 0 ? clamp(labelTime / LABEL_REVEAL, 0, 1) : 0;
    green.style.transform = 'scale(' + easeOut(reveal) + ')';
    label.style.opacity = labelTime >= 0 ? clamp((reveal - .2) / .6, 0, 1) : 0;

    cursor.style.transform = 'translate(' + cur.x + 'px,' + cur.y + 'px)';
    cursor.style.width = cur.w + 'px';
    cursor.style.height = cur.h + 'px';
    cursor.style.borderRadius = labelTime >= 0 && settled ? '6px' : '3px';
    cursor.style.backgroundColor = 'rgb(' + rgb + ')';
  }
  requestAnimationFrame(frame);

  // Click nella zona di prossimità: stesso bersaglio, spostamento ≤ 6 px, nessun modificatore.
  const modified = e => e.ctrlKey || e.metaKey || e.shiftKey || e.altKey;
  addEventListener('pointerdown', e => {
    press = null;
    if (!enabled() || e.pointerType !== 'mouse' || e.button !== 0 || modified(e) || !target) return;
    if (e.target.closest?.('a, button, input, select, textarea, label, [role="button"]')) return;
    press = { target, x: e.clientX, y: e.clientY };
  }, true);
  addEventListener('click', e => {
    const p = press;
    press = null;
    if (!p || !e.isTrusted || e.button !== 0 || modified(e)) return;
    if (target !== p.target || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    p.target.click();
  }, true);
})();
