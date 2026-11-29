import * as THREE from 'three';
import {FontLoader} from './vendor/addons/FontLoader.js';
import {TextGeometry} from './vendor/addons/TextGeometry.js';
import {WEB,ML,GALLERY,SKILLS} from './projects.js';

const all=[...WEB,...ML]; const byId=Object.fromEntries(all.map(p=>[p.id,p]));
const hasShot=new Set(['devconnect','placement-tracker','splitledger','shortly','gitpulse','devtoolbox','inkwell','palette-lab','briefly','ascent']);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchOnly=matchMedia('(hover: none)').matches;

/* ---------- DOM: project cards + reveal ---------- */
function card(p){
  const el=document.createElement('article'); el.className='glass card reveal';
  const shot=hasShot.has(p.id)?`<img src="assets/shots/${p.id}.jpg" alt="Screenshot of ${p.name}" loading="lazy" width="960" height="600">`:`<div class="ph" aria-hidden="true">${p.name.split(' ').map(w=>w[0]).slice(0,2).join('')}</div>`;
  el.innerHTML=`<div class="shot">${shot}</div><div class="body"><h4>${p.name}</h4><p>${p.d}</p><div class="tech">${p.t.map(t=>`<span>${t}</span>`).join('')}</div><div class="links">${p.live?`<a href="${p.live}" target="_blank" rel="noopener">Live demo</a>`:''}<a href="${p.code}" target="_blank" rel="noopener">Source</a></div></div>`;
  if(!touchOnly&&!reduce){
    el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform=`perspective(800px) rotateY(${x*10}deg) rotateX(${-y*10}deg) translateZ(6px)`;});
    el.addEventListener('pointerleave',()=>{el.style.transform='';});
  }
  return el;
}
WEB.forEach(p=>document.getElementById('cards-web').append(card(p)));
ML.forEach(p=>document.getElementById('cards-ml').append(card(p)));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* ---------- WebGL scene ---------- */
const canvas=document.getElementById('scene');
let renderer;
try{
  const probe=document.createElement('canvas');
  if(!(probe.getContext('webgl2')||probe.getContext('webgl'))) throw new Error('no webgl');
  renderer=new THREE.WebGLRenderer({canvas,antialias:window.innerWidth>700,powerPreference:'high-performance'});
}catch(e){ document.body.classList.add('no-webgl','ready'); throw e; }

const mobile=()=>window.innerWidth<700;
renderer.setClearColor(0x05060d,1);
const scene=new THREE.Scene(); scene.fog=new THREE.FogExp2(0x05060d,0.016);
const camera=new THREE.PerspectiveCamera(55,1,0.1,200);

scene.add(new THREE.HemisphereLight(0x8ab4ff,0x201030,0.8));
const lc=new THREE.PointLight(0x22d3ee,260,40); lc.position.set(-6,3,6); scene.add(lc);
const lm=new THREE.PointLight(0xe879f9,260,40); lm.position.set(6,-2,5); scene.add(lm);
const mouseLight=new THREE.PointLight(0xffffff,120,30); scene.add(mouseLight);

/* camera path */
const curve=new THREE.CatmullRomCurve3([
  new THREE.Vector3(0,0.2,9),new THREE.Vector3(-3,0.8,0),new THREE.Vector3(2.5,-0.6,-9),
  new THREE.Vector3(-2,0.6,-19),new THREE.Vector3(3,0,-30),new THREE.Vector3(-1.5,0.4,-41),
  new THREE.Vector3(0,0,-52),new THREE.Vector3(0,0,-60)
]);

/* particles */
{
  const n=mobile()?900:2200, pos=new Float32Array(n*3), col=new Float32Array(n*3);
  const c1=new THREE.Color(0x22d3ee),c2=new THREE.Color(0xe879f9);
  for(let i=0;i<n;i++){
    const t=Math.random(), b=curve.getPointAt(t), a=Math.random()*Math.PI*2, r=3+Math.random()*26;
    pos.set([b.x+Math.cos(a)*r,b.y+Math.sin(a)*r*0.7,b.z+(Math.random()-.5)*6],i*3);
    const c=c1.clone().lerp(c2,Math.random()); col.set([c.r,c.g,c.b],i*3);
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3));
  scene.add(new THREE.Points(g,new THREE.PointsMaterial({size:0.07,vertexColors:true,transparent:true,opacity:.85,sizeAttenuation:true})));
}

/* floating shapes along the path */
const shapes=[];
{
  const geos=[new THREE.IcosahedronGeometry(.7,0),new THREE.OctahedronGeometry(.8),new THREE.TorusGeometry(.6,.18,12,32),new THREE.TetrahedronGeometry(.8),new THREE.TorusKnotGeometry(.5,.16,64,10)];
  const n=mobile()?18:34;
  for(let i=0;i<n;i++){
    const b=curve.getPointAt((i+.5)/n), a=Math.random()*Math.PI*2, r=4.5+Math.random()*7;
    const solid=i%3===0, color=i%2?0x22d3ee:0xe879f9;
    const m=new THREE.Mesh(geos[i%geos.length],solid?new THREE.MeshStandardMaterial({color,metalness:.3,roughness:.35,emissive:color,emissiveIntensity:.25}):new THREE.MeshBasicMaterial({color,wireframe:true,transparent:true,opacity:.55}));
    m.position.set(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r*.6,b.z+(Math.random()-.5)*4);
    m.userData={sx:(Math.random()-.5)*.6,sy:(Math.random()-.5)*.6,ph:Math.random()*6.28,y0:m.position.y};
    m.scale.setScalar(.7+Math.random()*1.1); shapes.push(m); scene.add(m);
  }
}

/* hero 3D text */
const heroGroup=new THREE.Group(); scene.add(heroGroup);
let heroBase=1;
new FontLoader().load('./vendor/helvetiker_bold.typeface.json',font=>{
  const mat=new THREE.MeshStandardMaterial({color:0xe6edff,metalness:.35,roughness:.28});
  const edge=new THREE.MeshBasicMaterial({color:0x22d3ee,wireframe:true,transparent:true,opacity:.07});
  const mk=(txt,y,size)=>{
    const g=new TextGeometry(txt,{font,size,depth:.55,curveSegments:6,bevelEnabled:true,bevelThickness:.05,bevelSize:.035,bevelSegments:3});
    g.computeBoundingBox(); const w=g.boundingBox.max.x-g.boundingBox.min.x; g.translate(-g.boundingBox.min.x-w/2,0,-.27);
    const m=new THREE.Mesh(g,mat); m.position.y=y; heroGroup.add(m);
    const e=new THREE.Mesh(g,edge); e.position.y=y; e.scale.setScalar(1.002); heroGroup.add(e);
    return w;
  };
  const w1=mk('SANDEEP',0.55,1.15); mk('SAGAR',-1.0,1.15);
  heroBase=w1; resize();
});
heroGroup.position.set(0,.9,0);

/* skills ring (sprites) */
function pill(text,kind){
  const c=document.createElement('canvas'); c.width=384; c.height=96; const x=c.getContext('2d');
  const col=kind==='a'?'#22d3ee':'#e879f9';
  x.fillStyle='rgba(8,10,24,.85)'; x.strokeStyle=col; x.lineWidth=4;
  const r=44; x.beginPath(); x.roundRect(6,6,372,84,r); x.fill(); x.stroke();
  x.fillStyle='#fff'; x.font='700 40px system-ui,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,192,50);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false})); s.scale.set(mobile()?1.7:2.1,mobile()?.43:.53,1); s.material.opacity=.7; return s;
}
const skillRing=new THREE.Group(); scene.add(skillRing);
SKILLS.forEach(([t,k],i)=>{const s=pill(t,k),a=i/SKILLS.length*Math.PI*2; s.position.set(Math.cos(a)*7,((i%4)-1.5)*1.2,Math.sin(a)*7); skillRing.add(s);});

/* project gallery ring */
const gallery=new THREE.Group(); scene.add(gallery);
const planes=[]; const loader=new THREE.TextureLoader();
GALLERY.forEach((id,i)=>{
  const a=i/GALLERY.length*Math.PI*2, R=mobile()?9.5:8.5;
  const g=new THREE.Group();
  const tex=loader.load(`assets/shots/${id}.jpg`); tex.colorSpace=THREE.SRGBColorSpace;
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(3.6,2.25),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,fog:false}));
  const frame=new THREE.Mesh(new THREE.PlaneGeometry(3.8,2.45),new THREE.MeshBasicMaterial({color:i%2?0x22d3ee:0xe879f9,fog:false}));
  frame.position.z=-.02; g.add(frame,pl);
  g.position.set(Math.sin(a)*R,Math.sin(i*1.7)*.5,-Math.cos(a)*R); 
  g.userData={id,pl,frame}; planes.push(pl); pl.userData.id=id; pl.userData.group=g; gallery.add(g);
});

/* sizing + anchors */
const clock=new THREE.Clock();
let maxScroll=1, galT=.5, skT=.3;
let gsR=[0,0], ksR=[0,0], zones=[], cum=[0,1], N=800;
function span(el){const r=el.getBoundingClientRect(); const top=r.top+scrollY; return [(top-innerHeight/2)/maxScroll,(top+r.height-innerHeight/2)/maxScroll];}
function buildMap(){
  cum=new Array(N+1); cum[0]=0;
  for(let i=1;i<=N;i++){const s=(i-.5)/N; let sp=1; for(const z of zones) if(s>=z[0]&&s<=z[1]) sp=.06; cum[i]=cum[i-1]+sp;}
  const tot=cum[N]; for(let i=0;i<=N;i++) cum[i]/=tot;
}
function P(s){s=Math.min(1,Math.max(0,s)); const f=s*N, i=Math.min(N-1,Math.floor(f)); return cum[i]+(cum[i+1]-cum[i])*(f-i);}
function resize(){
  const w=innerWidth,h=innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio,mobile()?1.5:2)); renderer.setSize(w,h,false);
  camera.aspect=w/h; camera.updateProjectionMatrix();
  const vis=2*9*Math.tan(THREE.MathUtils.degToRad(27.5))*camera.aspect;
  heroGroup.scale.setScalar(Math.min(1.15,vis*.88/(heroBase+.4)));
  maxScroll=Math.max(1,document.documentElement.scrollHeight-h);
  const gs=span(document.getElementById('gallery')), ks=span(document.getElementById('skills'));
  gsR=gs; ksR=ks; zones=[[gs[0],gs[1]],[ks[0],ks[1]]]; buildMap();
  galT=P((gs[0]+gs[1])/2); skT=P((ks[0]+ks[1])/2);
  gallery.position.copy(curve.getPointAt(Math.min(.999,galT))); skillRing.position.copy(curve.getPointAt(Math.min(.999,skT)));
}
addEventListener('resize',resize); 
if(window.ResizeObserver) new ResizeObserver(()=>resize()).observe(document.body);
resize();

/* input: drag to rotate, hover */
let yaw=0,pitch=0,vyaw=0,dragging=false,sx=0,sy=0,moved=0,mx=0,my=0;
const interactive=t=>t.closest&&t.closest('a,button,.card,.glass,.nav,.hero-foot .btn');
addEventListener('pointerdown',e=>{ if(interactive(e.target)) return; dragging=true; sx=e.clientX; sy=e.clientY; moved=0; });
addEventListener('pointermove',e=>{
  mx=e.clientX/innerWidth*2-1; my=-(e.clientY/innerHeight)*2+1;
  if(!dragging) { hover(e); return; }
  const dx=e.clientX-sx, dy=e.clientY-sy; sx=e.clientX; sy=e.clientY; moved+=Math.abs(dx)+Math.abs(dy);
  vyaw=dx*0.006; yaw+=vyaw; if(e.pointerType==='mouse') pitch=Math.max(-.6,Math.min(.6,pitch+dy*0.004));
});
addEventListener('pointerup',e=>{ if(dragging&&moved<8) tap(e); dragging=false; });
addEventListener('dblclick',()=>{yaw=0;pitch=0;});
const ray=new THREE.Raycaster(), v2=new THREE.Vector2(); let hovered=null; const nameEl=document.getElementById('gal-name');
function pick(e){ v2.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1); ray.setFromCamera(v2,camera); const h=ray.intersectObjects(planes,false); return h.length?h[0].object:null; }
function hover(e){ if(touchOnly) return; const o=pick(e); hovered=o; document.body.style.cursor=o?'pointer':''; nameEl.textContent=o?byId[o.userData.id].name:'\u00a0'; }
function tap(e){ if(interactive(e.target)) return; const o=pick(e); if(o){ const p=byId[o.userData.id]; nameEl.textContent=p.name; window.open(p.live||p.code,'_blank','noopener'); } }

/* loop */
let scroll=0, intro=reduce?1:0;
const fwd=new THREE.Vector3(), look=new THREE.Vector3(), tmp=new THREE.Vector3();
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
function frame(){
  const dt=Math.min(clock.getDelta(),.05), t=clock.elapsedTime;
  if(intro<1) intro=Math.min(1,intro+dt/2.8);
  const ease=1-Math.pow(1-intro,3);
  scroll+=((scrollY/maxScroll)-scroll)*Math.min(1,dt*5);
  const p=Math.min(.999,Math.max(0,P(scroll)));
  const heroW=1-smooth(0,.07,p);
  if(!dragging){ vyaw*=.92; if(Math.abs(vyaw)>.0005) yaw+=vyaw; if(heroW>.5){yaw*=.97;pitch*=.96;} else if(!dragging){ yaw*=.995; pitch*=.99; } }
  const pos=curve.getPointAt(p); look.copy(curve.getPointAt(Math.min(1,p+.015)));
  camera.position.copy(pos); camera.position.z+=(1-ease)*22; camera.position.x+=mx*.35*heroW; camera.position.y+=my*.25*heroW;
  fwd.subVectors(look,pos).normalize();
  if(p<.002) fwd.set(0,0,-1);
  const w=1-heroW; fwd.applyAxisAngle(new THREE.Vector3(0,1,0),yaw*w).applyAxisAngle(new THREE.Vector3(1,0,0),pitch*w*.8);
  camera.lookAt(tmp.copy(camera.position).add(fwd));
  heroGroup.rotation.y=yaw*1.3*heroW+(1-ease)*Math.PI*1.5+Math.sin(t*.4)*.05;
  heroGroup.rotation.x=pitch*.7*heroW+Math.sin(t*.5)*.02;
  heroGroup.position.y=.9+Math.sin(t*.8)*.08;
  heroGroup.visible=heroW>.001||p<.2;
  mouseLight.position.set(camera.position.x+mx*6,camera.position.y+my*4,camera.position.z-3);
  skillRing.rotation.y=t*.18; skillRing.children.forEach((s,i)=>{s.position.y=((i%4)-1.5)*1.2+Math.sin(t+i)*.15;});
  { const u=Math.min(1,Math.max(0,(scroll-gsR[0])/Math.max(.001,gsR[1]-gsR[0])))*6; const k=Math.floor(Math.min(u,5.999)), f=u-k; gallery.rotation.y=-(k+smooth(.5,1,f))*(Math.PI*2/GALLERY.length)-Math.sin(t*.3)*.02; }
  gallery.visible=scroll>gsR[0]-.03&&scroll<gsR[1]+.03; skillRing.visible=scroll>ksR[0]-.03&&scroll<ksR[1]+.03;
  planes.forEach(pl=>{const g=pl.userData.group; g.lookAt(gallery.position); const target=(hovered===pl)?1.12:1; g.scale.setScalar(g.scale.x+(target-g.scale.x)*.15);});
  shapes.forEach(m=>{m.rotation.x+=m.userData.sx*dt;m.rotation.y+=m.userData.sy*dt;m.position.y=m.userData.y0+Math.sin(t*.6+m.userData.ph)*.5;});
  if(gallery.visible&&touchOnly){ let best=null,bd=9; planes.forEach(pl=>{pl.getWorldPosition(tmp); tmp.project(camera); if(tmp.z<1&&Math.abs(tmp.x)<bd){bd=Math.abs(tmp.x);best=pl;}}); hovered=bd<.35?best:null; nameEl.textContent=hovered?byId[hovered.userData.id].name+' (tap to open)':'\u00a0'; }
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
requestAnimationFrame(()=>document.body.classList.add('ready'));
