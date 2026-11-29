/* Decorative motion: blueprint intro, drifting design cursors, selection box. No data, no claims. */
(function(){
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const small=matchMedia('(max-width:820px)').matches;
const B=document.body;
// 1. Blueprint intro: wireframe blocks with selection handles, then dissolve into the real hero
if(!reduce && !sessionStorage.getItem('introSeen')){
  const o=document.createElement('div');o.id='intro';o.setAttribute('aria-hidden','true');
  const W=innerWidth,H=innerHeight;
  const boxes=small?[
   [6,10,88,6,'nav 358×44'],[6,19,50,5,'script'],[6,25,72,12,'name 280×96'],[6,39,60,9,'surname'],[6,50,88,14,'text'],[6,67,40,6,'button'],[6,76,60,4,'stats'],[14,84,56,14,'portrait']
  ]:[
   [8,6,84,6,'nav 1100×48'],[8,22,12,6,'script'],[8,29,40,17,'name 520×140'],[8,48,34,15,'surname'],[8,66,38,10,'intro text'],[8,80,16,6,'button'],[62,18,30,66,'portrait 340×512'],[8,90,40,4,'stats']
  ];
  boxes.forEach((b,i)=>{const d=document.createElement('div');d.className='ib'+(b[4].startsWith('name')||b[4].startsWith('portrait')?' red':'');
    d.style.cssText=`left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%;animation-delay:${i*90}ms`;
    d.innerHTML='<i class="h tl"></i><i class="h tr"></i><i class="h bl"></i><i class="h br"></i><em>'+b[4]+'</em>';o.appendChild(d);});
  B.appendChild(o);
  B.classList.add('introing');
  setTimeout(()=>{o.classList.add('out');B.classList.remove('introing');B.classList.add('introdone');},small?1700:2000);
  setTimeout(()=>{o.remove();},2900);
  sessionStorage.setItem('introSeen','1');
}
// 2. Drifting design cursors (decorative, unlabeled people-free tags)
if(!reduce){
  const layer=document.createElement('div');layer.id='curs';layer.setAttribute('aria-hidden','true');B.appendChild(layer);
  const cols=['#ff4433','#38bdf8','#a3e635','#f5c542','#c084fc'],tags=['UI','API','ML','CSS','3D'];
  const n=small?3:5;const cs=[];
  for(let i=0;i<n;i++){const e=document.createElement('div');e.className='cur';
    e.innerHTML='<svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 1l12 7-5.2 1.4L6.6 15z" fill="'+cols[i]+'" stroke="#0b0b0c" stroke-width="1"/></svg><span style="background:'+cols[i]+'">'+tags[i]+'</span>';
    layer.appendChild(e);cs.push({e,p:Math.random()*100,sx:.00022+Math.random()*.00018,sy:.00018+Math.random()*.00018,ax:Math.random()*6,ay:Math.random()*6});}
  let t0=performance.now();
  (function loop(t){
    if(!B.classList.contains('calm')){
      const W=innerWidth,H=innerHeight;
      cs.forEach(c=>{const x=(.5+.46*Math.sin(t*c.sx+c.ax)*Math.cos(t*c.sx*.37+c.p))*W,y=(.5+.44*Math.sin(t*c.sy+c.ay)*Math.cos(t*c.sy*.5+c.p))*H;
        c.e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';});
    }
    requestAnimationFrame(loop);
  })(t0);
}
// 3. Selection box that follows the element at the middle of the screen
const sel=document.createElement('div');sel.id='sel';sel.setAttribute('aria-hidden','true');
sel.innerHTML='<i class="h tl"></i><i class="h tr"></i><i class="h bl"></i><i class="h br"></i><em></em>';B.appendChild(sel);
const targets=()=>[...document.querySelectorAll('main h2, .card-p, .pc, .timeline li, .hero-h1, .portrait img, .stats')];
let cur=null;
function pick(){
  const mid=innerHeight*(small?.5:.5);let best=null,bd=1e9;
  targets().forEach(el=>{const r=el.getBoundingClientRect();if(r.height<20||r.bottom<0||r.top>innerHeight)return;
    if(r.top<=mid&&r.bottom>=mid){const a=r.width*r.height;if(a<bd){bd=a;best=el;}}});
  if(!best){sel.classList.remove('on');cur=null;return;}
  const r=best.getBoundingClientRect();
  sel.style.transform='translate('+(r.left-3)+'px,'+(r.top-3)+'px)';sel.style.width=(r.width+6)+'px';sel.style.height=(r.height+6)+'px';
  if(best!==cur){sel.querySelector('em').textContent=Math.round(r.width)+' × '+Math.round(r.height);cur=best;}
  sel.classList.add('on');
}
let tick=false;function sched(){if(!tick){tick=true;requestAnimationFrame(()=>{tick=false;pick();});}}
addEventListener('scroll',sched,{passive:true});addEventListener('resize',sched);setInterval(sched,400);
setTimeout(sched,2400);
})();
