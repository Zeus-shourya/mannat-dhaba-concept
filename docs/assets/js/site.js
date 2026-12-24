/* Mannat Dhaba: a highway comic */
(function(){
'use strict';
/* ------------------------------------------------ small tools */
const H=document.documentElement,$=(s,c)=>(c||document).querySelector(s),$$=(s,c)=>Array.from((c||document).querySelectorAll(s));
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,map=(v,a,b)=>clamp((v-a)/(b-a)),ease=t=>t*t*(3-2*t),out3=t=>1-Math.pow(1-t,3),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],TAU=Math.PI*2;
const DATA=JSON.parse($('#data').textContent),IMG='assets/img/';
const box=k=>{try{return window[k]}catch(e){return null}},LS=box('localStorage'),SS=box('sessionStorage');
const get=(s,k)=>{try{return s.getItem(k)}catch(e){return null}},put=(s,k,v)=>{try{v===null?s.removeItem(k):s.setItem(k,v)}catch(e){}};
let motion=H.classList.contains('motion')&&!!window.gsap;if(!motion){H.classList.remove('motion');H.classList.add('still')}
if(get(SS,'md-seen'))H.classList.add('seen');put(SS,'md-seen','1');
const coarse=matchMedia('(pointer:coarse)').matches,narrow=()=>innerWidth<=900,safe=(n,f)=>{try{f()}catch(e){console.error(n,e)}};
let vw=innerWidth,vh=innerHeight,lenis=null;
const DPR=()=>Math.min(devicePixelRatio||1,2);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.innerHTML=h;return e};
const pic=n=>{const i=new Image();i.src=IMG+n+'.webp';return i};

/* ------------------------------------------------ sound: everything is made here, no files */
let ac=null,master=null,nb=null,sound=get(LS,'md-sound')!=='off';
function audio(){if(!sound)return null;try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.75;const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;master.connect(c);c.connect(ac.destination);nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state==='suspended')ac.resume();return ac}catch(e){return null}}
function tone(type,f0,f1,at,len,vol,dest){const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);g.connect(dest||master);o.start(t);o.stop(t+len+.03);return o}
function hiss(at,len,type,f0,f1,q,vol,dest){const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);if(f1!==f0)b.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(b);b.connect(g);g.connect(dest||master);s.start(t,Math.random()*1.5);s.stop(t+len+.03)}
const SFX={
  pop(){tone('sine',520,90,0,.12,.5);hiss(0,.05,'highpass',1800,1800,.7,.35)},
  crunch(v=1){for(let i=0;i<6;i++)hiss(i*.026+Math.random()*.012,.035,'bandpass',rnd(1700,5200),rnd(1500,4200),1.6,.55*v)},
  thup(){tone('sine',190,58,0,.17,.75);hiss(0,.08,'lowpass',900,300,.8,.5)},
  whoosh(){hiss(0,.32,'bandpass',320,1500,1.1,.24)},
  horn(){[0,.2].forEach((a,k)=>{[392,494].forEach(f=>{tone('square',f,f,a,k?.3:.13,.075);tone('sawtooth',f*2.01,f*2,a,k?.3:.13,.03)})})},
  tick(){tone('square',1700,900,0,.03,.07)},scratch(){hiss(0,.07,'bandpass',3400,5200,2.4,.2)},
  dice(){for(let i=0;i<8;i++){const a=i*i*.012+i*.05;tone('triangle',rnd(700,1300),300,a,.05,.24);hiss(a,.03,'bandpass',2600,2000,2,.2)}},
  ding(){tone('sine',1318,1318,0,1.1,.24);tone('sine',1976,1976,.02,.8,.12);tone('sine',2637,2637,0,.4,.05)},
  brake(){hiss(0,.5,'bandpass',2600,1500,7,.32)},sizzle(){hiss(0,.5,'highpass',4200,6200,.7,.14)},rip(){hiss(0,.35,'bandpass',900,4200,1.4,.4)},boo(){tone('sawtooth',196,130,0,.38,.16)}
};
const sfx=(n,...a)=>{if(audio())try{SFX[n](...a)}catch(e){}};
const quiet=(n,...a)=>{if(ac&&sound&&ac.state==='running')try{SFX[n](...a)}catch(e){}};   /* only when sound is already unlocked */
const sb=$$('.snd');const setSound=v=>{sound=v;sb.forEach(b=>b.setAttribute('aria-pressed',v));put(LS,'md-sound',v?null:'off');if(master)master.gain.value=v?.75:0;if(!v)document.dispatchEvent(new Event('mute'))};setSound(sound);sb.forEach(b=>b.addEventListener('click',()=>{setSound(!sound);sfx('ding')}));

/* ------------------------------------------------ the frame loop: only what is on screen runs */
const jobs=[];
function onScreen(e,fn,o={}){const j={e,fn,on:false,first:true,...o};jobs.push(j);new IntersectionObserver(es=>{for(const x of es){j.on=x.isIntersecting;if(j.on&&j.enter)j.enter();if(!j.on&&j.leave)j.leave()}},{rootMargin:o.margin||'40px'}).observe(e);return j}
let last=0;function frame(ms){const t=ms/1000,dt=Math.min(.05,t-last||.016);last=t;lenis&&lenis.raf(ms);for(const j of jobs)if(j.on)safe('job',()=>j.fn(t,dt));requestAnimationFrame(frame)}
const near=(e,fn,m='700px')=>{const o=new IntersectionObserver(x=>{if(x[0].isIntersecting){o.disconnect();fn()}},{rootMargin:m});o.observe(e)};

/* where the visitor is looking */
const eye={x:innerWidth/2,y:innerHeight*.4,t:-9};addEventListener('pointermove',e=>{eye.x=e.clientX;eye.y=e.clientY;eye.t=performance.now()/1000},{passive:true});addEventListener('pointerdown',e=>{eye.x=e.clientX;eye.y=e.clientY;eye.t=performance.now()/1000},{passive:true});

/* a comic word that bursts out somewhere on a panel */
function burst(host,word,x,y,c){const s=el('span','pow');s.dataset.t=word;s.textContent=word;s.lang='hi';s.style.cssText=`left:${x}px;top:${y}px;--ps:clamp(34px,3.6vw,60px);--pc:${c||'#fff'};translate:-50% -50%`;host.append(s);if(motion){s.animate([{transform:'scale(0) rotate(-20deg)'},{transform:'scale(1.25) rotate(4deg)',offset:.3},{transform:'scale(1)',offset:.45},{transform:'scale(1)',opacity:1,offset:.75},{transform:'scale(1.1) translateY(-30px)',opacity:0}],{duration:900,easing:'ease-out',fill:'forwards'}).onfinish=()=>s.remove()}else setTimeout(()=>s.remove(),700)}

/* ------------------------------------------------ living cartoons
   Mannat's flat drawings are put on a fine rubber sheet. Pins hold a head or an arm and turn it;
   the sheet around it follows. Eyes are redrawn on top so they can look about and blink. */
const VS=`#version 300 es
in vec2 a;uniform vec2 S;uniform float P;uniform vec4 A[10],B[10],C[10];uniform int N;out vec2 q;
void main(){vec2 p=a*(S+2.*P)-P;q=p;vec2 d=vec2(0.);for(int i=0;i<N;i++){float l=length((p-A[i].xy)/A[i].zw),w=1.-smoothstep(1.-C[i].z,1.+C[i].z*.7,l);if(w>0.){float s=sin(B[i].z),c=cos(B[i].z);vec2 r=mat2(c,s,-s,c)*(p-B[i].xy)*B[i].w+B[i].xy+C[i].xy;d+=w*(r-p);}}
p+=d;vec2 n=(p+P)/(S+2.*P)*2.-1.;gl_Position=vec4(n.x,-n.y,0.,1.);}`,
FS=`#version 300 es
precision highp float;in vec2 q;uniform sampler2D T;uniform vec2 S;uniform vec4 E[8],F[8];uniform float G[8];uniform int M;uniform vec3 K;uniform float J,W;out vec4 o;const vec3 I=vec3(.09,.063,.055);
void main(){vec2 u=q/S;vec4 c=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec4(0.):texture(T,u,-.7);
for(int i=0;i<M;i++){float s=sin(-G[i]),k=cos(-G[i]);vec2 d=mat2(k,s,-s,k)*(q-E[i].xy);float r=min(E[i].z,E[i].w),l=(length(d/E[i].zw)-1.)*r;if(l>W+J)continue;
float ou=1.-smoothstep(-J,J,l-W),iw=1.-smoothstep(-J,J,l);c=mix(c,vec4(I,1.),ou);vec3 v=vec3(1.);vec2 e=d-F[i].xy;float pr=F[i].z;v=mix(v,I,1.-smoothstep(-J,J,length(e)-pr));v=mix(v,vec3(1.),1.-smoothstep(-J,J,length(e-vec2(pr*.34,-pr*.36))-pr*.3));
float b=F[i].w;if(b>.01){float y=mix(-E[i].w*1.15,E[i].w*.9,b);v=mix(v,K,1.-smoothstep(-J,J,d.y-y));v=mix(v,I,1.-smoothstep(W*.4-J,W*.4+J,abs(d.y-y)));}
c=vec4(mix(c.rgb,v,iw),max(c.a,iw));}o=c;}`;
class Puppet{
  constructor(host,o){this.host=host;this.cv=$('canvas',host);this.im=$('img',host);Object.assign(this,o);this.pad=o.pad||90;this.ok=false;this.f=0;
    this.pins=o.pins.map(p=>({c:p.c,r:p.r,p:p.p,s:p.s||.5,v:{a:0,x:0,y:0,k:1},d:{a:0,x:0,y:0,k:0},t:{a:0,x:0,y:0,k:1}}));this.eyes=(o.eyes||[]).map(e=>({c:e.c,r:e.r,pr:e.pr,tilt:e.tilt||0,g:e.g||0,rest:e.rest||[0,0],x:0,y:0}));
    this.bl={};this.sac=[0,0];this.sacT=0;this.aim=null;
    if(!motion||!this.cv)return;near(host,()=>this.load())}
  load(){const i=new Image();i.onload=()=>safe('puppet',()=>this.init(i));i.src=this.im.currentSrc||this.im.src}
  init(img){const gl=this.gl=this.cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true});if(!gl)return;const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);return x},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw gl.getProgramInfoLog(pr);gl.useProgram(pr);
    this.U={};['S','P','A[0]','B[0]','C[0]','N','T','E[0]','F[0]','G[0]','M','K','J','W'].forEach(k=>this.U[k]=gl.getUniformLocation(pr,k));
    const n=46,m=Math.round(n*this.h/this.w),v=[],x=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)v.push(i/n,j/m);for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i;x.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)}this.n=x.length;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(x),gl.STATIC_DRAW);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
    gl.uniform2f(this.U.S,this.w,this.h);gl.uniform1f(this.U.P,this.pad);gl.uniform1i(this.U.N,this.pins.length);gl.uniform1i(this.U.M,this.eyes.length);gl.uniform1i(this.U.T,0);const k=this.skin||[255,160,90];gl.uniform3f(this.U.K,k[0]/255,k[1]/255,k[2]/255);gl.uniform1f(this.U.W,this.ow||5.500);gl.uniform4fv(this.U['A[0]'],this.pins.flatMap(p=>[...p.c,...p.r]));if(this.eyes.length){gl.uniform4fv(this.U['E[0]'],this.eyes.flatMap(e=>[...e.c,...e.r]));gl.uniform1fv(this.U['G[0]'],this.eyes.map(e=>e.tilt))}
    const s=this.cv.style,P=this.pad;s.left=-P/this.w*100+'%';s.top=-P/this.h*100+'%';s.width=(this.w+2*P)/this.w*100+'%';s.height=(this.h+2*P)/this.h*100+'%';
    this.cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=false;this.host.classList.remove('live')});this.fit();new ResizeObserver(()=>this.fit()).observe(this.host);this.ok=true;this.host.classList.add('live');onScreen(this.host,(t,dt)=>this.step(t,dt))}
  fit(){const w=this.cv.offsetWidth,h=this.cv.offsetHeight,q=Math.min(DPR(),narrow()?1.75:2,2000/Math.max(w,1));this.cv.width=Math.max(2,w*q);this.cv.height=Math.max(2,h*q);this.gl.viewport(0,0,this.cv.width,this.cv.height);this.gl.uniform1f(this.U.J,(this.w+2*this.pad)/this.cv.width*.75)}
  kick(i,o){const d=this.pins[i].d;for(const k in o)d[k]+=o[k]}
  at(x,y){const r=this.host.getBoundingClientRect();return[r.left+x/this.w*r.width,r.top+y/this.h*r.height]}
  step(t,dt){this.tick&&this.tick(t,dt);const st=this.stiff||120,da=this.damp||11;
    for(const p of this.pins)for(const k in p.v){p.d[k]+=((p.t[k]-p.v[k])*st-p.d[k]*da)*dt;p.v[k]+=p.d[k]*dt}
    if(this.eyes.length){const r=this.host.getBoundingClientRect(),sc=r.width/this.w,live=t-eye.t<2.6;if(t>this.sacT){this.sacT=t+rnd(.9,2.600);this.sac=[rnd(-1,1),rnd(-.8,.9)]}
      for(const e of this.eyes){const mx=(e.r[0]-e.pr)*.94,my=(e.r[1]-e.pr)*.94;let gx,gy;const A=this.aim||(live&&!coarse?[eye.x,eye.y]:null);if(A){const dx=A[0]-(r.left+e.c[0]*sc),dy=A[1]-(r.top+e.c[1]*sc),l=Math.hypot(dx,dy)||1,f=l/(l+70);gx=dx/l*f;gy=dy/l*f}else{gx=this.sac[0]*.8;gy=this.sac[1]*.8}e.x+=(gx*mx-e.x)*Math.min(1,dt*13);e.y+=(gy*my-e.y)*Math.min(1,dt*13);
        const b=this.bl[e.g]||(this.bl[e.g]={n:t+rnd(.6,3),v:0});if(t>b.n+.17){b.n=t+rnd(1.700,5)}b.v=t<b.n?0:Math.sin(clamp((t-b.n)/.17)*Math.PI);e.b=Math.max(b.v,this.sleepy||0)}}
    this.draw()}
  draw(){const gl=this.gl,U=this.U;gl.uniform4fv(U['B[0]'],this.pins.flatMap(p=>[...p.p,p.v.a,p.v.k]));gl.uniform4fv(U['C[0]'],this.pins.flatMap(p=>[p.v.x,p.v.y,p.s,0]));if(this.eyes.length)gl.uniform4fv(U['F[0]'],this.eyes.flatMap(e=>[e.x,e.y,e.pr,e.b||0]));gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,this.n,gl.UNSIGNED_SHORT,0)}
}
const beat={on:false,p:0};   /* the radio sets this; everyone dances to it */
const SCOOTER={w:910,h:795,pad:70,pins:[{c:[400,140],r:[185,165],p:[362,258],s:.45},{c:[140,118],r:[135,118],p:[214,212],s:.45},{c:[505,262],r:[118,98],p:[498,352],s:.45},{c:[138,248],r:[88,76],p:[168,322],s:.45},{c:[58,372],r:[76,62],p:[128,338],s:.8}]};
const USTAD={w:1416,h:1313,pad:80,ow:6,skin:[226,142,72],pins:[{c:[900,330],r:[270,345],p:[880,660],s:.45},{c:[360,505],r:[150,330],p:[405,800],s:.42},{c:[1300,275],r:[150,370],p:[1290,600],s:.42},{c:[185,880],r:[215,200],p:[285,1040],s:.45}],
  eyes:[{c:[848,302],r:[14,17],pr:6.500,g:0},{c:[917,298],r:[23,31],pr:9,g:0},{c:[136,930],r:[24,28],pr:10,g:1},{c:[196,884],r:[31,32],pr:11,g:1}]};
const SELFIE={w:1569,h:1059,pad:90,ow:6,skin:[226,142,72],pins:[{c:[375,320],r:[265,200],p:[440,510],s:.4},{c:[470,640],r:[170,150],p:[540,790],s:.42},{c:[690,440],r:[175,165],p:[705,600],s:.42},{c:[965,255],r:[250,270],p:[945,520],s:.4},{c:[785,690],r:[150,150],p:[800,840],s:.42},{c:[1240,480],r:[215,175],p:[1300,650],s:.42}],
  eyes:[{c:[625,485],r:[23,19],pr:8,g:2},{c:[704,453],r:[22,18],pr:8,g:2},{c:[895,266],r:[28,28],pr:9.500,g:3},{c:[1036,267],r:[30,30],pr:9.500,g:3},{c:[699,678],r:[23,25],pr:9,g:4},{c:[795,660],r:[30,30],pr:10,g:4}]};

/* ------------------------------------------------ 1. the cover: an edible headline and a hungry family */
const nod=(p,t,v)=>{const b=beat.on?Math.sin(beat.p*Math.PI)*1:0,B=Math.abs(b)*14;const s=(i,a,w,o,y)=>{p.pins[i].t.a=a*Math.sin(t*w+o)+b*.05*(i%2?1:-1);p.pins[i].t.y=y*Math.sin(t*w*2.3+o)-B};s(0,.022,2.1,0,2.5*v);s(1,.03,1.7,1,2.500*v);s(2,.05,2.500,2,3*v);s(3,.05,2.200,4,3*v);p.pins[4].t.a=v*(.12+.3*Math.sin(t*9));p.pins[4].t.x=-6*v+5*Math.sin(t*13)*v};
safe('hero',()=>{
  const sec=$('.hero'),st=$('.stage',sec),h1=$('.hl',sec),cv=$('.hl-c',sec),cx=cv.getContext('2d'),rd=$('.r1',sec),say=$('.b-say',sec),hint=$('.bite',sec),D=DATA.dough,sheet=pic('dough');
  let W=1,Hh=1,q=1,F=100,mouth=[0,0],crumbs=[],p=0,gap=0,fr=0,ready=false,fat=0,hover=null,dirty=true;
  const L=D.letters.map((d,i)=>({d,i,bites:[],s:motion?0:1,v:0,r:0,rv:0,u:0,gone:false,ate:false,wait:motion?.95+i*.055:0,cv:el('canvas')}));
  const hatch=(()=>{const c=el('canvas');c.width=c.height=12;const x=c.getContext('2d');x.strokeStyle='#17100E';x.lineWidth=3.4;x.beginPath();x.moveTo(-2,14);x.lineTo(14,-2);x.moveTo(-2,2);x.lineTo(2,-2);x.moveTo(10,14);x.lineTo(14,10);x.stroke();return c})();
  const lobes=(c,b,k,m)=>{c.beginPath();for(const l of b.l){const x=m+(b.x+l[0]*b.r)*q,y=m+(b.y+l[1]*b.r)*q,r=l[2]*b.r*k*q;c.moveTo(x+r,y);c.arc(x,y,r,0,TAU)}c.fill()};
  const A=el('canvas'),I=el('canvas'),D2=el('canvas'),tiny=el('canvas');tiny.width=tiny.height=36;const tx=tiny.getContext('2d',{willReadFrequently:true});
  function bake(l){const d=l.d,w=d.w*F*q,h=d.h*F*q,ow=Math.max(3.5,F*.021)*q,sh=F*.042*q,m=Math.ceil(ow+sh+3);l.m=m/q;l.w=d.w*F;l.h=d.h*F;const Wc=Math.ceil(w+2*m),Hc=Math.ceil(h+2*m);for(const c of[A,I,D2,l.cv]){c.width=Wc;c.height=Hc}
    const a=A.getContext('2d');a.drawImage(sheet,d.sx,d.sy,d.sw,d.sh,m,m,w,h);for(const b of l.bites){a.globalCompositeOperation='source-atop';a.fillStyle='#A9621B';lobes(a,b,1.27,m);a.fillStyle='#FFE9B8';lobes(a,b,1.19,m);a.globalCompositeOperation='destination-out';lobes(a,b,1,m);a.globalCompositeOperation='source-over'}
    const i=I.getContext('2d');i.drawImage(A,0,0);i.globalCompositeOperation='source-in';i.fillStyle='#17100E';i.fillRect(0,0,Wc,Hc);
    const e=D2.getContext('2d');for(let k=0;k<20;k++)e.drawImage(I,Math.cos(k/20*TAU)*ow,Math.sin(k/20*TAU)*ow);
    const o=l.cv.getContext('2d');o.drawImage(D2,sh,sh*1.2);o.globalCompositeOperation='source-in';o.fillStyle=o.createPattern(hatch,'repeat');o.fillRect(0,0,Wc,Hc);o.globalCompositeOperation='source-over';o.drawImage(D2,0,0);o.drawImage(A,0,0);
    tx.clearRect(0,0,36,36);tx.drawImage(A,m,m,w,h,0,0,36,36);const im=tx.getImageData(0,0,36,36).data;let n=0;l.a=new Uint8Array(1296);for(let k=0;k<1296;k++)if(im[k*4+3]>110){l.a[k]=1;n++}if(!l.bites.length)l.full=n;l.left=n/(l.full||n||1)}
  function layout(){W=st.clientWidth;Hh=st.clientHeight;q=narrow()?Math.min(DPR(),1.7):DPR();gap=parseFloat(getComputedStyle(st).top)||0;cv.width=W*q;cv.height=Hh*q;F=parseFloat(getComputedStyle(h1).fontSize);const x0=h1.offsetLeft,y0=h1.offsetTop,lh=.88,half=(lh-D.asc-D.desc)/2;
    for(const l of L){const d=l.d;l.x=x0+(d.x+d.w/2)*F;l.y=y0+(d.line*lh+half+d.y+d.h/2)*F;l.bites=l.bites.map(b=>({...b,x:b.fx*d.w*F,y:b.fy*d.h*F,r:F*.115}));bake(l)}
    mouth=[rd.offsetLeft+rd.offsetWidth*.632,rd.offsetTop+rd.offsetHeight*.372];const o=[...L].sort((a,b)=>(a.x-mouth[0]+(narrow()?-a.y*1.3:a.d.line*F*-.5))-(b.x-mouth[0]+(narrow()?-b.y*1.3:b.d.line*F*-.5)));o.forEach((l,k)=>l.k=k);dirty=true;lands()}
  const hit=(x,y)=>{let best=null;for(const l of L){if(l.gone||l.u>0||l.s<.5)continue;const i=Math.floor((x-l.x+l.w/2)/l.w*36),j=Math.floor((y-l.y+l.h/2)/l.h*36);if(i<0||j<0||i>35||j>35)continue;if(l.a[j*36+i])return l;best=best||null}return best};
  function spray(x,y,n,f=1){for(let i=0;i<n;i++)crumbs.push({x,y,vx:rnd(-230,230)*f,vy:rnd(-420,-60)*f,r:rnd(2.2,6.500),a:rnd(0,6),w:rnd(-9,9),c:pick(['#EBA63D','#FFE9B8','#9A5414','#EBA63D','#4FA83D']),t:0})}
  let nb_=0;
  function biteAt(x,y){const l=hit(x,y);if(!l)return false;const bx=x-l.x+l.w/2,by=y-l.y+l.h/2,r=F*.115;let ox=0,oy=0,bd=1e9;for(let j=-1;j<37;j++)for(let i=-1;i<37;i++){const inn=i>=0&&j>=0&&i<36&&j<36&&l.a[j*36+i];if(inn)continue;const X=(i+.5)/36*l.w-bx,Y=(j+.5)/36*l.h-by,d=X*X+Y*Y;if(d<bd){bd=d;ox=X;oy=Y}}
    const dist=Math.sqrt(bd),a=Math.atan2(-oy,-ox),b={x:bx,y:by,r,fx:bx/l.w,fy:by/l.h,l:[[0,0,.86]]};for(let k=-2;k<=2;k++)b.l.push([Math.cos(a+k*.62)*.66,Math.sin(a+k*.62)*.66,.4]);for(let k=1;k<=5;k++)b.l.push([ox/r*k/4.200,oy/r*k/4.2,.95+k*.05]);
    l.bites.push(b);bake(l);l.v-=5.500;l.rv+=rnd(-2.500,2.5);spray(x,y,narrow()?12:18);sfx('crunch');if(++nb_%2===1)burst(st,pick(['कर्रर्र!','चप चप!','वाह!','मम्म!']),x,y-F*.24,pick(['#fff','#8EDBF0','#FF8FB8']));hint.style.opacity=0;dirty=true;
    if(l.left<.34){l.gone=true;spray(l.x,l.y,14)}if(L.every(l=>l.gone)){talk(4,3200);setTimeout(fresh,2600)}if(!motion)draw(0,0);return true}
  function fresh(){L.forEach((l,i)=>{l.bites=[];l.gone=false;l.s=motion?0:1;l.v=0;l.wait=i*.07;bake(l)});if(!motion)draw(0,0)}
  /* road, fields, wheels */
  const far=$('.far',st),nl=$('.near-l',st),dash=$('.dash',st),wh=$$('.spin',rd),T={};function lands(){for(const[k,e,r]of[['f',far,1600/300],['n',nl,1600/240]]){const w=e.offsetHeight*r;T[k]=w;e.style.width=Math.ceil(W+w)+'px'}}
  let X=0,V=1,jump=0,jv=0;
  function honk(){sfx('horn');jv=-190;burst(st,'पों पों!',rd.offsetLeft+rd.offsetWidth*.86,rd.offsetTop+rd.offsetHeight*.24,'#8EDBF0');pup.kick(2,{a:-1.500,y:-160});pup.kick(3,{a:1.500,y:-120})}
  cv.addEventListener('click',e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(biteAt(x,y))return;if(x>rd.offsetLeft&&x<rd.offsetLeft+rd.offsetWidth&&y>rd.offsetTop&&y<rd.offsetTop+rd.offsetHeight)honk()});
  cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;hover=hit(x,y);cv.style.cursor=hover||(x<rd.offsetLeft+rd.offsetWidth&&y>rd.offsetTop)?'pointer':'default'});cv.addEventListener('pointerleave',()=>hover=null);
  /* cartoon */
  const pup=new Puppet(rd,{...SCOOTER,tick(t){nod(this,t,V);this.pins[2].t.k=1+fat*.012}});
  /* balloons on strings */
  const bs=$$('.bal',rd).map((g,i)=>{const home=[[-62,22],[22,-92],[-92,168]][i];return{g,s:$('.str',g),b:$('.bo',g),z:$('.bz',g),h:home,x:home[0],y:home[1],vx:0,vy:0,k:1,kv:0,up:true,o:i*2.1}});
  const hand=[95,336];function string(b){const x=b.x,y=b.y+58,mx=(x+hand[0])/2+(b.y-hand[1])*.06,my=(y+hand[1])/2+34;b.s.setAttribute('d',`M${hand[0]} ${hand[1]}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`);b.b.setAttribute('transform',`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${clamp((b.x-hand[0])*.05+b.vx*.03,-26,26).toFixed(1)})`)}
  bs.forEach(b=>{string(b);b.b.addEventListener('click',e=>{e.stopPropagation();if(!b.up)return;b.up=false;b.g.style.visibility='hidden';sfx('pop');const r=st.getBoundingClientRect();burst(st,'फट!',e.clientX-r.left,e.clientY-r.top,pick(['#FF6B6B','#FFE100','#8FC98F']));for(let i=0;i<14;i++)crumbs.push({x:e.clientX-r.left,y:e.clientY-r.top,vx:rnd(-330,330),vy:rnd(-380,120),r:rnd(3,8),a:0,w:rnd(-12,12),c:pick(['#FF6B6B','#FFE100','#8FC98F','#fff']),t:0});pup.kick(3,{a:-2.6});setTimeout(()=>{b.up=true;b.k=0;b.kv=0;b.x=hand[0]-20;b.y=hand[1]-70;b.g.style.visibility=''},1700)})});
  /* dialogue */
  const LINES=[['kid','Papa, bhookh lagi!'],['papa','Bas do minute, beta.'],['mum','Yeh do minute Delhi se chal rahe hain.'],['kid','Toh headline kha loon?'],['papa','Headline hi kha gaye! Menu dekho.']];let ln=0,lt=0,sp=$('p',say);
  function talk(i,ms){const[w,s]=LINES[i];sp.textContent=s;say.className='bub b-say '+w;void say.offsetWidth;say.classList.add('on');lt=performance.now()+ms;const k={kid:2,papa:0,mum:1}[w];if(pup.ok)for(let n=0;n<4;n++)setTimeout(()=>pup.kick(k,{a:n%2?1:-1,y:-70}),n*150)}
  if(!motion){sp.textContent=LINES[0][1];say.classList.add('kid','on')}else lt=performance.now()+2300;
  function script(){const n=performance.now();if(p>.035){say.classList.remove('on');lt=n+500;return}if(n<lt)return;if(say.classList.contains('on')){say.classList.remove('on');lt=n+(ln===4?5200:320);if(ln===4)ln=0}else{talk(ln,1500+LINES[ln][1].length*42);ln++}}
  function draw(t,dt){cx.setTransform(q,0,0,q,0,0);cx.clearRect(0,0,W,Hh);
    for(const l of[...L].sort((a,b)=>a.u-b.u)){if(l.gone||l.u>=1||l.s<.01)continue;const e=ease(l.u),x=lerp(l.x,mouth[0],e),y=lerp(l.y,mouth[1],e)-Math.sin(Math.PI*l.u)*Hh*.07,k=l.s*lerp(1,.1,Math.pow(l.u,1.500)),br=motion?1+.010*Math.sin(t*1.700+l.i*1.1):1,a=l.r+l.u*(l.i%2?1.900:-1.700),c=Math.cos(a),s=Math.sin(a);cx.setTransform(q*c*k*br,q*s*k*br,-q*s*k*(2-br),q*c*k*(2-br),q*x,q*y);cx.drawImage(l.cv,-l.w/2-l.m,-l.h/2-l.m,l.w+2*l.m,l.h+2*l.m)}
    if(crumbs.length){for(const c of crumbs){c.t+=dt;c.vy+=1500*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.a+=c.w*dt;cx.setTransform(q*Math.cos(c.a),q*Math.sin(c.a),-q*Math.sin(c.a),q*Math.cos(c.a),q*c.x,q*c.y);cx.fillStyle=c.c;cx.strokeStyle='#17100E';cx.lineWidth=1.6;cx.beginPath();cx.moveTo(-c.r,-c.r*.7);cx.lineTo(c.r*.9,-c.r*.8);cx.lineTo(c.r,c.r*.7);cx.lineTo(-c.r*.6,c.r);cx.closePath();cx.fill();cx.stroke()}crumbs=crumbs.filter(c=>c.y<Hh+20&&c.t<2.500)}}
  function tick(t,dt){if(!ready)return;const r=sec.getBoundingClientRect();p=clamp(gap-r.top,0,1e6)/Math.max(1,sec.offsetHeight-st.offsetHeight);p=clamp(p);
    let n=0;for(const l of L){const u=map(p,.05+l.k*.064,.05+l.k*.064+.19);if(u>=1&&l.u<1&&!l.gone){spray(mouth[0]+8,mouth[1],7,.7);quiet('crunch',.45);pup.kick(2,{a:-1.700,k:1.500,x:-60})}if(u<1&&l.u>=1&&l.bites.length){l.bites=[];l.gone=false;bake(l)}l.u=u;if(u>=1)n++;
      if(l.wait>0){l.wait-=dt;continue}const tg=l===hover?1.075:1;l.v+=((tg-l.s)*190-l.v*13)*dt;l.s+=l.v*dt;l.rv+=(-l.r*150-l.rv*9)*dt;l.r+=l.rv*dt}
    fat=n;if(Math.random()<dt*.55){const l=pick(L);if(!l.gone&&l.u===0&&l.wait<=0)l.v+=1.900}
    X+=W*.4*V*dt;far.style.transform=`translate3d(${-(X*.07%T.f).toFixed(1)}px,0,0)`;nl.style.transform=`translate3d(${-(X*.36%T.n).toFixed(1)}px,0,0)`;dash.style.transform=`translate3d(${-(X%160).toFixed(1)}px,0,0)`;const wr=rd.offsetWidth*.0995;for(const w of wh)w.style.transform=`rotate(${(X/wr*57.3%360).toFixed(1)}deg)`;
    jv+=(-jump*420-jv*10)*dt+0;jump+=jv*dt;rd.style.transform=`translate3d(0,${(jump+Math.sin(t*23)*1.1+Math.abs(Math.sin(t*3.1))*-2.500).toFixed(2)}px,0) rotate(${(-4.7+Math.sin(t*3.1)*.5+jump*.03).toFixed(2)}deg)`;
    fr++;for(const b of bs){if(!b.up)continue;const wx=Math.sin(t*1.500+b.o)*14-8*V,wy=Math.cos(t*1.900+b.o)*10-jump*1.200;b.vx+=((b.h[0]+wx-b.x)*26-b.vx*4.5)*dt;b.vy+=((b.h[1]+wy-b.y)*26-b.vy*4.500)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.kv+=((1-b.k)*160-b.kv*10)*dt;b.k+=b.kv*dt;if(narrow()&&(fr+b.o*3|0)%2)continue;b.z.style.transform=`scale(${Math.max(0,b.k).toFixed(3)})`;string(b)}
    hint.style.visibility=p>.04?'hidden':'';script();draw(t,dt)}
  const go=()=>{layout();ready=true;h1.classList.add('on');draw(0,0)};const wait=[new Promise(r=>{sheet.complete&&sheet.naturalWidth?r():sheet.onload=r}),document.fonts?document.fonts.ready:0];Promise.all(wait).then(()=>safe('go',go));
  let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{if(ready){layout();if(!motion)draw(0,0)}},120)});
  if(motion)onScreen(st,tick)
});

/* ------------------------------------------------ 2. arrival: the scooter skids into the car park */
safe('ruko',()=>{
  const sec=$('.ruko'),pk=$('.parked',sec),rd=$('.r2',sec);const S={x:-1.6,v:0};const pup=new Puppet(rd,{...SCOOTER,tick(t){nod(this,t,S.v>.02?1:.12)}});if(!motion)return;
  const wh=$$('.spin',rd),word=$('.pow',pk);word.style.transform='scale(0)';pk.style.transform='translate3d(-160%,0,0)';let done=false;
  new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting||done)return;done=true;o.disconnect();gsap.to(S,{x:0,duration:1.500,ease:'power2.out',delay:.35,onUpdate(){const w=pk.offsetWidth;pk.style.transform=`translate3d(${(S.x*w).toFixed(1)}px,0,0)`;S.v=Math.abs(S.x);const a=S.x*w/(rd.offsetWidth*.0995)*57.3;wh.forEach(x=>x.style.transform=`rotate(${a.toFixed(1)}deg)`)}});
    gsap.to(rd,{rotation:4,duration:.35,delay:1.15,ease:'power2.out'});gsap.to(rd,{rotation:-4.7,duration:.8,delay:1.5,ease:'elastic.out(1,.4)'});gsap.set(rd,{rotation:-4.7});
    setTimeout(()=>{quiet('brake');word.animate([{transform:'scale(0) rotate(-20deg)'},{transform:'scale(1.2)',offset:.5},{transform:'scale(1)'}],{duration:420,easing:'ease-out',fill:'forwards'});[0,1,2,3].forEach(i=>pup.kick(i,{a:2.4}))},1180)},{threshold:.4}).observe($('.ruko-b',sec));
});

/* ------------------------------------------------ 3. everyone at the table wants something else */
safe('family',()=>{
  const sec=$('.fam'),art=$('.fam-art',sec),bub=$('.b-fam',sec),bp=$('p',bub),plate=$('.tray-p',sec),tb=$('.tray-t b',sec),ts=$('.tray-t span',sec),add=$('[data-tray]',sec),hots=$$('.hot',sec),M=DATA.fam;const dish=[],mk=k=>k.startsWith('i-')?el('div','',`<svg class="i" style="width:100%;height:100%"><use href="#${k}"/></svg>`):Object.assign(pic(k),{alt:''});near(sec,()=>M.forEach((m,i)=>{dish[i]=dish[i]||mk(m.p);dish[i].decode&&dish[i].decode().catch(()=>{})}));let cur=-1,until=0,chat=0,hov=-1;
  const pup=new Puppet(art,{...SELFIE,tick(t){const b=beat.on?Math.sin(beat.p*Math.PI):0;this.pins.forEach((p,i)=>{const on=i===cur,ho=i===hov;p.t.a=.018*Math.sin(t*(1.1+i*.17)+i*1.900)+b*.05*(i%2?1:-1)+(ho?.05*Math.sin(t*14):0);p.t.y=2.500*Math.sin(t*1.600+i)-Math.abs(b)*10-(on?6:0);p.t.k=on?1.05:ho?1.03:1;if(on&&t<chat){p.t.a+=.035*Math.sin(t*19);p.t.y+=5*Math.sin(t*31)}})}});
  function show(i,user){if(i===cur&&!user)return;cur=i;const m=M[i],now=performance.now();if(user)until=now+11000;chat=now/1000+.45+m.l.length*.034;
    const w=narrow()?m.m:m.b;bub.className='bub b-fam '+w[2];bub.style.setProperty('--x',w[0]+'%');bub.style.setProperty('--y',w[1]+'%');bp.textContent=m.l;hots.forEach((h,k)=>h.classList.toggle('on',k===i));
    tb.textContent=m.d;ts.textContent=m.n+(m.i.length>1?': '+m.i.join(' and ').toLowerCase():'');add.textContent='Add to parchi';
    const n=dish[i]||(dish[i]=mk(m.p));plate.replaceChildren(n);
    if(motion){bub.animate([{transform:'scale(0) rotate(-6deg)'},{transform:'scale(1.12) rotate(2deg)',offset:.5},{transform:'scale(.97)',offset:.75},{transform:'none'}],{duration:480,easing:'ease-out'});n.animate([{transform:'translateY(-240%) rotate(-50deg) scale(1.25)'},{transform:'none',offset:.55,easing:'ease-out'},{transform:'scale(1.06,.94)',offset:.68},{transform:'none'}],{duration:620,easing:'cubic-bezier(.5,0,.9,.6)'});pup.kick&&pup.ok&&pup.kick(i,{a:rnd(-1.200,1.200),y:-190,k:.9})}
    if(user)sfx('thup')}
  hots.forEach((h,i)=>{h.addEventListener('click',()=>show(i,true));h.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hov=i});h.addEventListener('pointerleave',()=>hov=-1)});
  add.addEventListener('click',()=>{const m=M[Math.max(cur,0)];Parchi.add(m.i,add);add.textContent='Added';until=performance.now()+9000});
  $('[data-all]',sec).addEventListener('click',e=>{Parchi.add([...new Set(M.flatMap(m=>m.i))],e.currentTarget);until=performance.now()+9000;if(pup.ok)M.forEach((_,i)=>setTimeout(()=>pup.kick(i,{y:-260,a:rnd(-1.500,1.500)}),i*70))});
  show(3);if(motion){let nx=0;onScreen(sec,t=>{const n=performance.now();if(!nx)nx=n+2600;if(n>nx&&n>until){show((cur+[1,2,4,5][Math.random()*4|0])%6);nx=n+3900}})}
});

/* ------------------------------------------------ 4. the menu and the parchi */
const Parchi=(()=>{
  const all=DATA.menu.flatMap(m=>m[1]),box_=$('.pa-in'),ul=$('.pa-l'),nn=$('.pa-n'),dlg=$('.show'),K='mannat-dhaba-parchi';let m=new Map();try{JSON.parse(get(LS,K)||'[]').forEach(([n,q])=>{if(all.includes(n)&&q>0)m.set(n,Math.min(q,99))})}catch(e){}
  const btn=new Map($$('.dh').map(b=>[b.dataset.d,b]));let fresh=new Set();
  function draw(){put(LS,K,m.size?JSON.stringify([...m]):null);ul.replaceChildren(...[...m].map(([n,q])=>{const li=el('li',fresh.has(n)?'new':'');const s=el('span');s.textContent=n;const a=el('button','','&minus;'),b=el('b'),c=el('button','','+');a.type=c.type='button';a.setAttribute('aria-label','One less '+n);c.setAttribute('aria-label','One more '+n);b.textContent=q;a.onclick=()=>{q>1?m.set(n,q-1):m.delete(n);fresh.clear();sfx('tick');draw()};c.onclick=()=>{m.set(n,q+1);fresh.clear();sfx('scratch');draw()};li.append(s,a,b,c);return li}));
    let t=0;m.forEach(q=>t+=q);$$('.pc').forEach(e=>{e.textContent=t;if(motion&&e.dataset.v!==String(t))e.animate([{transform:'scale(1.6)'},{transform:'none'}],{duration:350,easing:'ease-out'});e.dataset.v=t});nn.textContent=t===1?'1 plate':t+' plates';box_.classList.toggle('empty',!m.size);btn.forEach((b,n)=>b.setAttribute('aria-pressed',m.has(n)))}
  function fly(from){if(!motion||!from)return;const a=from.getBoundingClientRect(),to=(narrow()?$('.dock [data-parchi]'):box_).getBoundingClientRect(),e=el('i');e.style.cssText=`position:fixed;z-index:120;left:${a.left+Math.min(a.width/2,60)}px;top:${a.top+a.height/2}px;width:34px;height:42px;margin:-21px -17px;background:#fff repeating-linear-gradient(#0000 0 6px,#9CCFE4 6px 8px);border:3px solid #17100E;border-radius:5px;pointer-events:none`;document.body.append(e);const x=to.left+to.width/2-a.left-Math.min(a.width/2,60),y=clamp(to.top+Math.min(to.height/2,120),20,innerHeight-20)-a.top-a.height/2;e.animate([{transform:'none'},{transform:`translate(${x*.5}px,${Math.min(y*.5,0)-90}px) rotate(200deg) scale(1.2)`,offset:.5},{transform:`translate(${x}px,${y}px) rotate(370deg) scale(.4)`}],{duration:620,easing:'cubic-bezier(.4,0,.7,1)'}).onfinish=()=>e.remove()}
  const P={add(l,from){fresh=new Set(l);l.forEach(n=>m.set(n,(m.get(n)||0)+1));fly(from);sfx('scratch');draw();ul.scrollTop=1e5},toggle(n,from){if(m.has(n)){m.delete(n);fresh.clear();sfx('tick');draw()}else P.add([n],from)},go(){jumpTo($('#parchi'),narrow()?-14:-120)},text(){return'Mannat Dhaba parchi\n'+[...m].map(([n,q])=>q+' x '+n).join('\n')}};
  btn.forEach((b,n)=>b.addEventListener('click',()=>P.toggle(n,b)));
  $('[data-clear]').addEventListener('click',()=>{sfx('rip');const done=()=>{m.clear();draw()};if(!motion)return done();const c=box_.cloneNode(true);c.style.cssText='position:absolute;inset:0;z-index:3;pointer-events:none';const w=$('.parchi'),l=c.cloneNode(true);l.style.clipPath='polygon(0 0,52% 0,47% 20%,54% 42%,46% 63%,53% 82%,48% 100%,0 100%)';c.style.clipPath='polygon(52% 0,100% 0,100% 100%,48% 100%,53% 82%,46% 63%,54% 42%,47% 20%)';done();w.append(l,c);l.animate([{transform:'none',opacity:1},{transform:'translate(-70px,120px) rotate(-16deg)',opacity:0}],{duration:620,easing:'ease-in'}).onfinish=()=>l.remove();c.animate([{transform:'none',opacity:1},{transform:'translate(70px,130px) rotate(18deg)',opacity:0}],{duration:620,easing:'ease-in'}).onfinish=()=>c.remove()});
  $('[data-show]').addEventListener('click',()=>{$('ul',dlg).replaceChildren(...[...m].map(([n,q])=>{const li=el('li'),b=el('b');b.textContent=q+' \u00d7';li.append(b,' '+n);return li}));dlg.showModal();lenis&&lenis.stop();sfx('ding')});
  const shut=()=>{dlg.close()};$('.x',dlg).addEventListener('click',shut);dlg.addEventListener('close',()=>lenis&&lenis.start());
  $('[data-send]').addEventListener('click',()=>window.open('https://wa.me/?text='+encodeURIComponent(P.text()),'_blank','noopener'));
  $$('[data-parchi]').forEach(b=>b.addEventListener('click',()=>P.go()));draw();return P})();

safe('menu',()=>{
  const cards=$$('.card'),wrap=$('.cards'),cats=$$('.cats a'),bar=$('.cats'),inp=$('.find input'),note=$('.find-n');
  function cur(id,scroll){cards.forEach(c=>c.classList.toggle('cur',c.id==='c-'+id));cats.forEach(a=>{const on=a.dataset.c===id;a.classList.toggle('here',on);if(on){a.setAttribute('aria-current','true');if(scroll!==false)bar.scrollTo({left:a.offsetLeft-bar.clientWidth/2+a.offsetWidth/2,behavior:motion?'smooth':'auto'})}else a.removeAttribute('aria-current')})}
  cur('parantha',false);if(!narrow())cats.forEach(a=>{a.classList.remove('here');a.removeAttribute('aria-current')});
  cats.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(inp.value){inp.value='';hunt()}cur(a.dataset.c);sfx('tick');const c=$('#c-'+a.dataset.c);if(narrow()){const y=bar.getBoundingClientRect().top;if(Math.abs(y)>6)jumpTo(bar,0);if(motion)c.animate([{transform:'translateX(40px) rotate(1.500deg)',opacity:.3},{transform:'none',opacity:1}],{duration:340,easing:'cubic-bezier(.2,1.300,.4,1)'})}else{jumpTo(c,-bar.offsetHeight-14);if(motion)c.animate([{transform:'none'},{transform:'scale(1.03) rotate(-1deg)',offset:.4},{transform:'none'}],{duration:460,delay:500})}}));
  const norm=s=>s.toLowerCase().replace(/kadhai|karahi|kadai/g,'kadai').replace(/paratha|prantha/g,'parantha').replace(/pyaaz/g,'pyaz').replace(/makhni/g,'makhani').replace(/lasi\b/g,'lassi').replace(/tea/g,'chai tea').replace(/[^a-z ]/g,' ').trim();
  const idx=$$('.cards li').map(li=>({li,c:li.closest('.card'),t:norm($('.dh',li).dataset.d),k:norm($('header p',li.closest('.card')).textContent)}));
  function hunt(){const q=norm(inp.value),w=q.split(/\s+/).filter(Boolean);wrap.classList.toggle('hunt',!!w.length);$('.none')&&$('.none').remove();if(!w.length){idx.forEach(x=>x.li.classList.remove('no'));cards.forEach(c=>c.classList.remove('no'));note.textContent='';return}
    let n=0;const hitc=new Set();idx.forEach(x=>{const y=w.every(k=>x.t.includes(k)||(k.length>3&&x.k.includes(k)));x.li.classList.toggle('no',!y);if(y){n++;hitc.add(x.c)}});cards.forEach(c=>c.classList.toggle('no',!hitc.has(c)));note.textContent=n?(n===1?'1 dish found.':n+' dishes found.'):'Not on our list. Try paneer, dosa or chai.';if(!n)wrap.append(el('p','none','Yeh toh kitchen mein bhi nahi mila. Try another word.'))}
  inp.addEventListener('input',hunt);inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();inp.blur();if(inp.value)jumpTo($('.menu-b'),-bar.offsetHeight-14)}});
  const by=k=>pick(DATA.menu.find(m=>m[0]===k)[1]);
  $('[data-lucky]').addEventListener('click',e=>{const a=[by(pick(['dal','paneer','sabzi'])),by(pick(['tandoor','parantha'])),by(pick(['thanda','chai'])),by('meetha')];Parchi.add(a,e.currentTarget);note.textContent='Aaj ka khana: '+a.join(', ')+'.';if(motion)note.animate([{transform:'scale(.8)',opacity:0},{transform:'none',opacity:1}],{duration:300,easing:'ease-out'})});
});

/* ------------------------------------------------ 5. flip the parantha */
safe('khel',()=>{
  const sec=$('.khel'),us=$('.ustad',sec),bub=$('.b-us',sec),bp=$('p',bub),ro=$('.roti',sec),pan=$('.pan',sec),sh=$('.shad',sec),b=$('.flip',sec),bt=$('b',b),cnt=$('.cnt',sec),kn=$('.k-n',sec),kb=$('.k-b',sec),stk=$('.stack',sec),nf=new Intl.NumberFormat('en-IN');
  let base=+cnt.dataset.n,land=0,best=+(get(LS,'md-best')||0),y=0,vy=0,th=0,w=0,x=0,vx=0,state='pan',done=0,N=1,hold=0,t0=0,auto=true,nx=0,tilt=0,tv=0,U=300,made=0,pow1=0;kb.textContent=best;
  const pup=new Puppet(us,{...USTAD,tick(t){const d=beat.on?Math.sin(beat.p*Math.PI):0,h=clamp(y/(U*2.2));this.aim=state==='pan'&&!hold?null:pup.spot;this.pins[0].t.a=.02*Math.sin(t*1.500)+.05*h+d*.05;this.pins[0].t.y=3*Math.sin(t*1.500)-Math.abs(d)*14;this.pins[1].t.a=.05*Math.sin(t*1.800)-.10*h+d*.08;this.pins[2].t.a=.06*Math.sin(t*2.3+1)+.05*h-d*.1;this.pins[3].t.a=.03*Math.sin(t*2)-.13*h+d*.06;this.pins[3].t.y=2*Math.sin(t*2.600)-h*12}});
  const say=(s,ms=2200)=>{bp.textContent=s;if(motion)bub.animate([{transform:'scale(0)'},{transform:'scale(1.12)',offset:.55},{transform:'none'}],{duration:380,easing:'ease-out'})};
  const G=()=>U*6.400,look=()=>{ro.style.setProperty('--bk',(1.16-done*.05).toFixed(2));ro.style.setProperty('--sa',(.86+done*.09).toFixed(2));ro.style.setProperty('--se',(.34-done*.085).toFixed(2))};
  function launch(n){if(state!=='pan')return;N=n;const T=.60+.15*n;vy=G()*T/2;w=n*Math.PI/T;th=0;state='air';vx=rnd(-.03,.03)*U;tv=-14;quiet('whoosh');if(pup.ok){pup.kick(2,{a:-1.600,y:-160});pup.kick(1,{a:.9})}}
  function flat(){const k=Math.round(N),u=!auto;state='pan';y=0;x=0;th=(k%2)*Math.PI+0;side=(side+k)%2;th=side*Math.PI;tv=16;done++;look();(u?sfx:quiet)('thup');const r=sec.getBoundingClientRect(),q=ro.getBoundingClientRect();burst(sec,pick(['धुप!','थप!','छन्न!']),q.left-r.left+q.width*1.05,q.top-r.top-10,pick(['#FFD400','#fff','#8EDBF0']));
    if(u){land++;kn.textContent=land;cnt.textContent=nf.format(base+land);cnt.classList.remove('up');void cnt.offsetWidth;cnt.classList.add('up');if(k>best){best=k;kb.textContent=best;put(LS,'md-best',best)}say(k>=5?'Ustad toh aap ho!':k===4?'Kya baat, kya baat!':k===3?'Waah! Teen palti!':k===2?'Shabash!':pick(['Badhiya. Thoda aur ucha!','Haan ji, aise hi.','Seekh gaye!']))}if(pup.ok){pup.kick(0,{y:120});pup.kick(3,{y:-140})}
    if(done>=4)setTimeout(serve,360)}
  let side=0;
  function miss(){state='gone';vy=U*1.500;vx=(Math.random()<.5?-1:1)*U*1.700;w*=.6;(auto?quiet:sfx)('boo');if(!auto)say(pick(['Arre! Gir gaya.','Oho. Ek aur lo.','Jaldi ho gayi. Phir se!']));if(pup.ok)pup.kick(0,{a:-1.4})}
  function serve(){if(state!=='pan')return;state='out';made++;const li=el('li');li.style.bottom=Math.min(made-1,7)*11+'px';if(motion){ro.animate([{transform:ro.style.transform},{transform:`translate3d(${narrow()?U*.7:U*1.2}px,-${U*.5}px,0) rotateX(66deg) rotate(120deg)`,offset:.5},{transform:`translate3d(${narrow()?U*1.1:U*1.900}px,-10px,0) rotateX(70deg) scale(.35)`,opacity:.2}],{duration:560,easing:'ease-in-out'}).onfinish=()=>{if(made<=8)stk.append(li);renew()}}else{if(made<=8)stk.append(li);renew()}if(!auto)say(made===1?'Pehla parantha taiyaar!':made+' taiyaar. Makhan lao!')}
  function renew(){done=0;look();state='in';y=U*2.4;vy=0;th=side*Math.PI;w=0;x=0}
  const press=e=>{if(e&&e.type==='keydown'&&(e.repeat||!(e.code==='Space'||e.key==='Enter')))return;e&&e.preventDefault();audio();auto=false;if(hold)return;hold=performance.now();b.classList.add('hold')};
  const rel=e=>{if(e&&e.type==='keyup'&&!(e.code==='Space'||e.key==='Enter'))return;if(!hold)return;const h=(performance.now()-hold)/1000;hold=0;b.classList.remove('hold');b.style.setProperty('--p',0);bt.textContent='Flip';b.style.background='';const n=h<.17?1:power(h);if(state==='pan')launch(n);else{queue=n;qt=performance.now()+1500}};let queue=0,qt=0;
  const power=h=>{const s=(h-.17)/1.900%2;return 1+5*(s<1?s:2-s)};
  b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);press(e)});['pointerup','pointercancel'].forEach(k=>b.addEventListener(k,rel));b.addEventListener('keydown',press);b.addEventListener('keyup',rel);b.addEventListener('contextmenu',e=>e.preventDefault());
  $('.tawa',sec).addEventListener('click',()=>{audio();auto=false;launch(1)});
  function step(t,dt){U=ro.offsetWidth;if(hold){const h=(performance.now()-hold)/1000;if(h>.17){pow1=power(h);const k=Math.round(pow1),ok=Math.abs(pow1-k)<.2;b.style.setProperty('--p',((pow1-1)/5*100).toFixed(1));bt.textContent='x'+k;b.style.background=ok?'#8EDC4F':'#FFD400';tv+=26*dt}}
    if(queue&&state==='pan'){if(performance.now()<qt)launch(queue);queue=0}
    if(auto&&state==='pan'&&motion){if(!nx)nx=t+1.200;if(t>nx){launch(pick([1,2,2,3]));nx=t+4.200}}
    if(state==='air'){vy-=G()*dt;y+=vy*dt;x+=vx*dt;th+=w*dt;if(y<=0&&vy<0){Math.abs(N-Math.round(N))<.2?flat():miss()}}else if(state==='gone'){vy-=G()*dt;y+=vy*dt;x+=vx*dt;th+=w*dt;if(y<-U*2.6)renew()}else if(state==='in'){vy-=G()*dt;y+=vy*dt;if(y<=0){y=0;state='pan';tv=9;(auto?quiet:sfx)('thup')}}
    tv+=(-tilt*170-tv*13)*dt;tilt+=tv*dt;
    if(state!=='out')ro.style.transform=`translate3d(${x.toFixed(1)}px,${(-y+tilt*1.500).toFixed(1)}px,0) rotateX(${(66+(state==='pan'?side*180:(side*180+th*57.2958-(state==='in'?side*180:0)))).toFixed(1)}deg)`;
    const k=clamp(1-y/(U*2));sh.style.opacity=(.5*k).toFixed(2);sh.style.transform=`translate(${x.toFixed(0)}px,${(tilt*1.500).toFixed(1)}px) scale(${lerp(.55,1,k).toFixed(2)})`;pan.style.transform=`translateY(${(tilt*1.500).toFixed(1)}px) rotate(${(tilt*.22).toFixed(2)}deg)`;
    if(pup.ok){const q=ro.getBoundingClientRect();pup.spot=[q.left+q.width/2,q.top+q.height/2]}}
  look();ro.style.transform='translate3d(0,0,0) rotateX(66deg)';const run=onScreen(sec,step);if(!motion)run.fn=step
});

/* ------------------------------------------------ 6. kitchen: a lens from comic to real */
safe('rasoi',()=>{
  if(coarse)$('.kp-h').textContent='Tap to see the real kitchen';
  $$('.kp').forEach((k,i)=>{const at=e=>{const r=k.getBoundingClientRect();k.style.setProperty('--x',e.clientX-r.left+'px');k.style.setProperty('--y',e.clientY-r.top+'px')};let busy=false;
    k.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){busy=true;at(e)}});k.addEventListener('click',e=>{busy=true;if(e.clientX)at(e);k.classList.toggle('all');sfx('whoosh')});k.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();k.classList.toggle('all')}});
    if(motion&&(i<2||coarse))new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();setTimeout(()=>{if(busy)return;const W=k.offsetWidth,hh=k.offsetHeight,t0=performance.now(),D=2900;k.style.setProperty('--r',Math.round(W*.21)+'px');(function f(n){const u=(n-t0)/D;if(busy||u>1){k.style.removeProperty('--r');return}k.style.setProperty('--x',W*(.16+.68*ease(u))+'px');k.style.setProperty('--y',hh*(.5+.22*Math.sin(u*9))+'px');requestAnimationFrame(f)})(t0)},700+i%2*500)},{threshold:.7}).observe(k)})
});

/* ------------------------------------------------ 7. any hour of the day */
safe('time',()=>{
  const sec=$('.time'),dl=$('.dial',sec),kb=$('.knob',sec),tb=$('.dial-c b',sec),ta=$('.dial-c span',sec),cap=$('.cap',sec),ul=$('.abhi ul',sec),ah=$('.abhi-h',sec),S=k=>$('.s-'+k,sec),L={d:S('day'),e:S('eve'),n:S('night'),w:S('dawn')},sun=$('.o-sun',sec),moon=$('.o-moon',sec),bl=$('.time-b',sec),sign=$('.sign',sec),sn=$('.sign-n',sec);
  const now=()=>{const d=new Date();return d.getHours()+Math.round(d.getMinutes()/15)/4};let h=now()%24,lb='',drag=false,used=false;
  const fmt=x=>{const m=Math.round(x*60)%1440,H_=Math.floor(m/60);return[((H_+11)%12+1)+':'+String(m%60).padStart(2,'0'),H_<12?'AM':'PM',H_]};
  function set(x){h=((x%24)+24)%24;const[a,b,H_]=fmt(h),hh=h<4?h+24:h;tb.textContent=a;ta.textContent=b;dl.setAttribute('aria-valuenow',h.toFixed(2));dl.setAttribute('aria-valuetext',a+' '+b);const per=H_>=4&&H_<12?'Subah':H_<16&&H_>=12?'Dopahar':H_>=16&&H_<20?'Shaam':'Raat';cap.textContent=`${per} ke ${a.replace(':00','')} baje...`;
    const ang=(90+h*15)*Math.PI/180,R=39.200;kb.style.transform=`translate(${(Math.cos(ang)*R/.22).toFixed(1)}%,${(Math.sin(ang)*R/.22).toFixed(1)}%)`;
    const night=clamp(Math.max(map(h,18.300,20),1-map(h,4.500,6))),eve=map(h,16,18)*(1-map(h,18.500,20.200)),dawn=map(h,4.300,5.800)*(1-map(h,6.500,8.300));L.n.style.opacity=night.toFixed(3);L.d.style.opacity=1;L.e.style.opacity=eve.toFixed(3);L.w.style.opacity=dawn.toFixed(3);
    const W=sec.offsetWidth,Hh=sec.offsetHeight,u=(h-5.300)/13.400,v=((h<12?h+24:h)-18.300)/11.900,arc=(e,k)=>{e.style.transform=`translate3d(${(lerp(.03,.97,k)*W).toFixed(1)}px,${(Hh*(.60-.50*Math.sin(Math.PI*clamp(k,-.1,1.1)))).toFixed(1)}px,0)`;e.style.visibility=k>-.08&&k<1.08?'visible':'hidden'};arc(sun,u);arc(moon,v);
    const dk=Math.max(night,eve*.45,dawn*.4);bl.style.setProperty('--lit',lerp(1.02,.88,dk).toFixed(2));bl.style.setProperty('--ls',lerp(1,.9,dk).toFixed(2));bl.style.setProperty('--gl',Math.max(night,eve*.7,dawn*.3).toFixed(2));
    const B=DATA.hours.find(k=>hh>=k[0]&&hh<k[1]);if(B&&B[2]!==lb){lb=B[2];ah.textContent=B[2]+'? We would order';ul.replaceChildren(...B[3].map(n=>{const li=el('li');li.textContent=n;return li}));if(motion&&!spin)$$('li',ul).forEach((li,i)=>li.animate([{transform:'scale(0) rotate(-10deg)'},{transform:'scale(1.1)',offset:.6},{transform:'none'}],{duration:360,delay:i*70,fill:'backwards',easing:'ease-out'}))}}
  let spin=false,tk=-1;const from=e=>{const r=dl.getBoundingClientRect(),a=Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI;const x=Math.round(((a-90+720)%360)/15*4)/4;if(x!==tk){tk=x;sfx('tick')}set(x)};
  dl.addEventListener('pointerdown',e=>{drag=used=true;spin=false;dl.setPointerCapture(e.pointerId);from(e)});dl.addEventListener('pointermove',e=>drag&&from(e));['pointerup','pointercancel'].forEach(k=>dl.addEventListener(k,()=>drag=false));
  dl.addEventListener('keydown',e=>{const d={ArrowRight:.5,ArrowUp:.5,ArrowLeft:-.5,ArrowDown:-.5,PageUp:3,PageDown:-3}[e.key];if(d){e.preventDefault();used=true;set(h+d)}});
  $('[data-abhi]',sec).addEventListener('click',e=>Parchi.add($$('li',ul).map(l=>l.textContent),e.currentTarget));
  set(h);addEventListener('resize',()=>set(h));
  if(motion)new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();if(used)return;const t0=performance.now(),a=h,D=3600;spin=true;(function f(n){const u=(n-t0)/D;if(!spin)return;if(u>=1){spin=false;lb='';set(a);return}set(a+24*ease(clamp(u)));requestAnimationFrame(f)})(t0)},{threshold:.45}).observe(sec);
  /* the sign that will not close */
  const SAY=['Arre, ulta mat karo!','Band? Woh kya hota hai?','Nice try. Khula hai.','Poore 24 ghante, ji.','Rehne do. Chai pi lo.'];let n=0,ang=0,av=0,sy=0,sv=0,goal=0,t1=0;
  sign.addEventListener('click',()=>{sfx('whoosh');goal=180;t1=performance.now()+520;av+=2.600;sn.textContent=SAY[n++%SAY.length];if(motion)sn.animate([{transform:'scale(.6)',opacity:0},{transform:'scale(1.08)',opacity:1,offset:.6},{transform:'none'}],{duration:360,easing:'ease-out'})});
  onScreen(sec,(t,dt)=>{if(goal&&performance.now()>t1){goal=0;sfx('ding');av-=2}sv+=((goal-sy)*(goal?150:210)-sv*(goal?20:8))*dt;sy+=sv*dt;sign.style.setProperty('--sy',sy.toFixed(1)+'deg');if(motion){av+=(-ang*22-av*1.500)*dt+Math.sin(t*1.300)*.006;ang+=av*dt;sign.style.transform=`rotate(${(ang*7).toFixed(2)}deg)`}});
});

/* ------------------------------------------------ 13. rate it in chillies; the Google link is the same whatever you tap */
safe('mirch',()=>{
  const b=$$('.mi-r button'),t=$('.mi-t'),s=$('.mi-g select'),a=$('.mi-g a'),L=['Feeka tha? Hamein zaroor batao.','Theek thaak. Agli baar aur badhiya.','Achha tha! Shukriya.','Waah, mazedaar!','Aag laga di!'];
  b.forEach((x,i)=>x.addEventListener('click',()=>{b.forEach((y,k)=>{y.classList.toggle('on',k<=i);y.setAttribute('aria-pressed',k===i);if(motion&&k<=i)y.animate([{transform:'none'},{transform:'translateY(-14px) rotate(-14deg)',offset:.4},{transform:'none'}],{duration:380,delay:k*60,easing:'ease-out'})});t.textContent=L[i];sfx(i>3?'sizzle':'tick')}));
  s.addEventListener('change',()=>{a.href='https://search.google.com/local/writereview?placeid='+s.value});
});

/* ------------------------------------------------ 8. khana + gana: a radio that plays tunes made on the spot */
safe('gana',()=>{
  const sec=$('.gana'),tune=$('.tune',sec),nd=$('.needle',sec),btn=$$('.stns button',sec),notes=$('.notes',sec),rings=$$('.rings i',sec),dl=$('.dl',sec),dr=$('.dr',sec),capt=$('.lead',sec);
  const F=[92.7,98.3,104.8],BPM=[102,80,118];let f=88,st=-1,bus=null,air=null,next=0,step_=0,t0=0,tm=null,lastB=-1,tw=null;
  const hz=n=>440*Math.pow(2,(n-69)/12);
  function pluck(n,at,len,v){const t=at,o=ac.createOscillator(),b=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.value=hz(n);b.type='bandpass';b.frequency.setValueAtTime(2600,t);b.frequency.exponentialRampToValueAtTime(900,t+len);b.Q.value=1.6;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(b);b.connect(g);g.connect(bus);o.start(t);o.stop(t+len+.02)}
  function sing(n,at,len,v){const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain(),o2=ac.createOscillator(),g2=ac.createGain();o.type='sine';o2.type='triangle';o.frequency.setValueAtTime(hz(n)*.985,at);o.frequency.linearRampToValueAtTime(hz(n),at+.07);o2.frequency.value=hz(n)*2;g2.gain.value=.10;l.frequency.value=5.2;lg.gain.setValueAtTime(0,at);lg.gain.linearRampToValueAtTime(hz(n)*.009,at+.35);l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.06);g.gain.setValueAtTime(v,at+len-.12);g.gain.linearRampToValueAtTime(0,at+len);o.connect(g);o2.connect(g2);g2.connect(g);g.connect(bus);[o,l,o2].forEach(x=>{x.start(at);x.stop(at+len+.02)});hissAt(at,.12,2400,.02)}
  function hissAt(at,len,fr,v,type='bandpass',q=1){hiss(Math.max(0,at-ac.currentTime),len,type,fr,fr,q,v,bus)}
  const T=(ty,a,b,at,len,v)=>tone(ty,a,b,Math.max(0,at-ac.currentTime),len,v,bus);
  const dha=(at,v=1)=>{T('sine',165,58,at,.26,.85*v);T('triangle',92,56,at,.12,.3*v);hissAt(at,.03,1200,.25*v)},na=(at,v=1)=>{T('triangle',760,520,at,.05,.32*v);hissAt(at,.045,3300,.42*v,'bandpass',1.700)},chim=(at,v=1)=>hissAt(at,.05,8200,.11*v,'highpass',.7),clap=(at,v=1)=>{[0,.011,.021].forEach(d=>hissAt(at+d,.09,1500,.26*v,'bandpass',1.3))};
  const horn=(root,at,len,v)=>{[0,4,7].forEach(k=>{const o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(hz(root+k)*.975,at);o.frequency.linearRampToValueAtTime(hz(root+k),at+.035);b.type='peaking';b.frequency.value=1150;b.gain.value=9;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.014);g.gain.setValueAtTime(v,at+len-.03);g.gain.linearRampToValueAtTime(0,at+len);o.connect(b);b.connect(g);g.connect(bus);o.start(at);o.stop(at+len+.02)})};
  /* 16 steps to a bar */
  const TUMBI=[[72,0,72,69,72,0,67,0,69,0,69,67,69,0,72,0],[74,0,74,72,69,0,72,0,67,0,69,72,69,0,67,0],[72,72,0,69,72,72,0,69,67,0,67,69,72,0,0,0],[76,0,74,72,74,0,72,69,72,0,69,67,69,0,0,0]],RAAT=[[69,4,72,2,74,2,76,8],[79,4,76,4,74,8],[72,3,74,1,72,2,69,2,67,8],[69,6,0,2,64,4,67,4]],CH=[[45,60,64,67],[41,57,60,64],[48,60,64,67],[43,59,62,67]],HRN=[[0,0,2],[3,0,1],[4,0,2],[7,5,2],[10,7,4]],HR2=[[0,7,2],[3,5,1],[4,7,2],[7,3,2],[10,0,4]];
  const PLAY=[(s,bar,at,d)=>{const sw=s%2?d*.16:0,a=at+sw;[1,0,0,.5,0,0,.9,0,0,0,1,0,.6,0,0,0][s]&&dha(a,[1,0,0,.5,0,0,.9,0,0,0,1,0,.6,0,0,0][s]);const n=[.6,0,.5,.9,0,.4,.9,.4,.7,0,.5,.9,0,.4,.9,.5][s];n&&na(a,n);if(s%4===2)chim(a,1.200);else if(s%2===0)chim(a,.5);if(s===4||s===12)clap(a,.9);if(bar%4===3&&s>=12)na(a+d/2,.7);const m=TUMBI[bar%4][s];if(m&&bar%8>0)pluck(m,a,.19,.30)},
    (s,bar,at,d)=>{const c=CH[bar%4];if(s===0){c.forEach((n,i)=>{const o=ac.createOscillator(),b=ac.createBiquadFilter(),g=ac.createGain(),L=d*16;o.type=i?'triangle':'sine';o.frequency.value=hz(n);o.detune.value=i*3-4;b.type='lowpass';b.frequency.value=900;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(i?.06:.13,at+.5);g.gain.setValueAtTime(i?.06:.13,at+L-.4);g.gain.linearRampToValueAtTime(0,at+L+.1);o.connect(b);b.connect(g);g.connect(bus);o.start(at);o.stop(at+L+.15)})}if([0,7,10].includes(s))dha(at,.42);if([4,12].includes(s))na(at,.34);if(s%2===0)chim(at,s%4===2?.7:.3);if(s===0){let p=0;const ph=RAAT[(bar>>1)%4];if(bar%2===0){let x=0;for(let i=0;i<ph.length;i+=2){if(ph[i])sing(ph[i],at+x*d,ph[i+1]*d*.96,.19);x+=ph[i+1]}}}},
    (s,bar,at,d)=>{if(s%4===0){T('sine',150,46,at,.18,.8);hissAt(at,.02,2000,.2)}if(s%4===2)chim(at,1.500);if(s===4||s===12)clap(at,.7);if(s%2===1)chim(at,.35);const R=60+[0,0,5,7][(bar>>1)%4];if(s===0)(bar%2?HR2:HRN).forEach(([p,n,l])=>horn(R+n,at+p*d,l*d*.92,.075))}];
  function sched(){if(!ac||st<0)return;const d=60/BPM[st]/4;while(next<ac.currentTime+.16){PLAY[st](step_%16,Math.floor(step_/16),next,d);next+=d;step_++}}
  function mk(){if(!audio())return false;if(!bus){bus=ac.createGain();bus.gain.value=0;bus.connect(master);const s=ac.createBufferSource(),b=ac.createBiquadFilter();air=ac.createGain();air.gain.value=0;s.buffer=nb;s.loop=true;b.type='bandpass';b.frequency.value=2100;b.Q.value=.5;s.connect(b);b.connect(air);air.connect(master);s.start()}return true}
  function set(x,user){f=clamp(x,88,108);const u=(f-88)/20;tune.style.setProperty('--k',(-130+260*u).toFixed(1)+'deg');nd.setAttribute('transform',`translate(${(u*236).toFixed(1)} 0)`);let k=-1,dist=9;F.forEach((v,i)=>{const d=Math.abs(v-f);if(d<dist){dist=d;k=i}});const on=f>88.2;tune.setAttribute('aria-valuenow',f.toFixed(1));tune.setAttribute('aria-valuetext',on?f.toFixed(1)+(dist<1?' '+$('b',btn[k]).textContent:' static'):'Off');btn.forEach(b=>b.classList.toggle('on',+b.dataset.st===(on?(dist<1?k:-2):-1)));
    if(!on||!sound){if(bus){bus.gain.setTargetAtTime(0,ac.currentTime,.05);air.gain.setTargetAtTime(0,ac.currentTime,.05)}stop();return}if(!user&&!ac)return;if(!mk())return;const near_=clamp(1-dist/1.100);bus.gain.setTargetAtTime(near_>0?1.05*Math.pow(near_,.5):0,ac.currentTime,.04);air.gain.setTargetAtTime((1-near_)*.075,ac.currentTime,.04);
    if(near_>0&&st!==k){st=k;step_=0;next=ac.currentTime+.06;t0=next;clearInterval(tm);tm=setInterval(sched,30);beat.on=true}else if(near_<=0&&st>=0)stop()}
  function stop(){st=-1;clearInterval(tm);beat.on=false;lastB=-1}
  function goF(x){tw&&tw.kill&&tw.kill();if(!motion){set(x,true);return}const o={v:f};mk();tw=gsap.to(o,{v:x,duration:.75,ease:'power2.inOut',onUpdate(){set(o.v,true)}})}
  btn.forEach(b=>b.addEventListener('click',()=>{const k=+b.dataset.st;if(k>=0&&!sound)setSound(true);sfx('tick');goF(k<0?88:F[k])}));
  let da=0,d0=0;const ang=e=>{const r=tune.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI};
  tune.addEventListener('pointerdown',e=>{tw&&tw.kill&&tw.kill();if(!sound)setSound(true);mk();tune.setPointerCapture(e.pointerId);da=ang(e);d0=1});tune.addEventListener('pointermove',e=>{if(!d0)return;let a=ang(e),d=a-da;if(d>180)d-=360;if(d<-180)d+=360;da=a;set(f+d/260*20,true)});['pointerup','pointercancel'].forEach(k=>tune.addEventListener(k,()=>{if(!d0)return;d0=0;const n=F.map(v=>Math.abs(v-f)),i=n.indexOf(Math.min(...n));if(n[i]<1.500)goF(F[i])}));
  tune.addEventListener('keydown',e=>{const d={ArrowRight:.5,ArrowUp:.5,ArrowLeft:-.5,ArrowDown:-.5}[e.key];if(d){e.preventDefault();set(f+d,true)}});
  document.addEventListener('mute',()=>{if(f>88.2)goF(88)});document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():sound&&st>=0&&ac.resume()});
  const BOL=['धा','धिन','ना','ता','तिन'],H2=['पों!','पी पी!'];
  if(motion){setInterval(()=>{if(beat.on&&ac)beat.p=Math.max(0,(ac.currentTime-t0)*BPM[Math.max(st,0)]/60)},15);
    onScreen(sec,t=>{const on=beat.on,p=on?beat.p:t*.45,s=Math.sin(p*Math.PI),b=Math.abs(s),k=on?1:.22;dl.style.transform=`translateY(${(-b*26*k).toFixed(1)}px) rotate(${(s*5*k).toFixed(2)}deg) scale(${(1+b*.03*k).toFixed(3)},${(1-(.5-b)*.05*k).toFixed(3)})`;dr.style.transform=`translateY(${(-b*32*k).toFixed(1)}px) rotate(${(-s*6*k).toFixed(2)}deg) scale(${(1-b*.02*k).toFixed(3)},${(1+(b-.5)*.06*k).toFixed(3)})`;
      const n=Math.floor(p);if(on&&n!==lastB){lastB=n;rings[n%3].animate([{transform:'scale(.35)',opacity:.75},{transform:'scale(1.15)',opacity:0}],{duration:900,easing:'ease-out'});if(n%2===0){const s_=el('span');s_.lang='hi';s_.textContent=pick(st===2?H2:BOL);s_.style.setProperty('--dx',(Math.random()<.5?-1:1)*rnd(narrow()?70:230,narrow()?150:480)+'px');notes.append(s_);setTimeout(()=>s_.remove(),2200)}}})}
  set(88);
});

/* ------------------------------------------------ 10. six dhabas, one dice */
safe('dhabe',()=>{
  const sec=$('.dhabe'),bd=$('.board',sec),tok=$('.tok',sec),d3=$('.d3',sec),note=$('.dh-n',sec),cards=$$('.dc',sec),rows=$$('.dh-l li',sec),stn=$$('.stn',sec),P=DATA.path,S=DATA.stn,DH=DATA.dh;let cur=2,at=S[2],run=0,face=1;
  const put_=(i,hop=0,flip=0)=>{const a=P[Math.floor(i)%52],b=P[Math.ceil(i)%52],u=i-Math.floor(i),x=(lerp(a[0],b[0],u)+.5)/15,y=(lerp(a[1],b[1],u)+.5)/15,w=bd.clientWidth;tok.style.transform=`translate3d(${(x*w).toFixed(1)}px,${(y*w-hop*w*.05).toFixed(1)}px,0) scaleX(${flip?-1:1})`};
  function show(k){cur=k;stn.forEach((s,i)=>s.classList.toggle('on',i===k));cards.forEach((c,i)=>{c.hidden=i!==k;c.classList.remove('in')});void cards[k].offsetWidth;cards[k].classList.add('in');$$('button',sec).forEach(b=>b.dataset.go!==undefined&&b.setAttribute('aria-pressed',+b.dataset.go===k))}
  function drive(k,cb){const id=++run;let to=S[k];const n=(to-at%52+52)%52;if(!motion||!n){at=to;put_(at);show(k);cb&&cb();return}const a=at%52,D=clamp(n*62,420,1900),t0=performance.now();let lh=-1;(function f(t){if(id!==run)return;const u=clamp((t-t0)/D),s=a+n*(u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2),i=Math.floor(s),q=P[i%52],r=P[(i+1)%52];put_(s,Math.sin((s-i)*Math.PI),r[0]<q[0]);if(i!==lh){lh=i;if(i%2)quiet('tick')}at=s%52;if(u<1)requestAnimationFrame(f);else{at=to;put_(at);show(k);quiet('thup');cb&&cb()}})(t0)}
  const OR={1:[0,0],2:[-90,0],3:[0,-90],4:[0,90],5:[90,0],6:[0,180]};let rx=0,ry=0;const pose=(a,b)=>d3.style.transform=`rotateX(-18deg) rotateY(24deg) rotateX(${a}deg) rotateY(${b}deg)`;pose(0,0);
  const LINE=['Ek! Kanak chalo, jahan se sab shuru hua.','Do! Samalkha chalo.','Teen! Murthal chalo.','Char! Rohtak chalo.','Paanch! Karnal chalo.','Chhakka! Gurugram chalo.'];
  function roll(){const n=1+Math.floor(Math.random()*6),[a,b]=OR[n];sfx('dice');note.textContent='';const fin=()=>{note.textContent=LINE[n-1];drive(n-1)};if(!motion){pose(a,b);face=n;fin();return}
    const X=Math.ceil((rx+500)/360)*360+a,Y=Math.ceil((ry+380)/360)*360+b,o={x:rx,y:ry};gsap.to(o,{x:X,y:Y,duration:1.150,ease:'power2.out',onUpdate(){pose(o.x,o.y)},onComplete(){rx=X;ry=Y;fin()}});gsap.fromTo($('.dice',sec),{y:0},{keyframes:{y:[0,-120,0,-46,0,-14,0]},duration:1.150,ease:'none'})}
  $$('[data-roll]').forEach(b=>b.addEventListener('click',roll));
  rows.forEach((r,i)=>$('button',r).addEventListener('click',()=>{sfx('tick');note.textContent='';drive(i);if(narrow())jumpTo($('.dh-c'),-90)}));stn.forEach((s,i)=>s.addEventListener('click',()=>{sfx('tick');drive(i)}));
  const km=(a,b)=>{const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
  function found(me){const d=DH.map(o=>km(me,o)),k=d.indexOf(Math.min(...d)),n=Math.round(d[k]);rows.forEach((r,i)=>$('em',r).textContent=Math.round(d[i])+' km');note.textContent=d[k]<1.500?`Aap toh pahunch gaye! ${DH[k].n} is right here.`:n>450?`Bahut door ho! ${DH[k].n} is the nearest, ${n} km away in a straight line.`:`${DH[k].n} is your nearest, about ${n} km away in a straight line.`;sfx('horn');drive(k)}
  function nearest(e){if(e&&!sec.contains(e.currentTarget))jumpTo(sec,-6);if(!navigator.geolocation){note.textContent='This browser can\u2019t share a location. Pick a dhaba below, or roll the dice.';return}note.textContent='Looking for you...';navigator.geolocation.getCurrentPosition(p=>found({lat:p.coords.latitude,lng:p.coords.longitude}),()=>{note.textContent='Your location isn\u2019t available. Pick a dhaba below, or roll the dice.'},{timeout:9000,maximumAge:3e5})}
  $$('[data-near]').forEach(b=>b.addEventListener('click',nearest));
  put_(at);show(cur);cards[cur].classList.remove('in');near(sec,()=>$$('.dc-p img',sec).forEach(i=>i.loading='eager'),'1400px');addEventListener('resize',()=>put_(at));new ResizeObserver(()=>put_(at)).observe(bd);
  if(motion)onScreen(bd,t=>{const i=$('img',tok);i.style.transform=`rotate(${(Math.sin(t*9)*1.600).toFixed(2)}deg)`});
});

/* ------------------------------------------------ 12. your face on the cover (everything stays on the phone) */
safe('cover',()=>{
  const sec=$('.cover'),cv=$('canvas',sec),c=cv.getContext('2d'),W=1080,Hh=1350,file=$('input[type=file]',sec),nm=$('.nm input',sec),zm=$('.zm input',sec),sv=$('[data-save]',sec),sr=$('[data-share]',sec);let photo=null,ox=0,oy=0,z=1,ready=false;
  const A={u:pic('ustad'),l:pic('layover'),s:pic('scooter')};const wm=$$('.pa-in .wm path').map(p=>new Path2D(p.getAttribute('d')));
  const ink='#17100E',txt=(s,x,y,f,fill,st,al='left')=>{c.font=f;c.textAlign=al;c.lineJoin='round';if(st){c.strokeStyle=ink;c.lineWidth=st;c.strokeText(s,x,y)}c.fillStyle=fill;c.fillText(s,x,y)};
  /* photo -> inked comic print, the same look as the kitchen panels */
  function toon(im){const k=Math.min(1,1100/Math.max(im.width,im.height)),w=Math.round(im.width*k),h=Math.round(im.height*k),mk=f=>{const a=el('canvas');a.width=w;a.height=h;const x=a.getContext('2d',{willReadFrequently:true});if(f)x.filter=f;x.drawImage(im,0,0,w,h);return a};const o=mk('');if(!('filter'in c))return o;
    const s=Math.max(1,w/760),x=o.getContext('2d',{willReadFrequently:true}),B=mk(`blur(${(1.1*s).toFixed(1)}px)`).getContext('2d').getImageData(0,0,w,h),b=B.data,g1=mk(`blur(${(1.3*s).toFixed(1)}px) grayscale(1)`).getContext('2d').getImageData(0,0,w,h).data,g2=mk(`blur(${(2.4*s).toFixed(1)}px) grayscale(1)`).getContext('2d').getImageData(0,0,w,h).data;
    for(let i=0;i<b.length;i+=4){const v=Math.max(b[i],b[i+1],b[i+2])/255||.004,n=clamp((v-.035)/.86),e=Math.pow(n,.64)*9,fl=Math.floor(e),q=(fl+clamp((e-fl-.4)/.2))/9+.03,m=Math.min(q,1)/v,L=(b[i]+b[i+1]+b[i+2])/3,D=g1[i]-.985*g2[i],k_=clamp((-D-.1)/5);for(let j=0;j<3;j++){const t=(L+(b[i+j]-L)*1.300)*m;b[i+j]=t*(1-k_*.9)+20*k_*.9}}x.putImageData(B,0,0);return o}
  function burstStar(x,y,r,n,f){c.beginPath();for(let i=0;i<n*2;i++){const a=i/n*Math.PI-.2,R=i%2?r*.80:r;c.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R)}c.closePath();c.fillStyle=f;c.fill();c.lineWidth=9;c.strokeStyle=ink;c.stroke()}
  function draw(){c.setTransform(1,0,0,1,0,0);c.fillStyle='#FFD400';c.fillRect(0,0,W,Hh);c.fillStyle='#FF9A3D';for(let i=0;i<30;i+=2){c.beginPath();c.moveTo(W/2,Hh*.62);c.arc(W/2,Hh*.62,1500,i/30*TAU,(i+1)/30*TAU);c.fill()}
    c.fillStyle='#ED1C24';for(let r=0;r<34;r++){const R=10.500*(1-r/34);for(let i=0;i<46;i++){c.beginPath();c.arc(i*24+(r%2)*12,Hh-r*13,R,0,TAU);c.fill()}}
    if(photo){const s=Math.max(W/photo.width,Hh/photo.height)*z,w=photo.width*s,h=photo.height*s;ox=clamp(ox,-(w-W)/2,(w-W)/2);oy=clamp(oy,-(h-Hh)/2,(h-Hh)/2);c.drawImage(photo,(W-w)/2+ox,(Hh-h)/2+oy,w,h);const g=c.createLinearGradient(0,0,0,300);g.addColorStop(0,'#17100E99');g.addColorStop(1,'#17100E00');c.fillStyle=g;c.fillRect(0,0,W,300);const g3=c.createLinearGradient(0,880,0,Hh);g3.addColorStop(0,'#17100E00');g3.addColorStop(1,'#17100Eb8');c.fillStyle=g3;c.fillRect(0,880,W,470)}
    else if(A.u.naturalWidth){const w=940,h=w*1313/1416;c.drawImage(A.u,120,Hh-h-150,w,h)}
    /* masthead */
    c.save();c.translate(60,62);const k=700/1130;c.scale(k,k);c.translate(0,-31);c.lineJoin='round';c.strokeStyle=ink;c.lineWidth=40;wm.forEach(p=>c.stroke(p));c.strokeStyle='#fff';c.lineWidth=18;wm.forEach(p=>c.stroke(p));c.fillStyle='#ED1C24';wm.forEach(p=>c.fill(p));c.restore();
    c.save();c.translate(62,258);c.rotate(-.02);c.fillStyle=ink;c.fillRect(0,-46,470,64);txt('DHABA COMICS',20,1,'400 50px Alfa','#FFD400');c.restore();
    burstStar(910,170,140,15,'#ED1C24');c.save();c.translate(910,170);c.rotate(.12);txt('Price',0,-24,'800 34px Anek','#fff',0,'center');txt('1 honk',0,36,'400 62px Modak','#FFD400',12,'center');c.restore();
    /* name + title */
    if(A.l.naturalWidth){c.save();c.translate(44,Hh-300);c.rotate(-.03);if(photo){c.fillStyle='#fff';c.strokeStyle=ink;c.lineWidth=8;c.beginPath();c.roundRect(-14,-16,590,250,26);c.fill();c.stroke()}c.drawImage(A.l,0,0,560,220);c.restore()}
    const n=(nm.value.trim()||'aap khud');c.save();c.translate(W-52,Hh-76);c.rotate(-.03);txt('starring',0,-108,'800 38px Anek',photo?'#fff':ink,0,'right');let fs=112;do{c.font=`400 ${fs}px Modak`;fs-=6}while(c.measureText(n).width>440&&fs>44);txt(n,0,0,`400 ${fs}px Modak`,'#fff',fs*.19,'right');c.restore();
    /* bubble */
    c.save();c.translate(56,344);c.scale(.8,.8);c.rotate(-.03);c.fillStyle='#fff';c.strokeStyle=ink;c.lineWidth=9;c.beginPath();c.moveTo(40,0);c.lineTo(330,0);c.quadraticCurveTo(372,0,372,44);c.lineTo(372,92);c.quadraticCurveTo(372,136,328,136);c.lineTo(250,136);c.lineTo(306,206);c.lineTo(176,136);c.lineTo(44,136);c.quadraticCurveTo(0,136,0,92);c.lineTo(0,44);c.quadraticCurveTo(0,0,40,0);c.closePath();c.fill();c.stroke();txt('Bhookh lagi!',186,86,'800 54px Anek',ink,0,'center');c.restore();
    c.lineWidth=26;c.strokeStyle=ink;c.strokeRect(0,0,W,Hh);c.lineWidth=8;c.strokeStyle='#fff';c.strokeRect(20,20,W-40,Hh-40)}
  near(sec,()=>{Promise.all([...Object.values(A).map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})),...(document.fonts?['400 50px Alfa','400 50px Modak','800 40px Anek'].map(f=>document.fonts.load(f)):[])]).then(()=>{ready=true;draw()})});
  file.addEventListener('change',()=>{const f=file.files[0];if(!f)return;const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);photo=toon(i);zm.closest('label').hidden=false;ox=oy=0;z=1;zm.value=1;draw();sfx('ding');if(motion)$('.cv-w',sec).animate([{transform:'scale(.8) rotate(-8deg)'},{transform:'scale(1.05) rotate(2deg)',offset:.6},{transform:'none'}],{duration:520,easing:'ease-out'})};i.onerror=()=>{URL.revokeObjectURL(u)};i.src=u;file.value=''});
  nm.addEventListener('input',()=>ready&&draw());zm.addEventListener('input',()=>{z=+zm.value;photo&&draw()});
  let d=null;cv.addEventListener('pointerdown',e=>{if(!photo)return;d=[e.clientX,e.clientY,ox,oy];cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(!d)return;const k=W/cv.clientWidth;ox=d[2]+(e.clientX-d[0])*k;oy=d[3]+(e.clientY-d[1])*k;draw()});['pointerup','pointercancel'].forEach(k=>cv.addEventListener(k,()=>d=null));
  const blob=()=>new Promise(r=>cv.toBlob(r,'image/jpeg',.93));sv.addEventListener('click',async()=>{const b=await blob(),a=el('a');a.href=URL.createObjectURL(b);a.download='mannat-dhaba-cover.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);sfx('ding')});
  try{if(navigator.canShare&&navigator.canShare({files:[new File([new Blob(['x'],{type:'image/jpeg'})],'a.jpg',{type:'image/jpeg'})]})){sr.hidden=false;sr.addEventListener('click',async()=>{try{await navigator.share({files:[new File([await blob()],'mannat-dhaba-cover.jpg',{type:'image/jpeg'})]})}catch(e){}})}}catch(e){}
});

/* ------------------------------------------------ the end: a heap of food you can throw about */
safe('pile',()=>{
  const box_=$('.pile'),im=$$('img',box_);if(!motion||!im.length)return;let W=1,Hh=1,B=[],go=false,held=null;
  const size=()=>{W=box_.clientWidth;Hh=box_.clientHeight;const u=clamp(W*.128,92,190);im.forEach((e,i)=>{const n=e.src.match(/d-(\w+)/)[1],k={parantha:1.250,thali:1.300,roti:1.150,gulab:.62,chai:1,halwa:.86,kulcha:1.050}[n]||1,d=u*k,ar=e.height&&+e.getAttribute('height')/+e.getAttribute('width');e.style.setProperty('--d',d+'px');const b=B[i]||(B[i]={e,x:rnd(.1,.9)*W,y:-200-i*130,vx:rnd(-80,80),vy:0,a:rnd(-3,3),w:rnd(-2,2)});b.w2=d/2;b.h2=d*ar/2;b.r=Math.max(b.h2,b.w2*.72)*.95})};
  size();addEventListener('resize',size);const Hc=()=>box_.getBoundingClientRect();
  im.forEach((e,i)=>{e.draggable=false;e.addEventListener('pointerdown',v=>{const b=B[i];held={b,x:v.clientX,y:v.clientY,vx:0,vy:0,t:performance.now()};e.setPointerCapture(v.pointerId);v.pointerType==='mouse'&&v.preventDefault();b.vy-=260;b.w+=rnd(-5,5);sfx('pop')});e.addEventListener('pointermove',v=>{if(!held||held.b!==B[i])return;const n=performance.now(),dt=Math.max(8,n-held.t)/1000;held.vx=(v.clientX-held.x)/dt;held.vy=(v.clientY-held.y)/dt;held.x=v.clientX;held.y=v.clientY;held.t=n;held.m=true});['pointerup','pointercancel'].forEach(k=>e.addEventListener(k,()=>{if(held&&held.m){held.b.vx=clamp(held.vx,-1600,1600);held.b.vy=clamp(held.vy,-1800,1200)}held=null}))});
  onScreen(box_,(t,dt)=>{if(!go){go=true;size()}const n=3,h=dt/n;for(let s=0;s<n;s++){for(const b of B){if(held&&held.b===b&&held.m){const r=Hc(),tx=held.x-r.left,ty=held.y-r.top;b.vx=(tx-b.x)*18;b.vy=(ty-b.y)*18}else b.vy+=1900*h;b.x+=b.vx*h;b.y+=b.vy*h;b.a+=b.w*h;const f=Hh-b.r*.86;if(b.y>f){b.y=f;if(b.vy>140)quiet('tick');b.vy*=-.26;b.vx*=.985;b.w+=(b.vx/b.r-b.w)*.12}if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.4}if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx)*.4}b.w*=.994}
      for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j],dx=b.x-a.x,dy=b.y-a.y,R=a.r+b.r,d2=dx*dx+dy*dy;if(d2>=R*R||d2<.01)continue;const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,o=(R-d)*.5;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;const v=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(v<0){const J=-v*.62;a.vx-=nx*J;a.vy-=ny*J;b.vx+=nx*J;b.vy+=ny*J;const tv=(b.vx-a.vx)*-ny+(b.vy-a.vy)*nx;a.w+=tv/a.r*.10;b.w+=tv/b.r*.10}}}
    for(const b of B)b.e.style.transform=`translate3d(${(b.x-b.w2).toFixed(1)}px,${(b.y-b.h2).toFixed(1)}px,0) rotate(${b.a.toFixed(3)}rad)`},{margin:'0px'});
});

/* ------------------------------------------------ header, tummy meter, reveals, start */
safe('head',()=>{
  const top=$('.top'),pet=$('.pet'),pt=$('.pet-t'),tabs=$$('.tabs a'),secs=tabs.map(a=>$(a.hash)),W=[[0,'Bhookha'],[.09,'Sungh raha hai'],[.22,'Do nivale'],[.4,'Aadha pet'],[.6,'Bas, ek aur'],[.8,'Almost full'],[.965,'Burp!']];let py=0,lw='';
  const on=()=>{const y=scrollY,m=H.scrollHeight-innerHeight,f=clamp(y/m);pet.style.setProperty('--pet',f.toFixed(3));let w=W[0][1];for(const k of W)if(f>=k[0])w=k[1];if(w!==lw){lw=w;pt.textContent=w;if(motion)pt.animate([{transform:'scale(.6)'},{transform:'scale(1.15)'},{transform:'none'}],320)}
    if(Math.abs(y-py)>8){top.classList.toggle('up',y>py&&y>vh*.9&&!top.contains(document.activeElement));py=y}let h=null;secs.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<vh*.45)h=i});tabs.forEach((a,i)=>a.classList.toggle('here',i===h))};
  addEventListener('scroll',on,{passive:true});on();top.addEventListener('focusin',()=>top.classList.remove('up'));
  $$('.mot,[data-mot]').forEach(b=>b.addEventListener('click',()=>{put(LS,'mannat-dhaba-motion',motion?'off':'on');put(SS,'md-y',String(scrollY/(H.scrollHeight-innerHeight)));const u=new URL(location.href);u.searchParams.delete('motion');u.hash='';history.replaceState(null,'',u);location.reload()}));$('[data-snd]').addEventListener('click',()=>sb[0].click());
  const back=get(SS,'md-y');if(back){put(SS,'md-y',null);addEventListener('load',()=>setTimeout(()=>scrollTo(0,back*(H.scrollHeight-innerHeight)),60))}
  let rs;addEventListener('resize',()=>{vw=innerWidth;vh=innerHeight;clearTimeout(rs);rs=setTimeout(on,150)});
});
safe('reveal',()=>{
  if(!motion)return;const pz=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('off',!e.isIntersecting)),{rootMargin:'12% 0px'});$$('main>.panel,main>section:not(.panel):not(.hero)>*,.stage,.tail-f').forEach(e=>pz.observe(e));const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.16,rootMargin:'0px 0px -6% 0px'});
  $$('main>.panel,.menu-h,.sah,.sah-h,.kp,.ka,.sawaal>.panel,.tail-f').forEach(e=>{e.classList.add('rv');io.observe(e)});
  $$('.ribbon').forEach((r,i)=>{const tp=$('textPath',r);onScreen(r,t=>{const b=r.getBoundingClientRect();tp.setAttribute('startOffset',((b.top*(i?-.55:.55)-900)+(i?1:-1)*(t*46%590)).toFixed(1))})});
});
/* anchors: smooth, and they land with the header out of the way */
const jumpTo=(e,o)=>{if(!e)return;if(lenis)lenis.scrollTo(e,{offset:o||-10,duration:1.1});else e.scrollIntoView({behavior:motion?'smooth':'auto',block:'start'})};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||a.hash.length<2)return;const t=$(a.hash);if(!t)return;e.preventDefault();a.blur();jumpTo(a.hash==='#top'?document.body:t);history.replaceState(null,'',a.hash==='#top'?location.pathname+location.search:a.hash)});
if(motion&&!coarse&&window.Lenis){lenis=new Lenis({lerp:.11,smoothWheel:true});document.addEventListener('wheel',()=>{},{passive:true})}
/* once the page is up, fetch the later pictures quietly so nothing arrives blank (not on data saver) */
addEventListener('load',()=>{const c=navigator.connection;if(c&&(c.saveData||/2g/.test(c.effectiveType||'')))return;const q=$$('img[loading=lazy]');let i=0;const n=()=>{const e=q[i++];if(!e)return;e.loading='eager';(e.decode?e.decode():Promise.resolve()).catch(()=>{}).then(()=>setTimeout(n,25))};setTimeout(()=>{n();n()},1600)});
H.classList.add('go');requestAnimationFrame(frame);

})();
