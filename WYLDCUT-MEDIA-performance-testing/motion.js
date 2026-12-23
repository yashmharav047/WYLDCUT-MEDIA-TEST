(()=>{'use strict';
const $=(s)=>document.querySelector(s), $$=(s)=>Array.from(document.querySelectorAll(s)), clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)), range=(p,a,b)=>clamp((p-a)/(b-a)), ease=p=>p*p*(3-2*p);
const root=document.documentElement, sections=$$('[data-scene]'), toggle=$('#motion-toggle'), mq=matchMedia('(prefers-reduced-motion: reduce)'), track=$('.track'), serviceButtons=$$('.service'), photos=['1492144534655-ae79c964c9d7','1485846234645-a62644f84728','1600596542815-ffad4c1539a9','1529139574466-a303027c1d8b','1512621776951-a57141f2eefd'];
let enabled=!mq.matches, raf=0, lastReel=-1, activeService=-1, start=performance.now(), glRender=null, opticVisible=false;
const visual=(el,styles)=>Object.assign(el.style,styles);
const progress=el=>clamp(-el.getBoundingClientRect().top/Math.max(1,el.offsetHeight-el.querySelector('.stage').offsetHeight));
function activateService(i){if(i===activeService)return;activeService=i;serviceButtons.forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',String(i===j))});$('#service-number').textContent=String(i+1).padStart(2,'0')+' / 08';}
function update(){
 raf=0;const total=Math.max(1,root.scrollHeight-innerHeight);$('#page-progress').style.transform='scaleX('+clamp(scrollY/total)+')';
 if(!enabled)return;
 for(const section of sections){const rect=section.getBoundingClientRect();if(rect.bottom<-innerHeight||rect.top>innerHeight*2)continue;const p=progress(section), name=section.dataset.scene;
 if(name==='opening'){const z=ease(range(p,.04,.59)),copy=ease(range(p,.43,.79)),fade=range(p,.32,.61);visual($('.opening-logo'),{transform:'scale('+(1+z*7.5)+') rotate('+z*-3+'deg)',opacity:String(1-fade)});visual($('.opening-film'),{transform:'scale('+(1.15-z*.15)+')',opacity:String(.12+z*.78)});visual($('.opening-copy'),{opacity:String(copy),transform:'translateY('+(-30-copy*20)+'%)',pointerEvents:copy>.65?'auto':'none'});$('#progress').textContent=String(Math.round(p*100)).padStart(2,'0');}
 if(name==='reel'){const expand=ease(range(p,0,.68));visual($('.screen'),{transform:'scale('+(0.52+expand*.56)+')'});visual($('.reel-title'),{opacity:String(1-range(p,.28,.74)),transform:'translateY('+(-p*90)+'px)'});const frame=Math.min(photos.length-1,Math.floor(range(p,.12,.95)*photos.length));if(frame!==lastReel){lastReel=frame;$('#reel-image').src='https://images.unsplash.com/photo-'+photos[frame]+'?auto=format&fit=crop&w=1500&q=82';$('#reel-num').textContent=String(frame+1).padStart(2,'0')+' / 05';}}
 if(name==='work'){const dx=Math.max(0,track.scrollWidth-innerWidth);track.style.transform='translate3d('+(-dx*p)+'px,0,0)';$('.track-progress i').style.transform='scaleX('+p+')';$$('.project img').forEach((im,i)=>{im.style.transform='translateX('+Math.sin(p*5+i)*2+'%) scale(1.08)';});}
 if(name==='services'){const i=Math.min(7,Math.floor(p*8));activateService(i);$('.lens').style.transform='rotateX('+(p*145+8)+'deg) rotateY('+(p*280+15)+'deg) rotateZ('+(p*65)+'deg)';if(glRender&&opticVisible)glRender(p);}
 }
}
function request(){if(!raf)raf=requestAnimationFrame(update);}
addEventListener('scroll',request,{passive:true});addEventListener('resize',()=>{request();if(glRender)glRender(progress($('#services')));});
function setMotion(v){enabled=v;root.classList.toggle('no-motion',!v);toggle.textContent=v?'MOTION ON':'MOTION OFF';toggle.setAttribute('aria-pressed',String(v));if(!v){$$('.reveal').forEach(x=>x.classList.add('shown'));$('.optic').classList.remove('has-gl');}else if(glRender){$('.optic').classList.add('has-gl');}request();}
toggle.addEventListener('click',()=>setMotion(!enabled));mq.addEventListener?.('change',e=>setMotion(!e.matches));
const menu=$('#menu');menu.addEventListener('click',()=>{const open=$('#nav').classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});$$('#nav a').forEach(a=>a.addEventListener('click',()=>{$('#nav').classList.remove('open');menu.setAttribute('aria-expanded','false');}));
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('shown');observer.unobserve(e.target)}}),{threshold:.12});$$('.reveal').forEach(e=>observer.observe(e));
new IntersectionObserver(entries=>{opticVisible=entries[0].isIntersecting;if(opticVisible)request()}).observe($('.optic'));
function go(section,p){const y=scrollY+section.getBoundingClientRect().top+clamp(p)*Math.max(1,section.offsetHeight-section.querySelector('.stage').offsetHeight);scrollTo({top:y,behavior:'auto'});}
serviceButtons.forEach((b,i)=>b.addEventListener('click',()=>{activateService(i);if(enabled)go($('#services'),(i+.35)/8);}));
let drag=null;track.addEventListener('pointerdown',e=>{if(!enabled||e.button!==0)return;drag={x:e.clientX,y:e.clientY,p:progress($('#work')),id:e.pointerId,horizontal:false};if(e.pointerType==='mouse')track.setPointerCapture(e.pointerId);});track.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy))drag.horizontal=true;if(drag.horizontal){go($('#work'),drag.p-dx/Math.max(1,track.scrollWidth-innerWidth));}});['pointerup','pointercancel','lostpointercapture'].forEach(s=>track.addEventListener(s,()=>drag=null));
$('#enquiry').addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(e.target);const blob=new Blob(['WYLDCUT MEDIA — enquiry draft\n\nName: '+fd.get('name')+'\nEmail: '+fd.get('email')+'\nProject: '+fd.get('project')],{type:'text/plain'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='wyldcut-enquiry.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('#form-status').textContent='Draft downloaded. No message was sent.';});
setInterval(()=>{const s=Math.floor((performance.now()-start)/1000);$('#time').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');},1000);
function makeGL(){
 const canvas=$('#gl'),gl=canvas.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power'});if(!gl)return null;
 const vertex='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
 const fragment=`precision mediump float;
 uniform vec2 res;uniform float progress;
 mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
 float torus(vec3 p,vec2 t){vec2 q=vec2(length(p.xy)-t.x,p.z);return length(q)-t.y;}
 vec3 orient(vec3 p){p.xz=rot(progress*5.0+.5)*p.xz;p.yz=rot(progress*2.5+.4)*p.yz;return p;}
 float scene(vec3 p){p=orient(p);float d=10.;for(int i=0;i<6;i++){float f=float(i);vec3 q=p;q.z-= (f-2.5)*(.19+.12*sin(progress*3.14159));d=min(d,torus(q,vec2(.68-.035*f,.045+.004*f)));}return d;}
 vec3 normal(vec3 p){vec2 e=vec2(.003,0.);return normalize(vec3(scene(p+e.xyy)-scene(p-e.xyy),scene(p+e.yxy)-scene(p-e.yxy),scene(p+e.yyx)-scene(p-e.yyx)));}
 void main(){vec2 uv=(2.*gl_FragCoord.xy-res)/min(res.x,res.y);uv.y+=.13;vec3 ro=vec3(0.,0.,3.7),rd=normalize(vec3(uv*.74,-1.5));float t=0.;bool hit=false;for(int i=0;i<72;i++){float d=scene(ro+rd*t);if(d<.002){hit=true;break;}t+=d*.85;if(t>8.)break;}if(!hit){gl_FragColor=vec4(0.);return;}vec3 p=ro+rd*t,n=normal(p),r=reflect(rd,n);float spec=pow(max(0.,dot(r,normalize(vec3(-.3,.7,.6)))),24.);float strip=pow(max(0.,sin(r.x*7.+r.y*3.)),12.);float fres=pow(1.-max(0.,dot(n,-rd)),3.);vec3 col=vec3(.13,.15,.17)+max(0.,n.y)*.24+spec*.95+strip*.65+fres*vec3(.34,.45,.54);col+=vec3(.48,.09,.04)*pow(max(0.,r.x),9.);gl_FragColor=vec4(col,1.);}`;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}return s;}
 const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);if(!vs||!fs)return null;const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return null;gl.useProgram(prog);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const res=gl.getUniformLocation(prog,'res'),pr=gl.getUniformLocation(prog,'progress');let lost=false;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;$('.optic').classList.remove('has-gl');glRender=null;});canvas.addEventListener('webglcontextrestored',()=>{glRender=makeGL();if(glRender&&enabled){$('.optic').classList.add('has-gl');request();}});
 return p=>{if(lost||!enabled)return;const size=canvas.getBoundingClientRect();if(size.width<1||size.height<1)return;const scale=Math.min(1,500/Math.max(size.width,size.height));const w=Math.max(1,Math.round(size.width*scale)),h=Math.max(1,Math.round(size.height*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.uniform2f(res,w,h);gl.uniform1f(pr,p);gl.drawArrays(gl.TRIANGLES,0,3);};
}
try{glRender=makeGL();}catch(e){glRender=null;}
root.classList.add('enhanced');setMotion(enabled);request();
})();