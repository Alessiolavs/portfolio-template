/*! Portfolio template by Alessio Lavigna (https://alessiolavigna.com) — MIT */
const main = document.querySelector('main');
const scene = document.querySelector('#scene');
const nav = document.querySelector('nav');
const mobile = matchMedia('(max-width:700px) and (orientation:portrait)');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
// Projects come from content.js
const projects = (window.SITE?.projects || []).map(p => p.id);
const cards = [], dots = [];
let position = 0, target = 0, pointer = null, moved = false;
let clickedCard = null;
const dragThreshold = 6;
let held = false, resumeAt = 0, activeCard;
let glide = 0;
let cornerLag = 0, layoutVersion = 0, lastGeometry = "";
window.galleryInteracting=()=>Boolean(pointer || Math.abs(glide)>12);
let sceneRect;
const corners = document.querySelector(".corners");
let size, radius, perspective, centers, lengths, circumference;
const wrap = (value, period) => ((value + period/2) % period + period) % period - period/2;

function clearPreview() {
  activeCard?.classList.remove('active');
  activeCard = null;
}
let cursor = null, hoverCandidate = null;
const bounds = [];
function cardAtCursor(point = cursor) {
  if(!point) return null;
  const vertical = mobile.matches;
  const rendered = galleryLens.hitTest?.(point);
  if(rendered !== undefined) return rendered;
  const axis = vertical ? point.y : point.x;
  const cross = Math.abs(vertical ? point.x : point.y);
  const face = bounds.find(face => face && axis >= face.start && axis <= face.end);
  if(!face) return null;
  const fraction = (axis-face.start)/(face.end-face.start);
  const halfHeight = face.near + fraction*(face.far-face.near);
  return cross <= halfHeight ? face.card : null;
}
function trackHover() {
  const card = held && !pointer ? cardAtCursor() : null;
  if(card === hoverCandidate) return;
  clearPreview();
  hoverCandidate = card;
  if(card) preview(card);
}
function preview(card) {
  if(card===activeCard) return;
  clearPreview();
  activeCard = card;
  card?.classList.add('active');
}
function openProject(card, point) {
  if(window.projectOverlay) window.projectOverlay.open(Number(card.dataset.id), {from: posterRect(card), point});
  else location.assign(card.href);
}
// Rettangolo a schermo del poster dentro una card, per il volo verso il dettaglio.
function posterRect(card) {
  const projected = galleryLens.posterRect?.(card);
  if(projected !== undefined) return projected;
  const r = card.querySelector('.poster').getBoundingClientRect();
  return r.width && r.height ? r : null;
}
window.galleryPosterRect = id => {
  const card = cards.find(c => Number(c.dataset.id) === id);
  const r = card && posterRect(card);
  return r && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight ? r : null;
};
function select(i) {
  glide=0;
  clearPreview();
  target = position + wrap(centers[i] - position, circumference);
  resumeAt = performance.now() + 1800;
}
projects.forEach((id,i) => {
  const card = document.createElement('a');
  card.className = 'card';
  card.tabIndex = -1;
  card.draggable = false;
  card.href = 'project.html?id=' + id + '&v=full-height-poster';
  card.dataset.id = id;
  card.setAttribute('aria-label', (window.SITE.projects[i].title || 'Project ' + id));
  const source = role => {
    const file = id+'-'+role+'.webp';
    return 'assets/images/'+file;
  };
  card.innerHTML = '<img class="mock" draggable="false" alt=""><span class="reveal"><img class="poster" draggable="false" alt=""></span>';
  const [mock,poster] = card.querySelectorAll('img');
  card.media = [mock,poster];
  poster.addEventListener('load',()=>{
    card.style.setProperty('--paper-ratio',poster.naturalWidth/poster.naturalHeight);
  },{once:true});
  for(const image of card.media) image.addEventListener("load",()=>galleryLens.warm?.(image),{once:true});
  mock.src=source('mockup');
  poster.src=source('poster');
  scene.append(card);
  cards.push(card);
  const dot = document.createElement('button');
  dot.setAttribute('aria-label','Go to '+(window.SITE.projects[i].title || 'project '+id));
  dot.onclick = () => select(i);
  nav.append(dot);
  dots.push(dot);
});
// Scrub the index continuously between adjacent project centers.
let scrub = null;
function indexCoordinate(event) {
  return mobile.matches ? event.clientY : event.clientX;
}
nav.addEventListener('pointerdown', event => {
  if(scrub || !event.isPrimary || event.button!==0) return;
  const first=dots[0].getBoundingClientRect();
  const step=mobile.matches ? first.height : first.width;
  const origin=(mobile.matches ? first.top : first.left)+step/2;
  const start=indexCoordinate(event);
  const index=Math.max(0,Math.min(dots.length-1,Math.round((start-origin)/step)));
  scrub={id:event.pointerId,start,step,origin,dragging:false,
    cycle:Math.round((position-centers[index])/circumference)*circumference};
  glide=0;
  clearPreview();
  event.target.setPointerCapture(event.pointerId);
});
nav.addEventListener('pointermove', event => {
  if(scrub?.id!==event.pointerId) return;
  const coordinate=indexCoordinate(event);
  if(!scrub.dragging && Math.abs(coordinate-scrub.start)<3) return;
  scrub.dragging=true;
  nav.classList.add('scrubbing');
  const index=Math.max(0,Math.min(dots.length-1,(coordinate-scrub.origin)/scrub.step));
  const lower=Math.floor(index), upper=Math.ceil(index);
  target=scrub.cycle+centers[lower]+(centers[upper]-centers[lower])*(index-lower);
  scrub.nearest=Math.round(index);
});
let ignorePointerClick=false;
function finishScrub(event) {
  if(scrub?.id!==event.pointerId) return;
  if(scrub.dragging){
    target=scrub.cycle+centers[scrub.nearest];
    resumeAt=performance.now()+1800;
    ignorePointerClick=true;
    setTimeout(()=>{ignorePointerClick=false;},0);
  }
  scrub=null;
  nav.classList.remove('scrubbing');
}
nav.addEventListener('pointerup',finishScrub);
nav.addEventListener('lostpointercapture',finishScrub);
nav.addEventListener('pointercancel',finishScrub);
nav.addEventListener('click',event=>{
  if(ignorePointerClick && event.detail) event.stopImmediatePropagation();
},true);
function layout() {
  sceneRect=scene.getBoundingClientRect();
  layoutVersion++;
  const vertical = mobile.matches;
  // Projected silhouette of a cylinder: R / sqrt(1 + 2R / cameraDistance).
  // Fit its tangent points inside the viewport, regardless of the current card.
  const radiusRatio = vertical ? 2.5 : 2.65;
  const cameraRatio = vertical ? 3.15 : 3;
  const halfSpan = radiusRatio / Math.sqrt(1 + 2*radiusRatio/cameraRatio);
  const axisLength = vertical ? sceneRect.height : sceneRect.width;
  const gutter = Math.max(20, axisLength*.035);
  const preferred = vertical ? innerWidth*.78 : innerHeight*.5;
  size = Math.min(preferred, (axisLength/2-gutter)/halfSpan);
  lengths = cards.map((card,i) => {
    const ratio = (card.firstChild.naturalWidth/card.firstChild.naturalHeight || .68);
    const length = size * (vertical ? 1/ratio : ratio);
    // Mobile: la ruota è più larga (+15% e poi +15%, solo in larghezza; l’altezza del nastro non cambia).
    card.style.width = (vertical ? size*1.3225 : length)+'px';
    card.style.height = (vertical ? length : size)+'px';
    return length;
  });
  centers = [0];
  for(let i=1;i<cards.length;i++) centers.push(centers[i-1]+(lengths[i-1]+lengths[i])/2+4);
  circumference = centers.at(-1)+(lengths.at(-1)+lengths[0])/2+4;
  radius = size*(vertical ? 2.5 : 2.65);
  perspective = size*(vertical?3.15:3.0);
  scene.style.setProperty('--perspective', perspective+'px');
}
cards.forEach(card=>card.firstChild.addEventListener('load',layout));
addEventListener('resize',layout);
layout();
let mobileWasActive=false;
let previousTime = performance.now(), closest = 0;
function frame(now) {
  const dt = Math.min((now-previousTime)/1000,.04);
  previousTime = now;
  if(glide){
    const decay=Math.exp(-1.35*dt);
    target+=glide*(1-decay)/1.35;
    glide*=decay;
    if(Math.abs(glide)<3) glide=0;
  }
  if(!glide && !pointer && !scrub && !document.body.classList.contains('project-open') && (!held || mobile.matches) && (!activeCard || mobile.matches) && now>resumeAt && !reduced.matches && !nav.contains(document.activeElement)) target += (mobile.matches ? -1 : 1) * size * .12 * dt;
  const lastPosition = position;
  position += (target-position)*-Math.expm1(-(scrub?.dragging?40:pointer?22:10)*dt);
  if(Math.abs(target-position)<.01) position=target;
  const follow = 1 - Math.exp(-6 * dt);
  const speed = (position-lastPosition) / Math.max(.001,dt) / size;
  cornerLag += (Math.tanh(speed*.45)*11 - cornerLag) * follow;
  const motion = !reduced.matches;
  corners.style.transform = motion ? 'translateX('+cornerLag+'px) skewX('+(cornerLag*.12)+'deg)' : '';
  let bend = motion ? Math.tanh((target-position)/(size*.5)) : 0;
  bend *= Math.abs(bend);
  const geometryKey=[position,layoutVersion,scene.classList.contains("gpu")].join("/");
  if(geometryKey!==lastGeometry){
  lastGeometry=geometryKey;
  const direction = mobile.matches ? -1 : 1;
  let nearest = Infinity;
  const faces = [];
  const fallback = !scene.classList.contains("gpu");
  cards.forEach((card,i)=>{
    const delta = wrap(centers[i]-position,circumference);
    if(Math.abs(delta)<nearest){nearest=Math.abs(delta);closest=i;}
    const angle = direction*delta/radius;
    const half = lengths[i]/2;
    const ribbonStart=direction*delta-half, ribbonEnd=direction*delta+half;
    if(!fallback){
      // Visible stretch of the ribbon. With few cards the ring is shorter than what the
      // camera sees, so a card can be in view twice: draw every copy that falls inside,
      // instead of making it jump from one edge to the other.
      const limit=radius*Math.acos(radius/(radius+perspective));
      const copies=Math.ceil((limit+half)/circumference)+1;
      for(let k=-copies;k<=copies;k++){
        const d=direction*(delta+k*circumference);
        if(d+half>-limit && d-half<limit) faces.push({card,angle:d/radius,ribbonStart:d-half,ribbonEnd:d+half});
      }
      return;
    }
    const shift = motion ? Math.tanh(angle*.95)*7 : 0;
    if(fallback) card.firstChild.style.transform = 'translate('+ (mobile.matches?0:shift)+'%,'+(mobile.matches?shift:0)+'%) scale(1.18)';
    const axis = radius*Math.sin(angle);
    const z = radius*(Math.cos(angle)-1);
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    const leftScale = perspective/(perspective-z-half*sine);
    const rightScale = perspective/(perspective-z+half*sine);
    const start = (axis-half*cosine)*leftScale;
    const end = (axis+half*cosine)*rightScale;
    const visible = Math.abs(angle)<1.65 && end>start;
    if(fallback) card.style.visibility = visible ? 'visible':'hidden';
    if(visible) faces.push({card,angle,ribbonStart,ribbonEnd,axis,z,start,end,delta,near:size*leftScale/2,far:size*rightScale/2});
  });
  // Keep four screen pixels between projected edges, including through a drag.
  if(!fallback){
    faces.sort((a,b)=>a.ribbonStart-b.ribbonStart);
    bounds.splice(0,bounds.length,...faces);
  } else {
  faces.sort((a,b)=>a.start-b.start);
  let running = 0, weightSum = 0, offsetSum = 0;
  for(const face of faces) {
    face.offset = running-face.start;
    const weight = Math.exp(-Math.abs(face.delta/size)*5);
    weightSum += weight;
    offsetSum += weight*face.offset;
    running += face.end-face.start+4;
  }
  bounds.length = 0;
  for(const face of faces) {
    const offset = face.offset-offsetSum/weightSum;
    face.start += offset; face.end += offset;
    bounds.push(face);
    const vertical = mobile.matches;
    if(!fallback) continue;
    const slide = vertical ? 'translateY' : 'translateX';
    const rotate = vertical ? 'rotateX' : 'rotateY';
    face.card.style.transform = 'translate(-50%,-50%) '+slide+'('+offset+'px) perspective('+perspective+'px) translate3d('+(vertical?0:face.axis)+'px,'+(vertical?face.axis:0)+'px,'+face.z+'px) '+rotate+'('+(vertical?-face.angle:face.angle)+'rad)';
  }
  }
  }
  if(mobile.matches){
    // Use the actual viewport midpoint, including the mobile scene offset.
    const viewportCenter=innerHeight/2;
    const sceneCenter=sceneRect.top+sceneRect.height/2;
    const angle=-wrap(centers[closest]-position,circumference)/radius;
    const projectedY=radius*Math.sin(angle)/(1+radius*(1-Math.cos(angle))/perspective);
    const distance=Math.abs(sceneCenter+projectedY-viewportCenter);
    preview(distance<innerHeight*.15 ? cards[closest] : null);
  } else if(held) trackHover();
  else if(activeCard && mobileWasActive) clearPreview();
  mobileWasActive=mobile.matches;
  galleryLens.draw(bounds, mobile.matches, size, activeCard, reduced.matches, now, position, bend);
  if(dots[closest].getAttribute('aria-current')!=='true') {
    dots.forEach((dot,i)=>dot.setAttribute('aria-current',String(i===closest)));
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function rememberMouse(e) {
  const rect = sceneRect;
  cursor = {x:e.clientX-rect.left-rect.width/2,y:e.clientY-rect.top-rect.height/2};
}
main.onpointerenter = e => {
  if(e.pointerType !== 'mouse') return;
  rememberMouse(e);
  held = true;
  // Hover pauses autoplay; the release velocity and target keep settling.
};
main.onpointerleave = () => { held = false; cursor=null; hoverCandidate=null; clearPreview(); };
const coordinate = e => mobile.matches ? -e.clientY : e.clientX;
main.onpointerdown = e => {
  if(pointer || e.button!==0)return;
  rememberMouse(e);
  clickedCard = null;
  const card = scene.classList.contains('gpu') ? cardAtCursor() : e.target.closest('.card');
  clearPreview();
  pointer = {id:e.pointerId,start:coordinate(e),last:coordinate(e),time:e.timeStamp,velocity:0,card,x:e.clientX,y:e.clientY};
  glide=0; target=position; moved=false;
  main.setPointerCapture(e.pointerId);
};
main.onpointermove = e => {
  if(e.pointerType==='mouse') rememberMouse(e);
  if(pointer?.id!==e.pointerId)return;
  const x=coordinate(e);
  if(!moved && Math.abs(x-pointer.start)<=dragThreshold)return;
  moved=true; if(!mobile.matches) clearPreview(); main.classList.add('drag');
  const delta=pointer.last-x;
  const distance=delta*1.25;
  const elapsed=Math.max(1,e.timeStamp-pointer.time);
  pointer.velocity+=(distance*1000/elapsed-pointer.velocity)*-Math.expm1(-elapsed/42);
  advance(distance);
  pointer.last=x; pointer.time=e.timeStamp;
};
function advance(delta) {
  const span=mobile.matches ? innerHeight : innerWidth;
  target=position+Math.max(-span,Math.min(span,target-position+delta));
  resumeAt=performance.now()+1100;
}
main.onpointerup = main.onpointercancel = main.onlostpointercapture = e => {
  if(pointer?.id!==e.pointerId)return;
  if(moved) {
    if(!reduced.matches && e.type==='pointerup'){
      const launch=pointer.velocity*Math.exp(-(e.timeStamp-pointer.time)/75);
      const limit=size*5;
      glide=limit*Math.tanh(launch/limit);
    }
  }
  else if(e.type==='pointerup' && Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<=dragThreshold) {
    clickedCard = pointer.card;
  }
  pointer=null;
  hoverCandidate=null;
  main.classList.remove('drag');
};
main.addEventListener('click', e => {
  if(e.detail === 0) return;
  e.preventDefault();
  const card = clickedCard;
  clickedCard = null;
  if(card) openProject(card, {x: e.clientX, y: e.clientY});
});
main.onwheel = e => {
  if(e.ctrlKey) return;
  e.preventDefault();glide=0;clearPreview();hoverCandidate=null;
  const unit=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1;
  const delta=mobile.matches ? -(e.deltaY || e.deltaX) : e.deltaX+e.deltaY;
  advance(delta*unit);
};
main.onkeydown = e => {
  if(e.key==='Escape'){clearPreview();return;}
  if(e.key==='Enter' || e.key===' '){e.preventDefault();openProject(cards[closest]);return;}
  const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1}[e.key];
  if(step){e.preventDefault();select((closest+step+cards.length)%cards.length);}
};
