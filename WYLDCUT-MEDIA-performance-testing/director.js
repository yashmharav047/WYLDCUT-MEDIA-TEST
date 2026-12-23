(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),clamp=(p,a=0,b=1)=>Math.min(b,Math.max(a,p)),range=(p,a,b)=>clamp((p-a)/(b-a)),ease=p=>p*p*(3-2*p),lerp=(a,b,t)=>a+(b-a)*t;
const root=document.documentElement,sections=$$('[data-scene]'),track=$('.work-track'),workCards=$$('.work-card'),serviceCards=$$('.service-card'),serviceTabs=$$('.service-tabs button'),reelImages=$$('.reel-images img'),processSteps=$$('.process-steps article');
const optics=[['01 / FOCUS','Ideas<br>in focus.','Every strong image starts with an intentional point of view.'],['02 / APERTURE','Open up<br>possibility.','Creative direction shapes what is seen, what is felt, and what stays with us.'],['03 / EXPOSURE','Bring it<br>to light.','Production turns an idea into something people can see.']];
const frames={},state={},triggers=[];const preference=matchMedia('(prefers-reduced-motion: reduce)');let motion=!preference.matches,scheduled=0,drag=null,serviceIndex=-1,workIndex=-1,opticIndex=-1,menuOpen=false,manualMontage=0,lastNow=performance.now(),prevScroll=scrollY;
const hasGSAP=!!(window.gsap&&window.ScrollTrigger);root.dataset.motionEngine=hasGSAP?'gsap-scrolltrigger':'native-fallback';if(hasGSAP)gsap.registerPlugin(ScrollTrigger);
const set=(el,styles)=>{if(el)Object.assign(el.style,styles);};
const num=(i,n=2)=>String(i).padStart(n,'0');
const distance=el=>Math.max(1,el.offsetHeight-el.querySelector('.pin').offsetHeight);
const read=el=>clamp(-el.getBoundingClientRect().top/distance(el));
const goto=(section,p)=>scrollTo({top:Math.max(0,scrollY+section.getBoundingClientRect().top+clamp(p)*distance(section)),behavior:'auto'});
const near=new Set(), dirty=new Set();
const isNear=el=>near.has(el);
const observer=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(isIntersecting){
   if(target===reel&&!reelPreview.poster)reelPreview.poster=reelPreview.dataset.poster;
   near.add(target);dirty.add(target.dataset.scene);}
  else near.delete(target);
 }
 request();
},{rootMargin:'25% 0px'});
sections.forEach(el=>observer.observe(el));
let workTravel=0,cardCenters=[];
function measureWork(){
 workTravel=Math.max(0,track.offsetWidth-$('.work-window').clientWidth);
 cardCenters=workCards.map(c=>c.offsetLeft+c.offsetWidth*.5);
 dirty.add('work');request();
}
addEventListener('resize',measureWork);
document.fonts?.ready.then(measureWork);

// Keep one live video in a stationary full-screen layer.
const heroVideo=$('#hero-video'),reelPreview=$('#reel-preview');
const openingMask=$('.opening-mask'),openingDarkness=$('#opening-darkness');
let openingWidth=innerWidth,openingHeight=innerHeight;
function measureOpening(){openingWidth=$('.opening-pin').clientWidth;openingHeight=$('.opening-pin').clientHeight;dirty.add('opening');request();}
addEventListener('resize',measureOpening);
let lastMask='',maskImage=new Image(),maskReady=false;
const maskContext=openingDarkness.getContext('2d');
maskImage.onload=()=>{maskReady=true;lastMask='';dirty.add('opening');request();};
maskImage.src='assets/wyldcut-alpha-mask.png';
function renderOpeningMask(p){
 const a=ease(range(p,.05,.38)),alpha=1-ease(range(p,.20,.48));
 const width=Math.min(openingWidth*(openingWidth<=720?.90:.85),1500)*(1+a*3.5);
 const key=openingWidth+':'+openingHeight+':'+width.toFixed(2)+':'+alpha.toFixed(4)+':'+a.toFixed(4)+':'+maskReady;
 if(key===lastMask)return;lastMask=key;
 openingMask.style.visibility=alpha<.005?'hidden':'visible';
 openingMask.style.opacity=String(alpha);
 if(alpha<.005||!maskContext)return;
 const w=Math.max(1,Math.round(openingWidth)),h=Math.max(1,Math.round(openingHeight));
 if(openingDarkness.width!==w)openingDarkness.width=w;
 if(openingDarkness.height!==h)openingDarkness.height=h;
 const ctx=maskContext;ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);ctx.fillStyle='#10110f';ctx.fillRect(0,0,w,h);
 if(maskReady){const mh=width*maskImage.naturalHeight/maskImage.naturalWidth;ctx.globalCompositeOperation='destination-out';ctx.translate(w/2,h/2);ctx.rotate(-2*a*Math.PI/180);ctx.drawImage(maskImage,-width/2,-mh/2,width,mh);ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';}
}
const visibleSections=new Set(),blocked=new Set(),pending=new Set(),retryAfter=new WeakMap();
const backgroundVideos=[heroVideo,reelPreview];
const home=$('#home'),reel=$('#reel');
const visibleObserver=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting,intersectionRatio} of entries){
  if(isIntersecting&&intersectionRatio>0)visibleSections.add(target);
  else visibleSections.delete(target);
 }
 syncMedia();
},{threshold:[0,.001]});
visibleObserver.observe(home);visibleObserver.observe(reel);
function wanted(v){
 return motion&&!document.hidden&&!menuOpen&&visibleSections.has(v===reelPreview?reel:home);
}
function startVideo(v){
 if(!v.paused||pending.has(v)||blocked.has(v)||v.error||performance.now()<(retryAfter.get(v)||0))return;
 v.defaultMuted=true;v.muted=true;v.playsInline=true;
 if(!v.hasAttribute('src')){v.autoplay=true;v.preload='auto';v.src=v.dataset.lazySrc;}
 pending.add(v);
 v.play().catch(error=>{
  if(error.name==='NotAllowedError')blocked.add(v);
  else retryAfter.set(v,performance.now()+1000);
 }).finally(()=>{
  pending.delete(v);
  if(!wanted(v))v.pause();
 });
}
function syncMedia(){
 for(const v of backgroundVideos)if(!wanted(v)&&!v.paused)v.pause();
 for(const v of backgroundVideos)if(wanted(v))startVideo(v);
}
for(const v of backgroundVideos){
 v.defaultMuted=true;v.muted=true;v.playsInline=true;
 if(v===heroVideo&&!v.paused)v.classList.add('ready');
 v.addEventListener('playing',()=>{if(!wanted(v)){v.pause();return;}v.classList.add('ready');});
 v.addEventListener('canplay',syncMedia);
 v.addEventListener('pause',()=>{if(wanted(v))retryAfter.set(v,performance.now()+250);});
 v.addEventListener('error',()=>{v.classList.remove('ready');});
}
function resumeAfterGesture(){blocked.clear();syncMedia();}
for(const type of ['pointerup','keydown','touchend','click'])addEventListener(type,resumeAfterGesture,{passive:true});
addEventListener('pageshow',syncMedia);
document.addEventListener('visibilitychange',()=>{syncMedia();if(!document.hidden)request();});
// Retry transient pauses without seeking, replacing or reloading the live video.
setInterval(()=>{if(!document.hidden)syncMedia();},750);

const wordsToReveal=$$('.word-reveal'),parallaxImages=$$('.parallax-frame img');
const label=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
function activateService(i){if(i===serviceIndex)return;serviceIndex=i;serviceTabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));$('#service-count').textContent=num(i+1)+' / 03';}
function activateWork(i){if(i===workIndex)return;workIndex=i;$('#work-count').textContent=num(i+1)+' / '+num(workCards.length);workCards.forEach((c,j)=>c.classList.toggle('current',j===i));}
function activateOptic(i){if(i===opticIndex)return;opticIndex=i;$('#optic-number').textContent=optics[i][0];$('#optic-title').innerHTML=optics[i][1];$('#optic-description').textContent=optics[i][2];}
function render(name,p){
 p=clamp(p);frames[name]=p;const phone=innerWidth<=720;
 if(name==='opening'){
 renderOpeningMask(p);
 const c=ease(range(p,.46,.86));
 set($('.hero-copy'),{opacity:String(c),transform:'translateY('+((1-c)*45)+'px)',pointerEvents:c>.6?'auto':'none'});
 $$('.hero-copy h1 i').forEach((x,i)=>set(x,{transform:'translateY('+((1-ease(range(p,.51+i*.07,.70+i*.07)))*112)+'%)'}));
 label($('#scene-caption'),p<.25?'01 / OPENING TITLES':p<.60?'02 / THROUGH THE LENS':'03 / THE STUDIO');
 label($('#hero-progress'),num(Math.round(p*100))+'%');
 const scrollCue=$('.scroll-indicator');scrollCue.style.opacity=String(1-range(p,.7,1));
 
 }
 if(name==='reel'){
 const spread=ease(range(p,.08,.67)),p2=ease(range(p,.65,1)),base=phone?45:30;
 set($('.reel-screen'),{width:'100vw',height:'100%',maxHeight:'100%',clipPath:'inset('+((100-lerp(phone?52:62,100,spread))/2)+'% '+((100-lerp(base,100,spread))/2)+'%)',transform:'scale('+(1+p2*.025)+')'});
 const x=(phone?35:110)*spread;set($('.reel-word.left'),{transform:'translate(-'+x+'%,-50%)',opacity:String(1-range(p,.25,.72))});set($('.reel-word.right'),{transform:'translate('+x+'%,-50%)',opacity:String(1-range(p,.25,.72))});
 }
 if(name==='work'){
 const x=workTravel*p;
 set(track,{transform:'translate3d('+(-x)+'px,0,0)'});$('.work-progress i').style.transform='scaleX('+p+')';
 const center=innerWidth*.48;let nearest=0,best=Infinity;
 workCards.forEach((card,i)=>{const d=(cardCenters[i]-x-center)/innerWidth;if(Math.abs(d)<best){best=Math.abs(d);nearest=i;}const el=card.querySelector('.work-open'),im=el.querySelector('img');set(el,{transform:'perspective(1000px) rotateY('+clamp(-d*18,-15,15)+'deg) translateZ('+(-Math.min(1,Math.abs(d))*32)+'px)'});set(im,{transform:'translateX('+clamp(d*8,-6,6)+'%) scale(1.13)'});});activateWork(p<.001?0:p>.999?workCards.length-1:nearest);
 }
 if(name==='services'){
 const q=p*(serviceCards.length-1),i=Math.round(q);activateService(i);
 serviceCards.forEach((card,j)=>{const d=j-q,older=d<0,behind=Math.max(0,d);let y,sc,rot,op;
 if(older){const a=clamp(-d);y=-a*(phone?28:24);sc=1-a*.12;rot=-a*9;op=1-ease(a);}
 else{y=behind*(phone?100:82);sc=1+Math.min(behind,1)*.02;rot=behind*4;op=1-range(behind,1,1.8);}
 set(card,{transform:'translate3d(0,'+y+'%,0) scale('+sc+') rotateX('+rot+'deg)',opacity:String(op),zIndex:String(10+j),visibility:op<.005?'hidden':'visible'});
 });
 }
 if(name==='optics'){
 const i=Math.min(2,Math.floor(p*3));activateOptic(i);const t=(p*3)%1;
 set($('.optic-copy'),{opacity:String(.85+.15*Math.sin(t*Math.PI))});
 $('.optics-world').style.setProperty('--iris',(p*330)+'deg');
 }
 if(name==='process'){
 $('.process-line i').style.transform='scaleX('+p+')';
 processSteps.forEach((el,i)=>{const v=ease(range(p,i*.19,Math.min(1,.32+i*.19)));set(el,{opacity:String(.22+.78*v),transform:'translateY('+((1-v)*36)+'px)'});});
 }
 if(name==='finale'){
 const a=ease(range(p,.58,.94));set($('.footer-mark'),{opacity:String(a),transform:'translate(-50%,-50%) scale('+(.9+.1*a)+')'});
 }
}
function staticRender(){
 sections.forEach(sec=>{const n=sec.dataset.scene;frames[n]=0;});
 workCards.forEach(c=>set(c.querySelector('.work-open'),{transform:'none'}));
 serviceCards.forEach(c=>set(c,{visibility:'visible',opacity:'1',transform:'none',zIndex:'auto'}));activateService(0);activateWork(0);activateOptic(0);
 openingMask.style.removeProperty('visibility');
 $$('.word-reveal,.parallax-frame img,.cta-line,.process-steps article').forEach(e=>{e.style.removeProperty('clip-path');e.style.removeProperty('transform');e.style.removeProperty('opacity');});
 syncMedia();
}
function setupTriggers(){if(!hasGSAP)return;sections.forEach(sec=>{const name=sec.dataset.scene,s={p:read(sec)};state[name]=s;
 const anim=gsap.fromTo(s,{p:0},{p:1,duration:1,ease:'none',paused:true,immediateRender:false,onUpdate:()=>{if(motion&&isNear(sec)){dirty.add(name);request();}}});
 const st=ScrollTrigger.create({trigger:sec,start:'top top',end:()=>'+='+distance(sec),animation:anim,scrub:0.42,invalidateOnRefresh:true,onRefresh:()=>{if(motion){s.p=read(sec);dirty.add(name);request();}}});
 triggers.push({st,anim});});ScrollTrigger.refresh();}
function clearTriggers(){triggers.splice(0).forEach(({st,anim})=>{st.kill(false);anim.kill();});}
function request(){if(!scheduled)scheduled=requestAnimationFrame(tick);}
// Chapter boundaries stay fixed during transforms. Invalidate on layout changes.
let chapterTops=[],lastPosition=null;
function invalidateLayout(){chapterTops=[];lastPosition=null;request();}
const sizes=new ResizeObserver(invalidateLayout);
[document.body,...$$('main > section'),...sections].forEach(el=>sizes.observe(el));
if(hasGSAP)ScrollTrigger.addEventListener('refresh',invalidateLayout);
addEventListener('resize',invalidateLayout);
const nearbyEffects=new Set();
const effects=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(entry.isIntersecting)nearbyEffects.add(entry.target);
  else nearbyEffects.delete(entry.target);
 }
 lastPosition=null;request();
},{rootMargin:'250px 0px'});
const cta=$('.cta');
[...wordsToReveal,...parallaxImages.map(im=>im.parentElement),cta].forEach(el=>effects.observe(el));
function tick(now){
 scheduled=0;const dt=Math.max(1,Math.min(64,now-lastNow));lastNow=now;
 // Collect layout before GSAP, progress and text writes for this frame.
 const height=innerHeight,y=scrollY,docHeight=Math.max(1,root.scrollHeight-height);
 if(!motion){$('#page-progress').style.transform='scaleX('+clamp(y/docHeight)+')';return;}
 if(!chapterTops.length)chapterTops=sections.map(e=>e.getBoundingClientRect().top+y);
 const moved=y!==lastPosition;lastPosition=y;
 const words=[],parallax=[];
 let ctaRect;
 if(moved)for(const el of nearbyEffects){
  const rect=el.getBoundingClientRect();
  if(el===cta)ctaRect=rect;
  else if(el.classList.contains('word-reveal'))words.push([el,rect]);
  else parallax.push([el.querySelector('img'),rect]);
 }
 const nativeTargets=hasGSAP?null:sections.map(sec=>isNear(sec)?read(sec):null);
 let animating=false,active=0;const velocity=(y-prevScroll)/dt;prevScroll=y;
 $('#page-progress').style.transform='scaleX('+clamp(y/docHeight)+')';
 sections.forEach((sec,i)=>{
  if(chapterTops[i]-y<=height*.45)active=i;
  if(!isNear(sec))return;
  const name=sec.dataset.scene;
  if(hasGSAP){
   if(dirty.has(name))render(name,state[name].p);
  }else{
   const tar=nativeTargets[i],p=frames[name]??tar,v=lerp(p,tar,1-Math.pow(.001,dt/1000));
   render(name,Math.abs(v-tar)<.001?tar:v);
   if(Math.abs(v-tar)>.001)animating=true;
  }
 });
 dirty.clear();
 label($('#chapter-hud'),num(active+1)+' / '+num(sections.length));
 words.forEach(([e,r])=>{if(r.top<height&&r.bottom>0){const v=ease(range(1-r.top/height,.06,.55));set(e,{clipPath:'inset(0 0 '+(1-v)*100+'% 0)',transform:'translateY('+((1-v)*28)+'px)',opacity:String(.3+.7*v)});}else if(r.bottom<=0)set(e,{clipPath:'inset(0)',transform:'none',opacity:'1'});});
 parallax.forEach(([im,r])=>{if(r.top<height&&r.bottom>0){const p=clamp((height-r.top)/(height+r.height));set(im,{transform:'translate3d(0,'+((p-.5)*10)+'%,0) scale(1.16)'});}});
 const r=ctaRect;if(r&&r.top<height&&r.bottom>0){const p=ease(clamp((height-r.top)/(height+r.height))),m=(1-p)*(innerWidth<=720?32:110);set($('.cta-line'),{transform:'translateX('+(-m)+'px)'});set($('.cta-line.second'),{transform:'translateX('+m+'px)'});}
 
 window.wyldcutMotion={enabled:true,frames,velocity};window.dispatchEvent(new Event('wyldcut:frame'));
 if(animating)request();
}
function setMotion(value){invalidateLayout();motion=value;clearTriggers();root.classList.toggle('no-motion',!motion);if(!motion)staticRender();else{measureWork();const positions=sections.map(read);sections.forEach((s,i)=>render(s.dataset.scene,positions[i]));setupTriggers();}syncMedia();window.wyldcutMotion={enabled:motion,frames,velocity:0};window.dispatchEvent(new Event('wyldcut:frame'));request();}

addEventListener('scroll',request,{passive:true});addEventListener('resize',request,{passive:true});
preference.addEventListener('change',event=>setMotion(!event.matches));
function setMenu(v){menuOpen=v;syncMedia();$('#menu-toggle').setAttribute('aria-expanded',String(v));$('#menu-overlay').hidden=!v;root.classList.toggle('menu-open',v);if(v&&hasGSAP&&motion)gsap.from('#menu-overlay nav a',{y:28,opacity:0,stagger:.045,duration:.45,ease:'power3.out',clearProps:'all'});}
$('#menu-toggle').addEventListener('click',()=>setMenu(!menuOpen));$$('#menu-overlay a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen)setMenu(false);});
function goWork(i){i=clamp(i,0,workCards.length-1);if(motion){const dx=Math.max(1,workTravel);const goal=i===0?0:i===workCards.length-1?1:clamp((cardCenters[i]-innerWidth*.48)/dx);goto($('#work'),goal);}else workCards[i].scrollIntoView({behavior:'auto',block:'nearest',inline:'center'});if(!motion)activateWork(i);}
$('#prev-work').addEventListener('click',()=>goWork(Math.max(0,workIndex-1)));$('#next-work').addEventListener('click',()=>goWork(Math.min(workCards.length-1,workIndex+1)));
serviceTabs.forEach((b,i)=>b.addEventListener('click',()=>{if(motion)goto($('#services'),i/(serviceCards.length-1));else serviceCards[i].scrollIntoView({block:'center'});activateService(i);}));
track.addEventListener('pointerdown',e=>{if(!motion||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,p:read($('#work')),moved:false};});track.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)){drag.moved=true;try{track.setPointerCapture(e.pointerId)}catch{}goto($('#work'),drag.p-dx/Math.max(1,workTravel));}});let suppressClick=false;['pointerup','pointercancel','lostpointercapture'].forEach(k=>track.addEventListener(k,()=>{if(drag?.moved){suppressClick=true;setTimeout(()=>suppressClick=false,250);}drag=null;}));
const projectDialog=$('#project-dialog'),reelDialog=$('#reel-dialog');
$$('.work-open').forEach(b=>b.addEventListener('click',()=>{if(suppressClick)return;$('#dialog-title').textContent=b.querySelector('h3').textContent;$('#dialog-category').textContent=b.querySelector('.work-info p').textContent;$('#dialog-image').src=b.querySelector('img').src;projectDialog.showModal();}));
$('#play-reel')?.addEventListener('click',()=>{reelDialog.showModal();const v=$('#dialog-video');v.poster=v.dataset.poster;v.src=reelPreview.dataset.lazySrc;v.play().catch(()=>{$('#video-status').textContent='Stock video could not play. The concept montage is available below.';});});
$('#dialog-video').addEventListener('error',()=>{$('#video-status').textContent='Stock video unavailable. Play the illustrative concept montage below.';});
$('#montage-play').addEventListener('click',()=>{clearInterval(manualMontage);$('#dialog-video').pause();const img=$('#montage-image');img.hidden=false;let i=0;img.src=reelImages[0].dataset.src;manualMontage=setInterval(()=>{i=(i+1)%reelImages.length;img.src=reelImages[i].dataset.src;},1400);});
$$('.dialog-close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));reelDialog.addEventListener('close',()=>{$('#dialog-video').pause();clearInterval(manualMontage);$('#montage-image').hidden=true;});
$('#enquiry').addEventListener('submit',e=>{e.preventDefault();const d=new FormData(e.target);const txt=['WYLDCUT MEDIA enquiry draft','Name: '+d.get('name'),'Email: '+d.get('email'),'Company: '+d.get('company'),'Type: '+d.getAll('type').join(', '),'Project: '+d.get('project')].join('\n');const u=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));const a=document.createElement('a');a.href=u;a.download='wyldcut-enquiry.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);$('#form-status').textContent='Enquiry draft saved. No email was sent.';});
const start=performance.now();setInterval(()=>{if(!motion||document.hidden||!visibleSections.has(home))return;const t=(performance.now()-start)/1000;$('#timecode').textContent=num(Math.floor(t/3600))+':'+num(Math.floor(t/60)%60)+':'+num(Math.floor(t)%60)+':'+num(Math.floor(t*24)%24);},250);
if(motion&&!document.hidden&&home.getBoundingClientRect().bottom>0&&home.getBoundingClientRect().top<innerHeight)visibleSections.add(home);
setMotion(motion);request();
document.fonts?.ready.then(()=>{if(hasGSAP&&motion)ScrollTrigger.refresh();request();});
})();