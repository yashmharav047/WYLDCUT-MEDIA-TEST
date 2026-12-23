import * as THREE from './vendor/three.module.min.js';
const root=document.documentElement,hosts={optics:document.querySelector('#optics-world'),finale:document.querySelector('#footer-world')};
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const motion=()=>window.wyldcutMotion??{enabled:false,frames:{},velocity:0};
let renderer,raf=0,active='',last=0,pixelCap=Math.min(devicePixelRatio,1),slow=0,fast=0,sceneProgress=0,mouse=new THREE.Vector2(0,0),targetMouse=new THREE.Vector2(0,0),disposed=false;
try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'high-performance'});}catch(error){root.dataset.renderer='css-fallback';}
if(renderer){
 root.dataset.renderer='three-webgl';renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 const stage=new THREE.Scene(),camera=new THREE.PerspectiveCamera(39,1,.05,100);
 const particleScene=new THREE.Scene(),particleCamera=new THREE.PerspectiveCamera(37,1,.05,70);
 const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
 const makeEnv=()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#1a2025';ctx.fillRect(0,0,512,256);const g=ctx.createLinearGradient(0,0,0,256);g.addColorStop(0,'#9099a4');g.addColorStop(.44,'#252a30');g.addColorStop(.8,'#060809');g.addColorStop(1,'#44474a');ctx.fillStyle=g;ctx.fillRect(0,0,512,256);[[26,31,100,45,'#eff6ff'],[180,80,25,85,'#e4e9ed'],[350,40,75,30,'#b6c7d4'],[431,86,18,66,'#d05d42']].forEach(([x,y,w,h,col])=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)});const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const pm=new THREE.PMREMGenerator(renderer),env=pm.fromEquirectangular(t);t.dispose();pm.dispose();return env;};
 try{stage.environment=makeEnv().texture;}catch{}
 stage.add(new THREE.HemisphereLight(0xc5d4e4,0x222221,1.4));
 function light(color,intensity,pos){const l=new THREE.DirectionalLight(color,intensity);l.position.copy(pos);stage.add(l);}
 light(0xe9f2ff,3.4,v3(-4,5,7));light(0xffe0c0,2.1,v3(5,0,-4));light(0xff5339,1.6,v3(1,-5,3));
 const rig=new THREE.Group();stage.add(rig);
 const metal=new THREE.MeshStandardMaterial({color:0x373b3e,metalness:.88,roughness:.29,envMapIntensity:1.15}),edge=new THREE.MeshStandardMaterial({color:0x9a9fa4,metalness:.95,roughness:.19}),black=new THREE.MeshStandardMaterial({color:0x131719,metalness:.62,roughness:.42}),red=new THREE.MeshStandardMaterial({color:0xa92820,metalness:.5,roughness:.32,emissive:0x50110b,emissiveIntensity:.3});
 const optical=new THREE.MeshPhysicalMaterial({color:0x638da6,metalness:.18,roughness:.12,transmission:0,transparent:true,opacity:.76,clearcoat:1,reflectivity:.9,side:THREE.DoubleSide});
 function addMesh(parent,geo,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;}
 function ring(parent,r,t,z,mat=edge){const m=addMesh(parent,new THREE.TorusGeometry(r,t,8,48),mat,0,0,z);return m;}
 function tube(parent,inner,outer,depth,z,mat){const shape=new THREE.Shape();shape.absarc(0,0,outer,0,Math.PI*2,false);const hole=new THREE.Path();hole.absarc(0,0,inner,0,Math.PI*2,true);shape.holes.push(hole);const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,curveSegments:24});geo.translate(0,0,-depth*.5);return addMesh(parent,geo,mat,0,0,z);}
 const barrel=new THREE.Group();rig.add(barrel);
 tube(barrel,1.18,1.72,.73,-.62,black);tube(barrel,1.12,1.63,.15,-.12,metal);ring(barrel,1.63,.04,-.94);ring(barrel,1.58,.025,-.27,red);
 // All grip ribs share the same geometry, material and barrel transform.
 const ribs=new THREE.InstancedMesh(new THREE.BoxGeometry(.045,.16,.58),metal,72);
 const rib=new THREE.Object3D();
 for(let i=0;i<ribs.count;i++){
  const a=i/ribs.count*Math.PI*2;
  rib.position.set(Math.cos(a)*1.7,Math.sin(a)*1.7,-.61);
  rib.rotation.z=a-Math.PI/2;rib.updateMatrix();
  ribs.setMatrixAt(i,rib.matrix);
 }
 barrel.add(ribs);
 const assemblies=[];for(let i=0;i<4;i++){const g=new THREE.Group();g.position.z=.14+i*.25;rig.add(g);const r=1.39-i*.075;tube(g,r-.15,r,.11,0,i===1?black:metal);ring(g,r,.025,.066,edge);ring(g,r-.11,.018,-.07,i===2?red:edge);assemblies.push({g,z:g.position.z});}
 const iris=new THREE.Group();iris.position.z=.19;rig.add(iris);const blades=[];const bladeGeo=(()=>{const s=new THREE.Shape();s.moveTo(0,-.14);s.quadraticCurveTo(.35,-.56,1.17,-.44);s.quadraticCurveTo(1.36,.1,1.13,.49);s.quadraticCurveTo(.58,.37,.12,.16);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSize:.012,bevelThickness:.009,bevelSegments:1,curveSegments:16});})();
 for(let i=0;i<9;i++){const pivot=new THREE.Group(),a=i/9*Math.PI*2;pivot.position.set(Math.cos(a)*1.03,Math.sin(a)*1.03,0);iris.add(pivot);const b=addMesh(pivot,bladeGeo,i%2===0?metal:black);b.rotation.z=Math.PI*.76;blades.push({pivot,a});}
 const glass=new THREE.Group();rig.add(glass);const lens=addMesh(glass,new THREE.SphereGeometry(.95,48,24),optical,0,0,.91);lens.scale.z=.19;ring(glass,.96,.024,.91,edge);const highlight=addMesh(glass,new THREE.SphereGeometry(.74,40,16),new THREE.MeshPhysicalMaterial({color:0x415a6b,metalness:.4,roughness:.15,transparent:true,opacity:.5,clearcoat:1}),0,0,.99);highlight.scale.z=.12;
 const dialCanvas=document.createElement('canvas');dialCanvas.width=1024;dialCanvas.height=128;const dctx=dialCanvas.getContext('2d');dctx.fillStyle='#121517';dctx.fillRect(0,0,1024,128);dctx.fillStyle='#b6bdc3';dctx.font='30px monospace';for(let i=0;i<16;i++){const x=i*64;dctx.fillRect(x,5,2,i%4===0?25:14);if(i%2===0)dctx.fillText(['T1.4','2','2.8','4','5.6','8','11','16'][i/2],x+5,65);}const dialTex=new THREE.CanvasTexture(dialCanvas);dialTex.colorSpace=THREE.SRGBColorSpace;const dialMat=new THREE.MeshStandardMaterial({map:dialTex,metalness:.35,roughness:.48});const dial=addMesh(barrel,new THREE.CylinderGeometry(1.735,1.735,.18,96,1,true),dialMat,0,0,-.15);dial.rotation.x=Math.PI/2;
 const filmGroup=new THREE.Group();stage.add(filmGroup);
 const filmCanvas=document.createElement('canvas');filmCanvas.width=512;filmCanvas.height=256;const fctx=filmCanvas.getContext('2d');fctx.fillStyle='#141719';fctx.fillRect(0,0,512,256);fctx.strokeStyle='#a5acb0';fctx.lineWidth=2;fctx.strokeRect(45,34,422,188);for(let i=0;i<13;i++){fctx.clearRect(8+i*39,7,23,15);fctx.clearRect(8+i*39,234,23,15);}const fgrad=fctx.createLinearGradient(50,35,460,220);fgrad.addColorStop(0,'#8c9699');fgrad.addColorStop(.6,'#20282a');fgrad.addColorStop(1,'#090b0d');fctx.fillStyle=fgrad;fctx.fillRect(47,36,418,184);fctx.strokeStyle='#c0c7c8';fctx.strokeRect(100,62,310,132);fctx.beginPath();fctx.moveTo(256,42);fctx.lineTo(256,214);fctx.moveTo(55,128);fctx.lineTo(458,128);fctx.stroke();fctx.fillStyle='#dce0df';fctx.font='17px monospace';fctx.fillText('WYLDCUT / FRAME STUDY',65,203);const filmTex=new THREE.CanvasTexture(filmCanvas);filmTex.colorSpace=THREE.SRGBColorSpace;const filmMat=new THREE.MeshStandardMaterial({map:filmTex,transparent:true,alphaTest:.2,side:THREE.DoubleSide,metalness:.2,roughness:.44});const frames=[];for(let i=0;i<8;i++){const g=new THREE.Group();filmGroup.add(g);addMesh(g,new THREE.PlaneGeometry(1.5,.75),filmMat);frames.push(g);}
 const count=innerWidth<=720?1500:3000,src=new Float32Array(count*3),dst=new Float32Array(count*3),seed=new Float32Array(count);
 let n=4823;const rnd=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};
 for(let i=0;i<count;i++){const a=rnd()*Math.PI*2,rr=Math.sqrt(rnd())*5.5;src[i*3]=Math.cos(a)*rr;src[i*3+1]=Math.sin(a)*rr*.55;src[i*3+2]=(rnd()-.5)*4;dst[i*3]=(rnd()-.5)*7;dst[i*3+1]=(rnd()-.5)*1.6;dst[i*3+2]=0;seed[i]=rnd();}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(src,3));geo.setAttribute('target',new THREE.BufferAttribute(dst,3));geo.setAttribute('seed',new THREE.BufferAttribute(seed,1));
 const uniforms={uMorph:{value:0},uTime:{value:0},uPointer:{value:new THREE.Vector2(99,99)},uRatio:{value:pixelCap}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 target;attribute float seed;uniform float uMorph,uTime,uRatio;uniform vec2 uPointer;varying float vSeed;void main(){float m=smoothstep(0.,1.,uMorph);vec3 p=mix(position,target,m);p.x+=sin(uTime*.36+seed*31.)*.16*(1.-m);p.y+=cos(uTime*.44+seed*42.)*.13*(1.-m);vec2 d=p.xy-uPointer;float f=exp(-dot(d,d)*1.4);p.xy+=normalize(d+vec2(.0001))*f*.48*(.25+.75*(1.-m));p.z+=f*.55;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((2.3+seed*2.2)*uRatio*7./max(2.,-mv.z),1.,5.);vSeed=seed;}`,fragmentShader:`varying float vSeed;void main(){float r=length(gl_PointCoord-.5);float a=1.-smoothstep(.12,.5,r);vec3 c=mix(vec3(.66,.76,.85),vec3(1.,.31,.20),step(.96,vSeed));gl_FragColor=vec4(c,a*.74);}`});
 const points=new THREE.Points(geo,material);points.frustumCulled=false;particleScene.add(points);
 let logoReady=false;const logo=new Image();logo.onload=()=>{try{const c=document.createElement('canvas');c.width=600;c.height=142;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(logo,0,0,600,142);const px=ctx.getImageData(0,0,600,142).data,coords=[];for(let y=0;y<142;y++)for(let x=0;x<600;x++)if(px[(y*600+x)*4+3]>160)coords.push([x,y]);if(coords.length){for(let i=0;i<count;i++){const [x,y]=coords[Math.floor(rnd()*coords.length)];dst[i*3]=(x/600-.5)*7.6;dst[i*3+1]=(.5-y/142)*1.8;dst[i*3+2]=(rnd()-.5)*.025;}geo.attributes.target.needsUpdate=true;logoReady=true;request();}}catch{}};logo.src='logo.svg';
 function attach(which){if(active===which)return;Object.values(hosts).forEach(h=>h.classList.remove('has-three'));active=which;sizeDirty=true;last=0;if(which){hosts[which].appendChild(renderer.domElement);hosts[which].classList.add('has-three');sceneProgress=motion().frames[which]??0;}else renderer.domElement.remove();}
 // Visibility and canvas size are independent of lens movement.
 const ratios=new Map();
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)ratios.set(entry.target,entry.intersectionRatio);
  request();
 },{threshold:[0,.15,.5,1]});
 for(const host of Object.values(hosts))observer.observe(host);
 function choose(){
  if(!motion().enabled||document.hidden)return '';
  return Object.keys(hosts).find(name=>ratios.get(hosts[name])>=.15)||'';
 }
 let sizeDirty=true;
 const size=new THREE.Vector2();
 const sizes=new ResizeObserver(()=>{sizeDirty=true;request();});
 for(const host of Object.values(hosts))sizes.observe(host);
 function resize(){
  if(!active||!sizeDirty)return;
  const h=hosts[active],w=h.clientWidth,he=h.clientHeight;
  if(!w||!he)return;
  sizeDirty=false;
  if(renderer.getPixelRatio()!==pixelCap)renderer.setPixelRatio(pixelCap);
  renderer.getSize(size);
  if(size.x!==w||size.y!==he)renderer.setSize(w,he,false);
  camera.aspect=w/he;camera.updateProjectionMatrix();
  particleCamera.aspect=w/he;particleCamera.updateProjectionMatrix();
  uniforms.uRatio.value=pixelCap;
 }
 function render(now){raf=0;if(disposed)return;const current=choose();attach(current);if(!current)return;if(last&&now-last<32){request();return;}const dt=last?Math.min(80,now-last):16;last=now;const s=motion(),p=clamp(s.frames[current]??0);sceneProgress=mix(sceneProgress,p,1-Math.pow(.001,dt/1000));mouse.lerp(targetMouse,1-Math.pow(.005,dt/1000));resize();const phone=innerWidth<=720;
 if(current==='finale'){const q=ease(clamp((sceneProgress-.05)/.78));uniforms.uMorph.value=logoReady?q:0;uniforms.uTime.value=now/1000;uniforms.uPointer.value.set(mouse.x*4.5,mouse.y*2.5);particleCamera.position.set(mouse.x*.2,mouse.y*.15,phone?12.8:9);particleCamera.lookAt(0,0,0);renderer.render(particleScene,particleCamera);}
 else {let explode,focus,spin,camX,camY,camZ;{const q=sceneProgress;explode=ease(clamp((q-.12)/.35))*(1-ease(clamp((q-.72)/.28)))*1.2;focus=.25+.7*Math.sin(q*Math.PI);spin=q*2.1;camX=phone?0:-2.1;camY=phone?.1:.2;camZ=phone?9.8:8.5;rig.position.set(phone?0:1.45,phone?.05:0,0);filmGroup.visible=true;}
 rig.rotation.set(.14+mouse.y*.16+Math.sin(spin)*.16,Math.sin(spin)*.75+mouse.x*.19,-.09+Math.sin(spin*.7)*.2);barrel.position.z=-explode*.8;assemblies.forEach(({g,z},i)=>{g.position.z=z+explode*(i+.8)*.55;g.rotation.z=explode*(i+1)*.24;});glass.position.z=explode*2.25;iris.position.z=.19+explode*.6;iris.rotation.z=spin*.4;blades.forEach(({pivot,a})=>{pivot.rotation.z=a+Math.PI*.18+focus*.95;});filmGroup.rotation.y=spin*.55;frames.forEach((g,i)=>{const a=i/frames.length*Math.PI*2+spin;g.position.set(Math.cos(a)*3.3+(phone?0:1.4),Math.sin(a)*1.6,(i%2?-.8:1.1)+Math.sin(a)*.7);g.rotation.set(.15,Math.sin(a)*.65,a*.15);g.scale.setScalar(.75+explode*.23);});filmGroup.visible=filmGroup.visible&&explode>.18;camera.position.set(camX+mouse.x*.3,camY+mouse.y*.23,camZ);camera.lookAt(phone?0:.2,0,0);renderer.render(stage,camera);}
 if(dt>45){slow++;fast=0;}else if(dt<36){fast++;slow=Math.max(0,slow-1);}if(slow>35&&pixelCap>.65){pixelCap=Math.max(.65,pixelCap*.8);slow=0;}else if(fast>180&&pixelCap<Math.min(devicePixelRatio,1)){pixelCap=Math.min(Math.min(devicePixelRatio,1),pixelCap*1.1);fast=0;}
 if(renderer.getPixelRatio()!==pixelCap)sizeDirty=true;
 // The lens has no time-based movement. Sleep after its eased inputs settle.
 const moving=Math.abs(sceneProgress-p)>.0001||mouse.distanceToSquared(targetMouse)>.000001;
 if(current==='finale'||moving||sizeDirty)request();else last=0;
 }
 function request(){if(!raf&&!disposed)raf=requestAnimationFrame(render);}
 addEventListener('wyldcut:frame',request);addEventListener('resize',request,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;attach('');}else request();});
 addEventListener('pointermove',e=>{targetMouse.set(clamp(e.clientX/innerWidth*2-1,-1,1),clamp(1-e.clientY/innerHeight*2,-1,1));if(choose())request();},{passive:true});addEventListener('pointerleave',()=>{targetMouse.set(0,0);if(active)request();});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();disposed=true;cancelAnimationFrame(raf);raf=0;attach('');root.dataset.renderer='css-fallback';});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{disposed=false;root.dataset.renderer='three-webgl';request();});
 request();
}