import * as THREE from 'three';
import {FontLoader} from './vendor/addons/FontLoader.js';
import {TextGeometry} from './vendor/addons/TextGeometry.js';
import {PROJECTS,SHOTS,GALLERY} from './projects.js';

const byId=Object.fromEntries(PROJECTS.map(p=>[p.id,p]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchOnly=matchMedia('(hover: none)').matches;
const $=s=>document.querySelector(s);
const mobile=()=>innerWidth<700;

/* ---------- cards, filters, dialog ---------- */
const cardsEl=$('#cards');
PROJECTS.forEach(p=>{
  const b=document.createElement('article'); b.className='pc reveal'; b.dataset.t=p.track; b.dataset.id=p.id;
  const shot=SHOTS.has(p.id)?`<img src="assets/shots/${p.id}.jpg" alt="Screenshot of ${p.name}" loading="lazy" width="960" height="600">`:`<div class="ph" aria-hidden="true">${p.name.split(' ').map(w=>w[0]).slice(0,2).join('')}</div>`;
  b.innerHTML=`<button type="button" class="pc-main" aria-label="Case study: ${p.name}"><div class="shot">${shot}<span class="badge">${p.track==='web'?'Full-stack':'AI / ML'}</span></div><div class="body"><h4>${p.name}</h4><p>${p.d}</p><div class="tech">${p.t.map(t=>`<span>${t}</span>`).join('')}</div><span class="more">Case study &rarr;</span></div></button><div class="pc-links">${p.live?`<a class="btn primary" href="${p.live}" target="_blank" rel="noopener">${p.liveLabel||'Live demo'}</a>`:''}${p.code&&p.code!==p.live?`<a class="btn" href="${p.code}" target="_blank" rel="noopener">GitHub</a>`:''}</div>`;
  b.querySelector('.pc-main').addEventListener('click',()=>openProject(p.id));
  if(!touchOnly&&!reduce){
    b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;b.style.transform=`perspective(900px) rotateY(${x*7}deg) rotateX(${-y*7}deg)`;});
    b.addEventListener('pointerleave',()=>{b.style.transform='';});
  }
  cardsEl.append(b);
});
const count=t=>PROJECTS.filter(p=>t==='all'||p.track===t).length;
/* hero numbers read from the project list, so they cannot go stale */
$('#st-projects').textContent=count('all');
$('#st-split').textContent=count('ml')+' / '+count('web');
['all','web','ml'].forEach(t=>$('#n-'+t).textContent=count(t));
document.querySelectorAll('.f').forEach(f=>f.addEventListener('click',()=>{
  document.querySelectorAll('.f').forEach(x=>x.classList.toggle('on',x===f));
  const t=f.dataset.f; cardsEl.querySelectorAll('.pc').forEach(c=>{c.classList.toggle('hide',t!=='all'&&c.dataset.t!==t); c.classList.add('in');});
}));
const dlg=$('#dlg');
const EVID=/automated tests?|held-out|cross-validation|confusion matrix|precision|recall|benchmark|per-class/i;
function openProject(id,fromHash){
  const p=byId[id]; if(!p) return;
  const shot=SHOTS.has(id)?`<div class="d-shot"><img src="assets/shots/${id}.jpg" alt="Screenshot of ${p.name}"></div>`:'';
  const built=p.more.filter(m=>!EVID.test(m)), checks=p.more.filter(m=>EVID.test(m));
  const sec=(h,body)=>body?`<h4 class="cs-h">${h}</h4>${body}`:'';
  const ul=a=>a.length?`<ul>${a.map(m=>`<li>${m}</li>`).join('')}</ul>`:'';
  $('#dlg-body').innerHTML=`${shot}<div class="d-body"><p class="eyebrow">Case study &middot; ${p.track==='web'?'Full-stack web':'AI / ML'}</p><h3 id="dlg-title">${p.name}</h3>${sec('What it does',`<p>${p.d}</p>`)}${sec('Built with',`<div class="tech">${p.t.map(t=>`<span>${t}</span>`).join('')}</div>`)}${sec('What was built',ul(built))}${sec('Checks and limits',ul(checks)+(p.note?`<p class="d-note">${p.note}</p>`:''))}<div class="d-links">${p.live?`<a class="btn primary" href="${p.live}" target="_blank" rel="noopener">${p.liveLabel||'Live demo'}</a>`:''}${p.code&&p.code!==p.live?`<a class="btn" href="${p.code}" target="_blank" rel="noopener">GitHub</a>`:''}</div></div>`;
  if(dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
  if(!fromHash) history.replaceState(null,'','#p-'+id);
}
dlg.addEventListener('close',()=>{ if(location.hash.startsWith('#p-')) history.replaceState(null,'',location.pathname+location.search+'#work'); });
if(location.hash.startsWith('#p-')) setTimeout(()=>openProject(location.hash.slice(3),true),400);
dlg.addEventListener('click',e=>{ if(e.target===dlg) dlg.close(); });
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.1});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* ---------- mode toggle ---------- */
const modeBtn=$('#mode'), modeLabel=$('#mode-label');
let want3D=(localStorage.getItem('mode')||(reduce?'calm':'3d'))==='3d';
let sceneApi=null;
function applyMode(){
  document.body.classList.toggle('calm',!want3D);
  modeBtn.setAttribute('aria-pressed',String(want3D)); modeLabel.textContent=want3D?'3D on':'Calm view';
  if(want3D){ if(!sceneApi) sceneApi=startScene(); if(sceneApi) sceneApi.run(true); }
  else { if(sceneApi) sceneApi.run(false); document.body.classList.add('ready'); }
  $('#scene').style.display=(want3D&&sceneApi)?'block':'none';
}
modeBtn.addEventListener('click',()=>{ want3D=!want3D; localStorage.setItem('mode',want3D?'3d':'calm'); applyMode(); setTimeout(()=>dispatchEvent(new Event('resize')),50); });

/* ---------- WebGL scene ---------- */
function startScene(){
  const canvas=$('#scene'); let renderer;
  try{
    const probe=document.createElement('canvas');
    if(!(probe.getContext('webgl2')||probe.getContext('webgl'))) throw new Error('no webgl');
    renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,powerPreference:'high-performance'});
  }catch(e){ want3D=false; document.body.classList.add('calm','ready'); modeLabel.textContent='Calm view'; return null; }
  const PAPER=0x0b0b0c;
  renderer.setClearColor(PAPER,1);
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(); scene.fog=new THREE.Fog(PAPER,28,80);
  const camera=new THREE.PerspectiveCamera(55,1,0.1,200); scene.add(camera);

  scene.add(new THREE.HemisphereLight(0xffffff,0x401410,1.1));
  const sun=new THREE.DirectionalLight(0xffffff,2.2); sun.castShadow=true;
  const ms=mobile()?1024:2048; sun.shadow.mapSize.set(ms,ms);
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:60}); sun.shadow.bias=-0.0004; sun.shadow.radius=5;
  scene.add(sun,sun.target);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(120,120),new THREE.ShadowMaterial({color:0x0a2a5e,opacity:.26}));
  ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; ground.visible=false; scene.add(ground); if(mobile()) ground.material.opacity=.14;
  const GY=-2.4;

  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,1.2,9),new THREE.Vector3(-1.5,1,-2),new THREE.Vector3(1.5,.8,-14),new THREE.Vector3(-1,1,-26),new THREE.Vector3(0,1,-40),new THREE.Vector3(0,1,-55)]);

  /* one sculptural object riding with the camera */
  const torus=new THREE.Mesh(new THREE.TorusGeometry(1.5,.34,32,72),new THREE.MeshStandardMaterial({color:0x1558d6,roughness:.5,metalness:0}));
  torus.visible=false;

  /* hero name */
  const hero=new THREE.Group(); scene.add(hero); let heroW=12;
  const ink=new THREE.MeshStandardMaterial({color:0x0a2a5e,roughness:.55,metalness:.05});
  const redM=new THREE.MeshStandardMaterial({color:0x1558d6,roughness:.5});
  const wordM=new THREE.MeshStandardMaterial({color:0x0d0807,emissive:0x2a0a07,emissiveIntensity:.25,roughness:.8,metalness:0});
  new FontLoader().load('./vendor/helvetiker_bold.typeface.json',font=>{
    const mk=(txt,y,size)=>{
      const g=new TextGeometry(txt,{font,size,depth:.55,curveSegments:6,bevelEnabled:true,bevelThickness:.05,bevelSize:.03,bevelSegments:2});
      g.computeBoundingBox(); const w=g.boundingBox.max.x-g.boundingBox.min.x; g.translate(-g.boundingBox.min.x-w/2,0,-.3);
      const m=new THREE.Mesh(g,wordM); m.position.y=y; m.castShadow=false; hero.add(m);
      const ed=new THREE.LineSegments(new THREE.EdgesGeometry(g,35),new THREE.LineBasicMaterial({color:0x7a1f15,transparent:true,opacity:.85})); ed.position.y=y; hero.add(ed); return w;
    };
    heroW=mobile()?Math.max(mk('PORT',.2,2.2),mk('FOLIO',-2.3,2.2)):mk('PORTFOLIO',-.9,2.2); resize();
  });
  hero.position.set(0,1.0,0);

  /* project cards, as thick paper cards */
  const gallery=new THREE.Group(); scene.add(gallery);
  const cards=[]; const tl=new THREE.TextureLoader();
  const side=new THREE.MeshStandardMaterial({color:0xeef7ff,roughness:.8});
  GALLERY.forEach((id,i)=>{
    const a=i/GALLERY.length*Math.PI*2, R=mobile()?10.5:8.5;
    const tex=tl.load(`assets/shots/${id}.jpg`); tex.colorSpace=THREE.SRGBColorSpace;
    const front=new THREE.MeshBasicMaterial({map:tex,toneMapped:false,fog:false});
    const m=new THREE.Mesh(new THREE.BoxGeometry(3.7,2.3,.12),[side,side,side,side,front,side]);
    m.castShadow=true;
    const g=new THREE.Group(); g.add(m); g.position.set(Math.sin(a)*R,.6+Math.sin(i*1.7)*.35,-Math.cos(a)*R);
    m.userData={id,group:g}; cards.push(m); gallery.add(g);
  });

  /* sizing, zones */
  const clock=new THREE.Clock();
  let maxScroll=1,galT=.5,gsR=[0,0],zones=[],cum=[0,1],N=800;
  const span=el=>{const r=el.getBoundingClientRect();const top=r.top+scrollY;return [(top-innerHeight/2)/maxScroll,(top+r.height-innerHeight/2)/maxScroll];};
  const buildMap=()=>{cum=new Array(N+1);cum[0]=0;for(let i=1;i<=N;i++){const s=(i-.5)/N;let sp=1;for(const z of zones) if(s>=z[0]&&s<=z[1]) sp=.05;cum[i]=cum[i-1]+sp;}const t=cum[N];for(let i=0;i<=N;i++)cum[i]/=t;};
  const P=s=>{s=Math.min(1,Math.max(0,s));const f=s*N,i=Math.min(N-1,Math.floor(f));return cum[i]+(cum[i+1]-cum[i])*(f-i);};
  function resize(){
    const w=innerWidth,h=innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio,mobile()?1.5:2)); renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
    const vis=2*9*Math.tan(THREE.MathUtils.degToRad(27.5))*camera.aspect;
    hero.scale.setScalar(vis*(mobile()?.8:.7)/(heroW+.2)); hero.userData.mob=mobile();
    torus.position.set(mobile()?2.4:Math.min(7,vis*.46),mobile()?3.0:2.6,-10); torus.scale.setScalar(mobile()?.55:1);
    maxScroll=Math.max(1,document.documentElement.scrollHeight-h);
    const g=document.getElementById('gallery'); if(g.offsetHeight>0){const gs=span(g); gsR=gs; zones=[[gs[0],gs[1]]]; buildMap(); galT=P((gs[0]+gs[1])/2); gallery.position.copy(curve.getPointAt(Math.min(.999,galT)));}
    else {zones=[];buildMap(); gsR=[2,3]; gallery.visible=false;}
  }
  addEventListener('resize',resize); if(window.ResizeObserver) new ResizeObserver(()=>resize()).observe(document.body);
  resize();

  /* input */
  let yaw=0,pitch=0,vyaw=0,dragging=false,sx=0,sy=0,moved=0,mx=0,my=0,hovered=null;
  const interactive=t=>t.closest&&t.closest('a,button,.pc,.card-p,.nav,dialog,.timeline li,.filters');
  addEventListener('pointerdown',e=>{if(!want3D||interactive(e.target))return;dragging=true;sx=e.clientX;sy=e.clientY;moved=0;});
  const nameEl=$('#gal-name'); const ray=new THREE.Raycaster(),v2=new THREE.Vector2();
  const pick=e=>{v2.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(v2,camera);const h=ray.intersectObjects(cards,false);return h.length?h[0].object:null;};
  addEventListener('pointermove',e=>{
    mx=e.clientX/innerWidth*2-1; my=-(e.clientY/innerHeight)*2+1;
    if(!dragging){ if(!touchOnly&&want3D&&gallery.visible){const o=pick(e);hovered=o;document.body.style.cursor=o?'pointer':'';nameEl.textContent=o?byId[o.userData.id].name+' (click for details)':'\u00a0';} return; }
    const dx=e.clientX-sx,dy=e.clientY-sy; sx=e.clientX;sy=e.clientY; moved+=Math.abs(dx)+Math.abs(dy);
    vyaw=dx*.006; yaw+=vyaw; if(e.pointerType==='mouse') pitch=Math.max(-.6,Math.min(.6,pitch+dy*.004));
  });
  addEventListener('pointerup',e=>{ if(dragging&&moved<8&&gallery.visible){const o=pick(e); if(o) openProject(o.userData.id);} dragging=false; });
  addEventListener('dblclick',()=>{yaw=0;pitch=0;});

  const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
  const fwd=new THREE.Vector3(),look=new THREE.Vector3(),tmp=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0);
  let scroll=0,intro=reduce?1:0,raf=0,running=false;
  function frame(){
    if(!running) return;
    const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
    if(intro<1) intro=Math.min(1,intro+dt/2.4); const ease=1-Math.pow(1-intro,3);
    scroll+=((scrollY/maxScroll)-scroll)*Math.min(1,dt*5);
    const p=Math.min(.999,Math.max(0,P(scroll))); const hw=1-smooth(0,.06,p);
    if(!dragging){vyaw*=.92; if(Math.abs(vyaw)>.0005) yaw+=vyaw; if(hw>.5){yaw*=.97;pitch*=.96;}else{yaw*=.995;pitch*=.99;}}
    const pos=curve.getPointAt(p); look.copy(curve.getPointAt(Math.min(1,p+.015)));
    camera.position.copy(pos); camera.position.z+=(1-ease)*18; camera.position.x+=mx*.3*hw; camera.position.y+=my*.2*hw;
    fwd.subVectors(look,pos).normalize(); if(p<.002) fwd.set(0,-.06,-1); const phi=Math.atan2(fwd.x,-fwd.z);
    const w=1-hw; fwd.applyAxisAngle(Y,yaw*w).applyAxisAngle(X,pitch*w*.8);
    camera.lookAt(tmp.copy(camera.position).add(fwd));
    hero.rotation.y=yaw*1.3*hw+(1-ease)*Math.PI+Math.sin(t*.4)*.04; hero.rotation.x=pitch*.6*hw;
    hero.position.y=1.0+Math.sin(t*.8)*.06; hero.visible=p<.25&&!mobile();
    torus.rotation.x=t*.35+scroll*8; torus.rotation.y=t*.25;
    ground.position.set(camera.position.x,GY,camera.position.z-8);
    sun.position.set(camera.position.x-7,camera.position.y+11,camera.position.z+2); sun.target.position.set(camera.position.x,GY,camera.position.z-8);
    { const u=Math.min(1,Math.max(0,(scroll-gsR[0])/Math.max(.001,gsR[1]-gsR[0])))*6; const k=Math.floor(Math.min(u,5.999)),f=u-k; gallery.rotation.y=-(k+smooth(.5,1,f))*(Math.PI*2/GALLERY.length)-Math.sin(t*.3)*.02-phi; gallery.position.set(camera.position.x,camera.position.y-.4,camera.position.z); }
    {const gr=document.getElementById('gallery').getBoundingClientRect(); gallery.visible=gr.height>0&&gr.top<innerHeight*.25&&gr.bottom>innerHeight*.75;}
    cards.forEach(m=>{const g=m.userData.group; g.lookAt(gallery.position); const target=hovered===m?1.1:1; g.scale.setScalar(g.scale.x+(target-g.scale.x)*.15); g.position.y+=0;});
    if(gallery.visible&&touchOnly){let best=null,bd=9;cards.forEach(m=>{m.getWorldPosition(tmp);tmp.project(camera);if(tmp.z<1&&Math.abs(tmp.x)<bd){bd=Math.abs(tmp.x);best=m;}});hovered=bd<.35?best:null;nameEl.textContent=hovered?byId[hovered.userData.id].name+' (tap for details)':'\u00a0';}
    renderer.render(scene,camera);
    raf=requestAnimationFrame(frame);
  }
  return {run(on){ if(on&&!running){running=true;clock.getDelta();resize();raf=requestAnimationFrame(frame);requestAnimationFrame(()=>document.body.classList.add('ready'));} else if(!on){running=false;cancelAnimationFrame(raf);} }};
}
applyMode();

/* copy email */
const copyBtn=document.getElementById('copy');
if(copyBtn){copyBtn.addEventListener('click',async()=>{const m=copyBtn.dataset.mail;try{await navigator.clipboard.writeText(m);copyBtn.textContent='Copied';}catch(e){copyBtn.textContent=m;}setTimeout(()=>{copyBtn.textContent='Copy email address';},2200);});}

/* mobile menu */
const menuBtn=document.getElementById('menu'),navEl=document.querySelector('.nav');
if(menuBtn){menuBtn.addEventListener('click',()=>{const o=navEl.classList.toggle('open');menuBtn.setAttribute('aria-expanded',String(o));menuBtn.textContent=o?'Close':'Menu';});
navEl.querySelectorAll('.links a').forEach(a=>a.addEventListener('click',()=>{navEl.classList.remove('open');menuBtn.setAttribute('aria-expanded','false');menuBtn.textContent='Menu';}));}
