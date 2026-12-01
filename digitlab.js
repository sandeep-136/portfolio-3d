(function(){
var SH=[[3,3,1,32],[32],[3,3,32,64],[64],[1600,128],[128],[128,10],[10]],W=null,$=function(i){return document.getElementById(i)};
function f16(u){var s=(u>>15)&1,e=(u>>10)&31,m=u&1023,v;if(e===0)v=m*5.960464477539063e-8;else if(e===31)v=m?NaN:Infinity;else v=(1+m/1024)*Math.pow(2,e-15);return s?-v:v}
function load(buf){var u=new Uint16Array(buf),o=0;W=SH.map(function(sh){var n=sh.reduce(function(a,b){return a*b},1),a=new Float32Array(n);for(var i=0;i<n;i++)a[i]=f16(u[o+i]);o+=n;return a})}
function conv(x,H,Wd,C,k,b,O){var oh=H-2,ow=Wd-2,out=new Float32Array(oh*ow*O);
 for(var y=0;y<oh;y++)for(var xx=0;xx<ow;xx++){var base=(y*ow+xx)*O;for(var o=0;o<O;o++)out[base+o]=b[o];
  for(var i=0;i<3;i++)for(var j=0;j<3;j++){var xi=((y+i)*Wd+xx+j)*C,ki=(i*3+j)*C*O;for(var c=0;c<C;c++){var v=x[xi+c];if(v===0)continue;var kk=ki+c*O;for(var o2=0;o2<O;o2++)out[base+o2]+=v*k[kk+o2]}}
  for(var o3=0;o3<O;o3++)if(out[base+o3]<0)out[base+o3]=0}
 return out}
function pool(x,H,Wd,C){var h=H>>1,w=Wd>>1,out=new Float32Array(h*w*C);for(var y=0;y<h;y++)for(var xx=0;xx<w;xx++)for(var c=0;c<C;c++){var m=-1e9;for(var i=0;i<2;i++)for(var j=0;j<2;j++){var v=x[((2*y+i)*Wd+2*xx+j)*C+c];if(v>m)m=v}out[(y*w+xx)*C+c]=m}return out}
function run(img){var a=conv(img,28,28,1,W[0],W[1],32),p=pool(a,26,26,32),b=conv(p,13,13,32,W[2],W[3],64),q=pool(b,11,11,64);
 var h=new Float32Array(128);for(var j=0;j<128;j++)h[j]=W[5][j];for(var i=0;i<1600;i++){var v=q[i];if(v===0)continue;var r=i*128;for(var j2=0;j2<128;j2++)h[j2]+=v*W[4][r+j2]}
 for(var j3=0;j3<128;j3++)if(h[j3]<0)h[j3]=0;
 var l=new Float32Array(10),mx=-1e9;for(var k=0;k<10;k++){var s=W[7][k];for(var j4=0;j4<128;j4++)s+=h[j4]*W[6][j4*10+k];l[k]=s;if(s>mx)mx=s}
 var sum=0;for(var k2=0;k2<10;k2++){l[k2]=Math.exp(l[k2]-mx);sum+=l[k2]}for(var k3=0;k3<10;k3++)l[k3]/=sum;return{p:l,a:a,h:h}}
window.__digitRun=function(img){return run(img)};
// preprocessing like MNIST: crop, fit in 20x20 keeping aspect, centre by mass in 28x28
function prep(cv){var ctx=cv.getContext('2d'),d=ctx.getImageData(0,0,cv.width,cv.height).data,w=cv.width,h=cv.height,x0=w,y0=h,x1=-1,y1=-1;
 for(var y=0;y<h;y++)for(var x=0;x<w;x++)if(d[(y*w+x)*4+3]>20){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<0)return null;var bw=x1-x0+1,bh=y1-y0+1,s=20/Math.max(bw,bh),tw=Math.max(1,Math.round(bw*s)),th=Math.max(1,Math.round(bh*s));
 var t=document.createElement('canvas');t.width=28;t.height=28;var tc=t.getContext('2d');tc.imageSmoothingQuality='high';tc.drawImage(cv,x0,y0,bw,bh,Math.round((28-tw)/2),Math.round((28-th)/2),tw,th);
 var px=tc.getImageData(0,0,28,28).data,g=new Float32Array(784),m=0,cx=0,cy=0;
 for(var i=0;i<784;i++){g[i]=px[i*4+3]/255;m+=g[i];cx+=g[i]*(i%28);cy+=g[i]*Math.floor(i/28)}
 var sx=Math.round(13.5-cx/m),sy=Math.round(13.5-cy/m),o=new Float32Array(784);
 for(var y2=0;y2<28;y2++)for(var x2=0;x2<28;x2++){var nx=x2-sx,ny=y2-sy;if(nx>=0&&nx<28&&ny>=0&&ny<28)o[y2*28+x2]=g[ny*28+nx]}return o}
function viz(img,r){var c=$('dl-in').getContext('2d'),im=c.createImageData(28,28);for(var i=0;i<784;i++){var v=Math.round(img[i]*255);im.data[i*4]=v;im.data[i*4+1]=v;im.data[i*4+2]=v;im.data[i*4+3]=255}c.putImageData(im,0,0);
 var f=$('dl-fm').getContext('2d'),fi=f.createImageData(208,104),mx=0.0001;for(var q=0;q<r.a.length;q++)if(r.a[q]>mx)mx=r.a[q];
 for(var m=0;m<32;m++){var gx=(m%8)*26,gy=Math.floor(m/8)*26;for(var y=0;y<26;y++)for(var x=0;x<26;x++){var v=Math.min(1,r.a[(y*26+x)*32+m]/mx*1.4),o=((gy+y)*208+gx+x)*4;fi.data[o]=Math.round(255*v);fi.data[o+1]=Math.round(68*v);fi.data[o+2]=Math.round(51*v);fi.data[o+3]=255}}f.putImageData(fi,0,0);
 var hc=$('dl-hid').getContext('2d'),hm=0.0001;for(var j=0;j<128;j++)if(r.h[j]>hm)hm=r.h[j];hc.clearRect(0,0,256,16);for(var k=0;k<128;k++){var a=Math.min(1,r.h[k]/hm);hc.fillStyle='rgba(255,68,51,'+(0.08+0.92*a).toFixed(2)+')';hc.fillRect(k*2,0,2,16)}}
function show(r){var best=0;for(var i=1;i<10;i++)if(r.p[i]>r.p[best])best=i;$('dl-big').textContent=best;$('dl-conf').textContent=(r.p[best]*100).toFixed(1)+'% confident'+(r.p[best]<0.6?' (unsure)':'');
 var bars=document.querySelectorAll('.dl-bar');for(var k=0;k<10;k++){bars[k].firstChild.style.width=(r.p[k]*100).toFixed(1)+'%';bars[k].classList.toggle('top',k===best);bars[k].lastChild.textContent=(r.p[k]*100).toFixed(1)}}
function init(){var cv=$('dl-cv'),ctx=cv.getContext('2d'),draw=false,lx,ly,t=null,any=false;
 var bars=$('dl-bars');for(var k=0;k<10;k++){var d=document.createElement('div');d.className='dl-bar';d.innerHTML='<u></u><i>'+k+'</i><span>0.0</span>';bars.appendChild(d)}
 ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.lineWidth=20;
 function pos(e){var r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]}
 function go(){var im=prep(cv);if(!im)return;var r=run(im);show(r);viz(im,r)}
 cv.addEventListener('pointerdown',function(e){e.preventDefault();cv.setPointerCapture(e.pointerId);draw=true;var p=pos(e);lx=p[0];ly=p[1];ctx.beginPath();ctx.arc(lx,ly,10,0,7);ctx.fillStyle='#fff';ctx.fill();if(!any){any=true;$('dl-hint').style.display='none'}});
 cv.addEventListener('pointermove',function(e){if(!draw)return;var p=pos(e);ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(p[0],p[1]);ctx.stroke();lx=p[0];ly=p[1];if(!t)t=setTimeout(function(){t=null;go()},60)});
 function up(){if(draw){draw=false;go()}}
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 $('dl-clear').addEventListener('click',function(){ctx.clearRect(0,0,280,280);any=false;$('dl-hint').style.display='';$('dl-big').textContent='\u2013';$('dl-conf').textContent='no input yet';document.querySelectorAll('.dl-bar').forEach(function(b){b.firstChild.style.width='0';b.classList.remove('top');b.lastChild.textContent='0.0'});['dl-in','dl-fm','dl-hid'].forEach(function(i){var c=$(i);c.getContext('2d').clearRect(0,0,c.width,c.height)})});
 window.__digitDraw=function(pts){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);pts.forEach(function(p){ctx.lineTo(p[0],p[1])});ctx.stroke();any=true;$('dl-hint').style.display='none';go()}}
var btn=$('dl-load');if(!btn)return;
btn.addEventListener('click',function(){btn.disabled=true;btn.textContent='Loading model...';
 fetch('assets/model/digit-cnn.f16').then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(b){load(b);$('dl-gate').hidden=true;$('dl-main').hidden=false;init()}).catch(function(){btn.disabled=false;btn.textContent='Could not load. Tap to retry'})});
})();
