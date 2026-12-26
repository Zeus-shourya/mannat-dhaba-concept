/* Mannat Dhaba */
(function(){
'use strict';
const H=document.documentElement,$=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(v,a=0,b=1)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const moving=()=>H.classList.contains('motion'),DATA=JSON.parse($('#data').textContent);
H.classList.add('go');

/* one small engine: tells each section how far it has been scrolled, softly, and only while it is on screen */
const SC=[];let vh=innerHeight,vw=H.clientWidth,raf=0,last=0;
function scrub(el,fn,mode='pin',soft=.17){const s={el,fn,mode,soft,p:-1,on:false};SC.push(s);return s}
function measure(){vh=innerHeight;vw=H.clientWidth;for(const s of SC){const r=s.el.getBoundingClientRect();s.top=r.top+scrollY;s.h=r.height;const st=s.el.querySelector(':scope>.stage');s.sh=st?st.offsetHeight:vh;if(s.fit)s.fit()}}
const aim=s=>s.mode==='pin'?clamp((scrollY-s.top)/Math.max(1,s.h-s.sh)):clamp((scrollY+vh-s.top)/(vh+s.h));
function tick(t){raf=0;if(!moving())return;const k=Math.min(3,(t-last)/16.7||1);last=t;let more=false;const y=scrollY;
  for(const s of SC){const seen=y+vh>s.top-60&&y<s.top+s.h+60;
    if(!seen){if(s.on){s.on=false;s.p=aim(s);s.fn(s.p,s)}continue}
    const g=aim(s);s.p=s.p<0||!s.on?g:Math.abs(g-s.p)<.0003?g:lerp(s.p,g,1-Math.pow(1-s.soft,k));s.on=true;s.fn(s.p,s);if(s.p!==g)more=true}
  if(more)kick()}
function kick(){if(!raf){raf=requestAnimationFrame(tick)}}
addEventListener('scroll',kick,{passive:true});
let rz=0,ow=0,oh=0;function resized(){clearTimeout(rz);rz=setTimeout(()=>{const w=H.clientWidth,h=innerHeight;if(w===ow&&Math.abs(h-oh)<130)return;ow=w;oh=h;measure();for(const s of SC)if(moving())s.fn(aim(s),s)},120)}
addEventListener('resize',resized);addEventListener('load',()=>{ow=0;resized()});
function seen(els,fn,margin='0px 0px -12% 0px',once=true){const io=new IntersectionObserver(L=>L.forEach(e=>{if(once){if(e.isIntersecting){io.unobserve(e.target);fn(e.target,true)}}else fn(e.target,e.isIntersecting)}),{rootMargin:margin});[].concat(els).forEach(e=>e&&io.observe(e))}

/* top bar and the page list */
const bar=$('.bar'),bur=$('.burger'),sheet=$('#sheet');let ly=0;
function barState(){const y=scrollY,lim=$('#favourites').offsetTop-90;bar.classList.toggle('solid',y>lim);if(Math.abs(y-ly)>7){bar.classList.toggle('away',y>ly&&y>vh*.7&&sheet.hidden);ly=y}}
addEventListener('scroll',barState,{passive:true});
function list(open){sheet.hidden=!open;bur.setAttribute('aria-expanded',open);document.body.style.overflow=open?'hidden':'';if(open)bar.classList.remove('away')}
bur.addEventListener('click',()=>list(sheet.hidden));sheet.addEventListener('click',e=>{if(e.target.closest('a'))list(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.hidden){list(false);bur.focus()}});
{const L=$$('.links a'),S=L.map(a=>$(a.hash));seen(S,(s,on)=>{if(on)L.forEach((a,i)=>a.toggleAttribute('aria-current',S[i]===s))},'-45% 0px -50% 0px',false)}

/* pause and play */
$('.mot').addEventListener('click',()=>{const on=!moving();try{localStorage.setItem('mannat-dhaba-light',on?'on':'off')}catch(e){}const u=new URL(location.href);u.searchParams.delete('motion');u.hash='';if(u.href===location.href)location.reload();else location.replace(u)});

/* headings switch on, the rest rises gently */
if(moving()){
  const hs=$$('main h2').filter(h=>!h.closest('.shot,.come,.th-head,.end'));hs.forEach(h=>h.classList.add('sw'));seen(hs,h=>h.classList.add('on'),'0px 0px -18% 0px');
  const up=$$('.me-top p,.find,.cats,.six header p,.six header .btn,.st-t>p,.has li,.so-t p,.then,.nums div,.crew,.crew-t p,.book figure,.book>p,.qs details,.film');up.forEach(e=>{const s=[...e.parentElement.children].filter(x=>up.includes(x));e.style.setProperty('--d',Math.min(5,s.indexOf(e)));e.classList.add('up')});seen(up,e=>e.classList.add('on'),'0px 0px -8% 0px')}

/* clips load and play only when they are near */
seen($$('video[data-src]'),(v,on)=>{if(on){if(!v.src){v.src=v.dataset.src;v.addEventListener('ended',()=>{v.currentTime=0;v.play().catch(()=>{})})}if(moving())v.play().catch(()=>{})}else if(v.src)v.pause()},'160px 0px 160px 0px',false);

/* the sign comes on, then you walk in under the awning */
{const op=$('#top'),st=$('.stage',op),fr=$('#front'),ins=$('#inside'),im=$('img',ins),hello=$('.hello',op),come=$('.come',op),now=$('.now',op),sky=$('.sky',op);
const D={x0:.4180,x1:.5150,y0:.7080,y1:.8640},cx0=(D.x0+D.x1)/2,cy0=(D.y0+D.y1)/2;let G=null;
const s=scrub(op,p=>{if(!G)return;const z=ss(p,.02,.62),S=1+3.500*z*z,q=ss(p,.36,.62),a=ss(p,.09,.24);
  const cx=lerp(G.fx,G.w/2,z),cy=lerp(G.fy,G.h/2,z);
  fr.style.transform=`translate(${(cx-G.fx).toFixed(1)}px,${(cy-G.fy).toFixed(1)}px) scale(${S.toFixed(4)})`;
  fr.style.visibility=q>=1?'hidden':'visible';sky.style.transform=`translateY(${(-z*G.h*.22).toFixed(1)}px)`;
  const o=1-ss(p,.02,.15);hello.style.opacity=now.style.opacity=o;hello.style.transform=`translateY(${(-70*(1-o)).toFixed(1)}px)`;hello.style.visibility=o?'visible':'hidden';if(p>.001)op.classList.add('moved');
  ins.style.visibility=a?'visible':'hidden';ins.style.opacity=a;
  const l=lerp(cx-G.pw*S/2,0,q),r=lerp(cx+G.pw*S/2,G.w,q),t=lerp(cy-G.ph*S/2,0,q),b=lerp(cy+G.ph*S/2,G.h,q);
  const L=Math.max(0,l),Q=Math.max(0,G.w-r),R=(G.w-L-Q)/2*(1-ss(q,.50,1));ins.style.clipPath=q<1?`inset(${Math.max(0,t).toFixed(1)}px ${Q.toFixed(1)}px ${Math.max(0,G.h-b).toFixed(1)}px ${L.toFixed(1)}px round ${R.toFixed(1)}px ${R.toFixed(1)}px 0 0)`:'none';
  const hs=lerp(.5,1,ss(p,.04,.64))*(1+.05*ss(p,.62,1)),pan=lerp(.30,.70,ss(p,.50,1));
  const ix=lerp(cx-G.cw*hs/2,-(G.cw*hs-G.w)*(G.cw>G.w*1.02?pan:.5),q),iy=lerp(cy-G.ch*hs*.56,-(G.ch*hs-G.h)*.5,q);
  im.style.transform=`translate(${ix.toFixed(1)}px,${iy.toFixed(1)}px) scale(${hs.toFixed(4)})`;
  const c=ss(p,.66,.80);come.style.opacity=c;come.style.transform=`translateY(${(34*(1-c)).toFixed(1)}px)`});
s.fit=()=>{if(!moving())return;const w=st.clientWidth,h=st.clientHeight,l=fr.offsetLeft,t=fr.offsetTop,fw=fr.offsetWidth,fh=fr.offsetHeight,ar=1921/937,cw=Math.max(w,h*ar),ch=cw/ar;
  im.style.width=cw+'px';im.style.height=ch+'px';fr.style.transformOrigin=`${cx0*100}% ${cy0*100}%`;G={w,h,cw,ch,fx:l+fw*cx0,fy:t+fh*cy0,pw:fw*(D.x1-D.x0),ph:fh*(D.y1-D.y0)}};
const lit=()=>st.classList.add('lit'),F=$$('.f-off img,.f-in img',fr);if(moving())Promise.race([Promise.all(F.map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,2600))]).then(lit);
const ck=$('#clock'),late=$('#late'),set=()=>{const d=new Date(),h=d.getHours(),m=String(d.getMinutes()).padStart(2,'0'),t=`${h%12||12}:${m} ${h<12?'am':'pm'}`;ck.textContent=', '+t;late.textContent=`It’s ${t} where you are, and all six are open.`};set();setInterval(set,20000)}

/* four real photographs; each next one rises as a doorway */
{const kt=$('#kitchen'),SH=$$('.shot',kt),PC=SH.map(s=>$('picture',s)),TX=SH.map(s=>$('figcaption',s)),TK=$$('.ticks i',kt),cv=$('.embers',kt),c=cv.getContext('2d'),n=SH.length;let pos=0,run=0,cw=0,ch=0;
const s=scrub(kt,p=>{const v=pos=p*(n-.35);
  SH.forEach((el,i)=>{const q=i?ss(v,i-.46,i+.02):1,nx=i<n-1?ss(v,i+.54,i+1.02):0,on=q>0&&nx<1;el.style.visibility=on?'visible':'hidden';if(!on)return;
    if(i){el.style.setProperty('--g',ss(q,.35,1).toFixed(3));const x=(1-q)*32,r=vw*(1-x/50)/2*(1-ss(q,.55,1));el.style.clipPath=q<1?`inset(${((1-q)*100).toFixed(2)}% ${x.toFixed(2)}% 0 ${x.toFixed(2)}% round ${r.toFixed(0)}px ${r.toFixed(0)}px 0 0)`:'none'}
    PC[i].style.transform=`scale(${(1.1-.09*q+.05*clamp(v-i)).toFixed(4)})`;const a=i?ss(v,i-.12,i+.12):1;TX[i].style.opacity=a;TX[i].style.transform=`translateY(${(30*(1-a)).toFixed(1)}px)`});
  const k=clamp(Math.round(v-.02),0,n-1);TK.forEach((t,i)=>t.classList.toggle('on',i<=k))});
s.fit=()=>{const d=Math.min(1.500,devicePixelRatio||1)*.75;cw=cv.width=Math.round(cv.offsetWidth*d);ch=cv.height=Math.round(cv.offsetHeight*d)};
const R=Math.random,E=Array.from({length:54},()=>({y:2})),P=Array.from({length:9},(_,i)=>({t:i/9}));
const puff=document.createElement('canvas');puff.width=puff.height=128;{const g=puff.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,244,228,.55)');r.addColorStop(.5,'rgba(255,240,220,.17)');r.addColorStop(1,'rgba(255,240,220,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}
function draw(){if(!run)return;c.clearRect(0,0,cw,ch);const f=1-ss(pos,.62,1.150),w=ss(pos,1.650,2.050)*(1-ss(pos,2.420,2.800)),k=ch/800;
  if(f>.01){c.globalCompositeOperation='lighter';for(const e of E){if(e.y>1||e.l<=0){e.x=R()*.46-.02;e.y=.70+R()*.34;if(e.l===undefined)e.y-=R()*.6;e.vx=(R()-.3)*.0011;e.vy=-.0014-R()*.0034;e.l=1;e.d=.004+R()*.008;e.r=(.7+R()*1.900)*k;e.h=20+R()*24;e.y=Math.min(e.y,.99)}
    e.x+=e.vx+Math.sin(e.y*26+e.h)*.0006;e.y+=e.vy;e.l-=e.d;const a=Math.max(0,e.l)*f;c.fillStyle=`hsla(${e.h},100%,${58+22*e.l}%,${a*.9})`;c.beginPath();c.arc(e.x*cw,e.y*ch,e.r,0,7);c.fill();c.fillStyle=`hsla(${e.h},100%,55%,${a*.16})`;c.beginPath();c.arc(e.x*cw,e.y*ch,e.r*4.500,0,7);c.fill()}}
  if(w>.01){c.globalCompositeOperation='screen';const up=cw/ch<.9,gx=up?.40:.225,gy=up?.60:.86;for(const o of P){o.t+=.0032;if(o.t>1){o.t-=1;o.s=R()}const z=(60+o.t*190)*k,x=(gx+Math.sin(o.t*5+(o.s||0)*6)*.014)*cw,y=(gy-o.t*.36)*ch;c.globalAlpha=w*Math.sin(o.t*3.140)*.34;c.drawImage(puff,x-z/2,y-z/2,z,z)}c.globalAlpha=1}
  requestAnimationFrame(draw)}
seen(kt,(e,on)=>{on=on&&moving();if(on&&!run){run=1;draw()}else if(!on)run=0},'0px',false)}

/* the plate turns; whatever reaches the pointer lights up in the list */
{const th=$('#thali'),im=$('.turn img',th),ul=$('.th-list',th),LI=$$('li',ul),pin=$('.pin',th),pl=$('.th-plate',th),n=LI.length;
const A=LI.map(li=>{const d=$('button',li).dataset;return{a:d.a===''?null:+d.a,p:d.a===''?.5:(1-d.r*.931)/2}});let rot=[],row=86,up=false,act=-1,gap=[];
const s=scrub(th,p=>{const v=clamp(p*(n-.55)),x=p*(n-.55),i=Math.min(n-1,Math.floor(x)),f=i<n-1?ss(x-i,.42,1):0,r=lerp(rot[i],rot[Math.min(n-1,i+1)],f),k=f>.6?i+1:i;
  im.style.transform=`rotate(${r.toFixed(2)}deg)`;pl.style.transform=`scale(${lerp(.84,1,ss(p,0,.05)).toFixed(4)})`;
  if(!up)ul.style.transform=`translateY(${(-(i+f)*row-26).toFixed(1)}px)`;
  pl.style.setProperty('--pin',lerp(A[i].p,A[Math.min(n-1,i+1)].p,f).toFixed(4));pin.style.opacity=(1-Math.sin(f*Math.PI)*.75).toFixed(3);
  if(!up){pl.style.setProperty('--gap',lerp(gap[i],gap[Math.min(n-1,i+1)],f).toFixed(1)+'px');LI.forEach((l,j)=>{const d=j-i-f,o=d<0?clamp(1+d*.8):d<1?1-.68*d:clamp(.32-.11*(d-1));l.style.opacity=o.toFixed(3);l.style.visibility=o<.02?'hidden':'visible'})}
  if(k!==act){act=k;LI.forEach((l,j)=>l.classList.toggle('on',j===k))}},'pin',.14);
s.fit=()=>{up=matchMedia('(max-aspect-ratio:9/10)').matches;row=LI[0].offsetHeight;const to=up?90:180;let b=-1e9;rot=A.map(o=>{if(o.a===null)return null;let r=to-o.a;while(r<b)r+=360;b=r;return r});if(up)rot=rot.map(r=>r===null?r:r);rot[0]=rot[1]-34;if(up){ul.style.transform='';LI.forEach(l=>l.style.opacity=l.style.visibility='')}else{const x=pl.offsetLeft;gap=LI.map(l=>{const b=$('button',l),r=document.createRange();r.selectNodeContents(b);return Math.max(24,x-(b.getBoundingClientRect().left+r.getBoundingClientRect().width)-26)})}};
LI.forEach((li,i)=>$('button',li).addEventListener('click',()=>{if(moving())scrollTo({top:s.top+(s.h-s.sh)*((i+.16)/(n-.55)),behavior:'smooth'})}))}

/* the big plates lie on top of one another */
{const sec=$('#favourites'),L=$$('.pl',sec),I=L.map(l=>$('.pl-in',l)),P=L.map(l=>$('.pl-p picture',l));let T=[],ph=1;
const s=scrub(sec,()=>{const y=scrollY;L.forEach((l,i)=>{const top=T[i]-y,vis=top<vh&&(i===L.length-1||T[i+1]-y>-2);l.style.visibility=vis?'visible':'hidden';if(!vis)return;const q=i<L.length-1?clamp(1-(T[i+1]-y)/ph):0;I[i].style.transform=q>.001?`scale(${(1-.06*q).toFixed(4)})`:'none';I[i].style.setProperty('--dim',(.62*q).toFixed(3));P[i].style.transform=`translateY(${(clamp(top/ph,-1,1)*5.500).toFixed(2)}%)`})},'view',1);
s.fit=()=>{ph=L[0].offsetHeight;const hd=$('header',sec),b=s.top+hd.offsetHeight;T=L.map((_,i)=>b+i*ph)};
const big=$('.big',sec);if(big&&moving())seen(big,()=>{const to=+big.dataset.n,t0=performance.now(),f=t=>{const k=clamp((t-t0)/1700),v=Math.round(to*(1-Math.pow(1-k,4)));big.textContent=v.toLocaleString('en-IN');if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)},'0px 0px -20% 0px')}

/* one card, sixteen headings, and a picture that follows your finger */
{const me=$('#menu'),C=$$('.mc',me),T=$$('.cats a',me),box=$('#pic'),cap=$('#pic-t'),card=$('#card'),q=$('#q'),none=$('.none',me),shown={};let key='',cur=0;
function show(k,t){cap.textContent=t;if(k===key)return;key=k;let im=shown[k];if(!im){im=shown[k]=new Image();im.alt='';im.decoding='async';im.src=`assets/pic/${k}.webp`;box.append(im)}
  const go=()=>{if(key!==k)return;for(const o in shown)shown[o].classList.toggle('on',o===k)};im.complete&&im.naturalWidth?requestAnimationFrame(()=>requestAnimationFrame(go)):im.addEventListener('load',go,{once:true})}
function open(i,mv){cur=i;C.forEach((c,j)=>c.toggleAttribute('data-off',j!==i));T.forEach((a,j)=>j===i?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));$$('.sel',me).forEach(e=>e.classList.remove('sel'));show(C[i].dataset.p,C[i].dataset.t);
  if(mv){const a=T[i],b=a.parentElement;b.scrollTo({left:a.offsetLeft-b.clientWidth/2+a.offsetWidth/2,behavior:moving()?'smooth':'auto'});if(moving())C[i].animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.7,.2,1)'})}}
T.forEach((a,i)=>a.addEventListener('click',e=>{e.preventDefault();if(q.value){q.value='';find()}open(i,true);const y=card.getBoundingClientRect().top;if(y<0||y>vh*.8)card.scrollIntoView({block:'start',behavior:moving()?'smooth':'auto'})}));
const pick=e=>{const l=e.target.closest('li[data-p]');if(!l)return;$$('.sel',me).forEach(x=>x!==l&&x.classList.remove('sel'));l.classList.add('sel');show(l.dataset.p,$('span',l).firstChild.textContent)};
['pointerover','focusin','click'].forEach(t=>card.addEventListener(t,pick));
function find(){const w=q.value.trim().toLowerCase();me.classList.toggle('searching',!!w);if(!w){$$('li',card).forEach(l=>l.hidden=false);C.forEach(c=>c.hidden=false);none.hidden=true;open(cur);return}let hit=0,first=null;
  C.forEach(c=>{let k=0;const all=c.dataset.t.toLowerCase().includes(w);$$('li',c).forEach(l=>{const ok=all||l.textContent.toLowerCase().includes(w);l.hidden=!ok;if(ok){k++;if(!first&&l.dataset.p)first=l}});c.removeAttribute('data-off');c.hidden=!k;hit+=k});none.hidden=!!hit;T.forEach(a=>a.removeAttribute('aria-current'));if(first)show(first.dataset.p,$('span',first).firstChild.textContent)}
q.addEventListener('input',find);
seen(me,()=>open(0),'600px 0px');const m=location.hash.match(/^#m-(\w+)/);if(m){const i=C.findIndex(c=>c.id==='m-'+m[1]);if(i>0)open(i)}
seen($('.awning',me),(e,on)=>e.classList.toggle('on',on),'0px',false)}

/* six lights on a map */
{const sec=$('#dhabas'),D=$$('.dh',sec),B=$$('.tabs6 button',sec),A=$$('.spot',sec),mp=$('.map',sec),me=$('.me',sec),say=$('.where',sec),M=DATA.map,K=DATA.dh;
function pick(i){B.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));A.forEach((a,j)=>a.hidden=j!==i);D.forEach((d,j)=>d.classList.toggle('sel',j===i))}
D.forEach((d,i)=>{d.style.setProperty('--k',i);d.addEventListener('click',()=>pick(i));d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(i)}})});
B.forEach((b,i)=>b.addEventListener('click',()=>pick(i)));pick(2);seen(mp,()=>mp.classList.add('go'),'0px 0px -22% 0px');
const far=(a,b)=>{const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
function near(){sec.scrollIntoView({behavior:moving()?'smooth':'auto'});if(!navigator.geolocation){say.textContent='This browser can’t share a location. Pick a dhaba from the list instead.';return}
  say.textContent='Asking your phone where you are…';navigator.geolocation.getCurrentPosition(g=>{const u={lat:g.coords.latitude,lng:g.coords.longitude},km=K.map(k=>far(u,k)),i=km.indexOf(Math.min(...km));pick(i);
    B.forEach((b,j)=>$('em',b).textContent=km[j]<1000?Math.round(km[j])+' km':'');const x=(u.lng-M.lo0)*M.kx,y=(M.la1-u.lat)*M.ky;if(x>4&&x<M.w-4&&y>4&&y<M.h-4){me.hidden=false;me.removeAttribute('hidden');me.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)})`)}
    say.textContent=km[i]<1.500?`You’re at ${K[i].n} already. Come in.`:`${K[i].n} is the closest, about ${Math.round(km[i])} km away in a straight line.`},()=>{say.textContent='No location, no problem. Pick a dhaba from the list.'},{timeout:9000,maximumAge:120000})}
$$('[data-near]').forEach(b=>b.addEventListener('click',()=>{if(!sheet.hidden)list(false);near()}))}

/* then and now */
{const t=$('#then'),r=$('input',t),set=v=>t.style.setProperty('--x',v+'%');r.addEventListener('input',()=>set(r.value));set(50);
if(moving())seen(t,()=>{let on=true;r.addEventListener('pointerdown',()=>on=false,{once:true});const a=performance.now(),f=n=>{const k=(n-a)/2600;if(!on||k>1){return}const v=50+Math.sin(k*Math.PI*2)*30*(1-k*.35);r.value=v;set(v);requestAnimationFrame(f)};setTimeout(()=>requestAnimationFrame(f),700)},'0px 0px -35% 0px')}
seen($$('.wr'),(e,on)=>e.classList.toggle('go',on),'80px',false);
seen($('#end'),e=>e.classList.add('on'),'0px 0px -35% 0px');
$('[data-review]').addEventListener('click',()=>setTimeout(()=>$('.spot:not([hidden]) .rv').focus({preventScroll:true}),900));
/* the two rows of places slide past as you scroll; fingers can still swipe them */
if(matchMedia('(hover:hover) and (pointer:fine)').matches)$$('.row').forEach((r,i)=>{let m=0;const s=scrub(r,p=>{const k=ss(p,.10,.90);r.scrollLeft=m*(i?1-k:k)},'view',.14);s.fit=()=>m=r.scrollWidth-r.clientWidth});
/* measure once everything is in place */
measure();ow=H.clientWidth;oh=innerHeight;barState();if(moving()){for(const s of SC)s.fn(aim(s),s);kick()}
if(document.fonts)document.fonts.ready.then(()=>{measure();kick()});
if('ResizeObserver'in window){let h=0;new ResizeObserver(()=>{const n=document.body.offsetHeight;if(Math.abs(n-h)>4){h=n;measure();kick()}}).observe(document.body)}

})();
