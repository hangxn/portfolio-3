const $ = selector => document.querySelector(selector);
const clock = new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function tick(){ $('time').textContent=clock.format(new Date())+' WIB' }
tick(); setInterval(tick,15000);
const sky=$('canvas'), ctx=sky.getContext('2d'), scene=$('.scene');
const stars=Array.from({length:170},()=>[Math.random(),Math.random()*.86,Math.random()**3*1.6+.35,Math.random()*6]);
let width,height,phase=0,frame,visible=true,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
let pointer={x:-200,y:-200};
function draw(t=0){
 ctx.clearRect(0,0,width,height);
 for(const [u,v,r,a] of stars){
  let x=u*width,y=v*height,d=Math.hypot(x-pointer.x,y-pointer.y);
  ctx.globalAlpha=.58+.37*Math.sin(a+t*.001);
  ctx.fillStyle=d<100?'#ffbb80':'#fff5e7';ctx.beginPath();ctx.arc(x,y,r*(d<100?1.6:1),0,Math.PI*2);ctx.fill();
  if(d<100){ctx.strokeStyle='#ffcf9970';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(pointer.x,pointer.y);ctx.stroke()}
 }
 const p=(t%9500)/1700;
 if(p<1 && !paused){ctx.globalAlpha=Math.sin(p*Math.PI);let x=width*(.6-.5*p),y=height*(.05+.27*p);let g=ctx.createLinearGradient(x,y,x+130,y-60);g.addColorStop(0,'#fff1ca');g.addColorStop(1,'transparent');ctx.strokeStyle=g;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+130,y-60);ctx.stroke()}
}
function loop(t){draw(t);frame=requestAnimationFrame(loop)}
function refresh(){cancelAnimationFrame(frame);document.body.classList.toggle('still',paused);$('#pause').textContent=paused?'▷  Gerakkan langit':'Ⅱ  Jeda gerak';draw();if(visible&&!paused)frame=requestAnimationFrame(loop)}
new ResizeObserver(()=>{width=sky.clientWidth;height=sky.clientHeight;let ratio=Math.min(2,devicePixelRatio);sky.width=width*ratio;sky.height=height*ratio;ctx.scale(ratio,ratio);refresh()}).observe(sky);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(sky);
function reset(){pointer={x:-200,y:-200};scene.style.removeProperty('--x');scene.style.removeProperty('--y')}
$('header').onpointermove=e=>{if(paused)return;pointer={x:e.clientX,y:e.clientY-sky.getBoundingClientRect().top};scene.style.setProperty('--x',(pointer.x/width-.5)*16+'px');scene.style.setProperty('--y',(pointer.y/height-.5)*12+'px')};
$('header').onpointerleave=reset;$('#pause').onclick=()=>{paused=!paused;reset();refresh()};
$('#shift').onclick=()=>{phase=(phase+1)%3;scene.dataset.phase=phase;$('#shift').textContent='◐  '+['Gerhana','Hologram','Nebula'][phase]+'  '+(phase+1)+'/3';if(!paused)$('.portrait').animate([{opacity:.4,filter:'blur(8px)'},{opacity:1,filter:'none'}],480)};
const cards=[...document.querySelectorAll('article')];
for(const button of document.querySelectorAll('.filters button'))button.onclick=()=>{
 $('.filters [aria-pressed=true]').setAttribute('aria-pressed','false');button.setAttribute('aria-pressed','true');
 for(const card of cards)card.hidden=button.dataset.filter!=='all'&&card.dataset.kind!==button.dataset.filter;
};
const dialog=$('dialog');let selected;
function view(card){selected=card;const img=card.querySelector('img'),link=card.querySelector('a');$('dialog img').src=img.src;$('dialog img').alt=img.alt;$('dialog a').href=link.href;$('dialog a').textContent=link.textContent;const single=cards.filter(c=>!c.hidden).length===1;$('#prev').disabled=$('#next').disabled=single}
function move(n){const list=cards.filter(c=>!c.hidden);view(list[(list.indexOf(selected)+n+list.length)%list.length])}
for(const card of cards)card.querySelector('button').onclick=()=>{view(card);dialog.showModal()};
$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1);
dialog.onkeydown=e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)};
let start;dialog.ontouchstart=e=>start=e.touches[0].clientX;dialog.ontouchend=e=>{const diff=start-e.changedTouches[0].clientX;if(Math.abs(diff)>60)move(Math.sign(diff))};
$('#salin').onclick=async()=>{const address=$('footer>a').href.slice(7);try{await navigator.clipboard.writeText(address);$('#salin').textContent='Email tersalin ✓'}catch{prompt('Salin alamat email:',address)}};
