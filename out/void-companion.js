/* VOID: lightweight, interactive 3D companion. Three.js is loaded only on this page. */
const $ = (s) => document.querySelector(s);
const canvas = $('#void3d');
const orbCanvas = $('#cellOrb3d');
const panel = $('#voidGuide');
const launcher = $('#voidLauncher');
const close = $('#voidClose');
const status = $('#voidMood');
const flameButton = $('#voidFlame');
const guideButton = $('#voidGuideButton');
const guideTitle = $('#guideTitle');
const guideText = $('#guideText');
const guideStep = $('#guideStep');
const prev = $('#guidePrev');
const next = $('#guideNext');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let THREE;
let resumeDragon=null; // set once the renderer exists; lets the panel restart the animation loop
let dragon, dragonRoot, flameGroup, renderer, scene, camera, orbRenderer, orbScene, orbCamera;
let flameUntil = 0, guideIndex = 0, dragging = false, pointer = null, yaw = 0, pitch = 0, keys = new Set(), dragonReady = false, dragonFrame = 0;
const guide = [
  ['Welcome to SCARLET', 'I am VOID, your little investigation companion. I can show you where to begin, explain findings and guide you through the workspace.'],
  ['1. Choose a target', 'Paste page text or sanitized HTML into the Target website panel. A URL by itself is not fetched by the local scanner. Never paste passwords, payment details or private data.'],
  ['2. Connect AI (optional)', 'Open Connect SCARLET AI analysis backend to add your trusted backend URL. Keep provider keys on the server. You can also enable AI-assisted review when a secure backend is configured.'],
  ['3. Run an investigation', 'Press Run investigation. SCARLET checks the supplied content for possible deceptive patterns and builds an evidence report.'],
  ['4. Review every signal', 'Open each finding. Read the evidence, confidence and recommendation. Treat signals as leads to verify, not proof of wrongdoing. Check coverage and limitations too.'],
  ['5. Ask VOID', 'Use the report actions below for an explanation, ethical redesign suggestions, a verification checklist or an executive summary based on the latest report.'],
  ['6. Export and compare', 'Export JSON or CSV, print a PDF, and compare a later scan with the previous result stored in this browser. Open Investigation history to review local trends.'],
  ['7. Create a Cinema Lab reel', 'Choose Create cinematic evidence reel to turn an investigation story into a visual sequence. Cinema Lab is a separate creative workflow from the evidence scanner.']
];
function setGuide(i){guideIndex=Math.max(0,Math.min(guide.length-1,i));guideTitle.textContent=guide[guideIndex][0];guideText.textContent=guide[guideIndex][1];guideStep.textContent=`${guideIndex+1} / ${guide.length}`;prev.disabled=guideIndex===0;next.textContent=guideIndex===guide.length-1?'Finish':'Next';}
function openPanel(){panel.hidden=false;launcher.setAttribute('aria-expanded','true');setGuide(guideIndex);if(THREE&&!dragonReady){initDragon();dragonReady=true;}else if(dragonReady&&!dragonFrame)resumeDragon?.();}
function closePanel(){panel.hidden=true;launcher.setAttribute('aria-expanded','false');if(dragonFrame){cancelAnimationFrame(dragonFrame);dragonFrame=0;}}
launcher?.addEventListener('click',openPanel);close?.addEventListener('click',closePanel);
flameButton?.addEventListener('click',()=>{flameUntil=performance.now()+1350;if(status)status.textContent='FIRE BREATH!';});
guideButton?.addEventListener('click',()=>{openPanel();guideIndex=0;setGuide(0);});
prev?.addEventListener('click',()=>setGuide(guideIndex-1));next?.addEventListener('click',()=>guideIndex===guide.length-1?closePanel():setGuide(guideIndex+1));
function makeMat(color,roughness=.3,metalness=.15,extra={}){return new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});}
function addMesh(parent,geo,mat,pos,scale){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);parent.add(m);return m;}
function buildDragon(){
 const root=new THREE.Group();dragonRoot=root;scene.add(root);
 const body=makeMat('#8e1c35',.24,.28), belly=makeMat('#f3a0a4',.38,.05), dark=makeMat('#32101f',.3,.2), horn=makeMat('#f4d6d5',.2,.25), eye= new THREE.MeshPhysicalMaterial({color:'#fff6ef',roughness:.08,clearcoat:1}), iris=makeMat('#24101b',.08,.05), wingMat=new THREE.MeshPhysicalMaterial({color:'#b92d50',roughness:.22,metalness:.16,transmission:.12,thickness:.4,clearcoat:1,clearcoatRoughness:.08,side:THREE.DoubleSide});
 const torso=addMesh(root,new THREE.SphereGeometry(0.82,40,32),body,[0,0,0],[.82,1.02,.67]);
 addMesh(root,new THREE.SphereGeometry(.58,32,24),belly,[0,-.22,.48],[.62,.7,.22]);
 const head=new THREE.Group();head.position.set(0,.92,.12);root.add(head);addMesh(head,new THREE.SphereGeometry(.62,40,32),body,[0,.08,.05],[.92,.88,.8]);
 addMesh(head,new THREE.SphereGeometry(.34,32,24),belly,[0,-.18,.61],[1,.56,.52]);
 for(const side of [-1,1]){
   addMesh(head,new THREE.SphereGeometry(.16,24,20),eye,[side*.29,.16,.69],[.83,1.05,.34]);
   addMesh(head,new THREE.SphereGeometry(.095,24,20),iris,[side*.29,.15,.985],[.75,1.05,.25]);
   addMesh(head,new THREE.SphereGeometry(.035,16,12),makeMat('#ffffff',.05),[side*.31,.2,1.04]);
   const hornMesh=addMesh(head,new THREE.ConeGeometry(.13,.48,24),horn,[side*.39,.7,-.02]);hornMesh.rotation.z=side*-.32;hornMesh.rotation.x=-.12;
   const ear=addMesh(head,new THREE.SphereGeometry(.2,24,16),body,[side*.58,.42,-.02],[.65,.8,.34]);ear.rotation.z=side*.45;
   const leg=addMesh(root,new THREE.SphereGeometry(.25,24,20),body,[side*.48,-.72,.05],[.78,1.05,.8]);leg.rotation.z=side*.22;
   addMesh(root,new THREE.SphereGeometry(.24,24,16),belly,[side*.49,-.91,.28],[.95,.42,.8]);
   // folded, bat-like wing made from a smooth membrane and rounded spars
   const wing=new THREE.Group();wing.position.set(side*.58,.38,-.28);wing.rotation.z=side*.12;root.add(wing);
   const shape=new THREE.Shape();shape.moveTo(0,0);shape.quadraticCurveTo(side*.58,.5,side*1.05,.18);shape.quadraticCurveTo(side*.82,-.35,side*.35,-.58);shape.quadraticCurveTo(side*.2,-.22,0,0);
   const wingMesh=new THREE.Mesh(new THREE.ShapeGeometry(shape,24),wingMat);wingMesh.rotation.y=side*.12;wing.add(wingMesh);
   const spar=addMesh(wing,new THREE.CapsuleGeometry(.025,.85,4,8),horn,[side*.36,-.08,.015]);spar.rotation.z=side*.5;
 }
 const tail=new THREE.Group();tail.position.set(0,-.4,-.55);root.add(tail);let prevPoint=new THREE.Vector3(0,0,0);for(let i=0;i<7;i++){const t=i/6;const p=new THREE.Vector3(Math.sin(t*2.3)*.22,-t*.85,-t*.12);const seg=addMesh(tail,new THREE.SphereGeometry(.18*(1-t*.65),20,16),body,p.toArray(),[1,1,1]);seg.rotation.z=-t*.3;prevPoint=p;}const tip=addMesh(tail,new THREE.ConeGeometry(.17,.36,5),horn,[.2,-.9,-.1]);tip.rotation.z=-.7;
 // small dorsal spikes
 for(let i=0;i<5;i++){const sp=addMesh(root,new THREE.ConeGeometry(.085,.2,8),horn,[(i-2)*.17,.75-i*.22,-.22]);sp.rotation.z=.12;}
 root.scale.setScalar(.9);root.rotation.y=-.18;dragon=root;
 // flame emitter: hidden until user activates it
 flameGroup=new THREE.Group();head.add(flameGroup);flameGroup.position.set(0,-.16,1.05);flameGroup.visible=false;
 const fireMat=new THREE.MeshBasicMaterial({color:0xff5a22,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
 const fireCore=new THREE.Mesh(new THREE.ConeGeometry(.2,.85,24),new THREE.MeshBasicMaterial({color:0xffe19a,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));fireCore.rotation.x=-Math.PI/2;fireCore.position.z=.38;flameGroup.add(fireCore);
 const fireOuter=new THREE.Mesh(new THREE.ConeGeometry(.32,1.15,24),fireMat);fireOuter.rotation.x=-Math.PI/2;fireOuter.position.z=.48;flameGroup.add(fireOuter);
 for(let i=0;i<18;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.035+Math.random()*.035,8,8),new THREE.MeshBasicMaterial({color:i%2?0xff3a22:0xffc04b,transparent:true,opacity:.85}));p.position.set((Math.random()-.5)*.45,(Math.random()-.5)*.4,.3+Math.random()*.8);flameGroup.add(p);}
}
function initDragon(){
 if(!canvas||!window.WebGLRenderingContext)return;
 const w=canvas.clientWidth||330,h=canvas.clientHeight||300;
 renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(w,h,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(32,w/h,.1,50);camera.position.set(0,.3,6.7);
 scene.add(new THREE.HemisphereLight(0xffd8df,0x250913,2.1));const key=new THREE.DirectionalLight(0xffe8e1,3.2);key.position.set(3,4,5);scene.add(key);const rim=new THREE.PointLight(0xff2454,30,12);rim.position.set(-3,1,1);scene.add(rim);const fill=new THREE.PointLight(0x8d58ff,12,10);fill.position.set(2,-1,-3);scene.add(fill);
 buildDragon();let last=0;const clock=new THREE.Clock();
 function frame(now){if(!renderer)return;const dt=Math.min(clock.getDelta(),.04);if(!reduceMotion){dragonRoot.position.y=Math.sin(now*.0014)*.07;dragonRoot.rotation.y+=(!dragging?dt*.22:0);dragonRoot.rotation.x+=(pitch-dragonRoot.rotation.x)*.08;dragonRoot.rotation.y+=(yaw-dragonRoot.rotation.y)*.08;}
   if(keys.size){if(keys.has('ArrowLeft'))yaw+=dt*1.5;if(keys.has('ArrowRight'))yaw-=dt*1.5;if(keys.has('ArrowUp'))pitch=Math.max(-.45,pitch-dt);if(keys.has('ArrowDown'))pitch=Math.min(.45,pitch+dt);if(keys.has('a'))dragonRoot.position.x=Math.max(-1.05,dragonRoot.position.x-dt*1.15);if(keys.has('d'))dragonRoot.position.x=Math.min(1.05,dragonRoot.position.x+dt*1.15);if(keys.has('w'))dragonRoot.position.y=Math.min(.72,dragonRoot.position.y+dt*1.05);if(keys.has('s'))dragonRoot.position.y=Math.max(-.65,dragonRoot.position.y-dt*1.05);}
   const burning=now<flameUntil;if(flameGroup){flameGroup.visible=burning;if(burning){flameGroup.scale.setScalar(.8+Math.random()*.35);flameGroup.rotation.y=Math.sin(now*.025)*.08;}}
   if(status&&now>flameUntil&&status.textContent==='FIRE BREATH!')status.textContent='READY TO HELP';renderer.render(scene,camera);dragonFrame=requestAnimationFrame(frame);
 }
 function startDragonLoop(){if(!dragonFrame&&!panel.hidden){clock.start();dragonFrame=requestAnimationFrame(frame);}}
 startDragonLoop();
 resumeDragon=startDragonLoop;
 const resize=()=>{const ww=canvas.clientWidth||330,hh=canvas.clientHeight||300;camera.aspect=ww/hh;camera.updateProjectionMatrix();renderer.setSize(ww,hh,false);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));};new ResizeObserver(resize).observe(canvas);
 canvas.addEventListener('pointerdown',e=>{dragging=true;pointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!dragging||!pointer)return;yaw+=(e.clientX-pointer.x)*.009;pitch=Math.max(-.5,Math.min(.5,pitch+(e.clientY-pointer.y)*.006));pointer={x:e.clientX,y:e.clientY};});canvas.addEventListener('pointerup',()=>{dragging=false;pointer=null;});canvas.addEventListener('pointercancel',()=>{dragging=false;pointer=null;});
 window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D'].includes(e.key)&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))e.preventDefault();keys.add(e.key.toLowerCase());if(e.code==='Space'&&panel&&!panel.hidden){flameUntil=performance.now()+1350;if(status)status.textContent='FIRE BREATH!';}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
}
function initOrb(){if(!orbCanvas)return;const w=orbCanvas.clientWidth||500,h=orbCanvas.clientHeight||500;orbRenderer=new THREE.WebGLRenderer({canvas:orbCanvas,alpha:true,antialias:true,powerPreference:'low-power'});orbRenderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));orbRenderer.setSize(w,h,false);orbRenderer.outputColorSpace=THREE.SRGBColorSpace;orbScene=new THREE.Scene();orbCamera=new THREE.PerspectiveCamera(34,w/h,.1,30);orbCamera.position.z=5;
 orbScene.add(new THREE.HemisphereLight(0xffd9e4,0x190510,2));const l=new THREE.PointLight(0xff3158,36,12);l.position.set(2,2,3);orbScene.add(l);const v=new THREE.PointLight(0x9c59ff,24,10);v.position.set(-2,-1,2);orbScene.add(v);
 const group=new THREE.Group();orbScene.add(group);const shell=new THREE.Mesh(new THREE.SphereGeometry(1.38,64,48),new THREE.MeshPhysicalMaterial({color:0x7e1835,metalness:.12,roughness:.12,transmission:.68,thickness:.9,ior:1.38,clearcoat:1,clearcoatRoughness:.06,transparent:true,opacity:.86}));group.add(shell);
 const inner=new THREE.Mesh(new THREE.SphereGeometry(1.02,48,32),new THREE.MeshPhysicalMaterial({color:0x2a0920,metalness:.35,roughness:.18,clearcoat:1,emissive:0x4b0921,emissiveIntensity:.5}));group.add(inner);
 const cellMat=[0xff526e,0xd35bff,0xffa26f,0x9c7bff].map(c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.18,metalness:.25,clearcoat:1,transmission:.12,thickness:.5}));
 for(let i=0;i<28;i++){const phi=Math.acos(1-2*(i+.5)/28),theta=Math.PI*(1+Math.sqrt(5))*i;const p=new THREE.Vector3(Math.cos(theta)*Math.sin(phi),Math.sin(theta)*Math.sin(phi),Math.cos(phi)).multiplyScalar(1.16);const size=.12+Math.random()*.15;const cell=new THREE.Mesh(new THREE.IcosahedronGeometry(size,2),cellMat[i%cellMat.length]);cell.position.copy(p);cell.scale.set(1,1.12,.78);group.add(cell);}
 for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.62+i*.08,.009,8,120),new THREE.MeshBasicMaterial({color:i===1?0xff4569:0xa85cff,transparent:true,opacity:.45}));ring.rotation.set(.8+i*.35,.25+i*.4,.2);group.add(ring);}
 const clock=new THREE.Clock();function draw(){if(!orbRenderer)return;const t=clock.getElapsedTime();if(!reduceMotion){group.rotation.y=t*.13;group.rotation.x=Math.sin(t*.23)*.08;}orbRenderer.render(orbScene,orbCamera);requestAnimationFrame(draw);}requestAnimationFrame(draw);new ResizeObserver(()=>{const ww=orbCanvas.clientWidth||500,hh=orbCanvas.clientHeight||500;orbCamera.aspect=ww/hh;orbCamera.updateProjectionMatrix();orbRenderer.setSize(ww,hh,false);}).observe(orbCanvas);
}
async function boot(){try{THREE=await import('https://cdn.jsdelivr.net/npm/three@0.166.1/build/three.module.js');if(orbCanvas)initOrb();if(panel&&!panel.hidden&&!dragonReady){initDragon();dragonReady=true;}}catch(err){console.warn('VOID 3D visuals unavailable; keeping the interface usable.',err);document.documentElement.classList.add('no-webgl-companion');}}
if('requestIdleCallback'in window)requestIdleCallback(boot,{timeout:1800});else setTimeout(boot,350);
