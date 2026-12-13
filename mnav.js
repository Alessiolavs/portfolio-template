/*! Portfolio template by Alessio Lavigna (https://alessiolavigna.com) — MIT */
// Menu mobile a tutto schermo, condiviso da Projects e Resources.
(() => {
  const menu=document.querySelector('#menu'), panel=document.querySelector('#panel');
  if(!menu || !panel || !panel.querySelector('.mnav-close')) return;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
// Menu mobile a tutto schermo: si apre e si chiude con un cerchio centrato sul pulsante Menu.
const panelClose=panel.querySelector('.mnav-close'), clock=panel.querySelector('#mnav-clock');
const clockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Zurich',hour:'2-digit',minute:'2-digit'});
let clockTimer=0, panelAnimation=null;
function panelCircle(open){
  const r=menu.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
  const R=Math.max(...[[0,0],[innerWidth,0],[0,innerHeight],[innerWidth,innerHeight]].map(([a,b])=>Math.hypot(a-x,b-y)));
  const frames=['circle(0px at '+x+'px '+y+'px)','circle('+R+'px at '+x+'px '+y+'px)'];
  panelAnimation?.cancel();
  if(reduced.matches) return Promise.resolve();
  panelAnimation=panel.animate({clipPath:open?frames:frames.reverse()},{duration:open?620:480,easing:'cubic-bezier(.45,0,.2,1)'});
  return panelAnimation.finished.catch(()=>{});
}
function setPanel(open){
  menu.setAttribute('aria-expanded',String(open));
  if(open){
    clock.textContent=clockFormat.format(new Date());
    clockTimer=setInterval(()=>{clock.textContent=clockFormat.format(new Date());},15000);
    panel.hidden=false;
    panelCircle(true);
    panelClose.focus({preventScroll:true});
  } else {
    clearInterval(clockTimer);
    panelCircle(false).then(()=>{ if(menu.getAttribute('aria-expanded')==='false') panel.hidden=true; });
    menu.focus({preventScroll:true});
  }
}
menu.onclick=()=>setPanel(panel.hidden);
panelClose.onclick=()=>setPanel(false);
addEventListener('keydown',e=>{ if(e.key==='Escape' && !panel.hidden) setPanel(false); });

})();
