/* TikNation VIP After Dark — Grand Reopening build */
(function(){
"use strict";
const page=document.getElementById("page-after-dark");
const canvas=document.getElementById("nocturne-3d-canvas");
const host=document.getElementById("nocturne-3d-viewport");
const status=document.getElementById("after-dark-walk-status");
if(!page||!canvas||!host){console.error("VIP After Dark: required 3D elements are missing", {page:!!page,canvas:!!canvas,host:!!host});return;}
if(!window.THREE){
 const say=function(message){if(status)status.textContent=message;const extra=document.getElementById("vip-expansion-status");if(extra)extra.textContent=message;};
 const world=document.getElementById("after-dark-world");
 const style=document.createElement("style");style.textContent="#after-dark-world.vip-fallback-dancing{animation:vipFallbackDance .72s ease-in-out infinite alternate} @keyframes vipFallbackDance{from{filter:brightness(1) saturate(1);transform:scale(1)}to{filter:brightness(1.45) saturate(1.35);transform:scale(1.008)}}";document.head.appendChild(style);
 let dancing=false,ambience=null;
 document.getElementById("after-dark-sit-dance")?.addEventListener("click",function(){dancing=!dancing;if(world)world.classList.toggle("vip-fallback-dancing",dancing);this.textContent=dancing?"♧ STOP DANCING":"♧ SIT / DANCE";say(dancing?"✦ Dance mode is on! The 3D engine is still loading, so movement is in preview mode.":"Dance mode paused.");});
 document.getElementById("after-dark-interact")?.addEventListener("click",function(){say("✧ Interact selected. The 3D venue engine is unavailable right now; please reload to explore the bar and stage.");});
 document.getElementById("after-dark-sound")?.addEventListener("click",function(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC){say("Audio is not supported in this browser.");return;}if(ambience){ambience.close();ambience=null;this.textContent="♫ AMBIENCE";say("Ambience turned off.");return;}ambience=new AC();const osc=ambience.createOscillator(),gain=ambience.createGain();osc.type="sine";osc.frequency.value=110;gain.gain.value=.012;osc.connect(gain);gain.connect(ambience.destination);osc.start();this.textContent="♫ AMBIENCE ON";say("♫ Soft ambience is on.");});
 document.querySelectorAll("[data-vip-vibe]").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll("[data-vip-vibe]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.vipVibe===b.dataset.vipVibe)));const s=document.getElementById("after-dark-status");if(s)s.textContent=b.dataset.vipVibe.charAt(0).toUpperCase()+b.dataset.vipVibe.slice(1)+" atmosphere selected.";say(b.dataset.vipVibe.charAt(0).toUpperCase()+b.dataset.vipVibe.slice(1)+" atmosphere selected.");});});
 document.querySelectorAll("[data-vip-dance-style]").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll("[data-vip-dance-style]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));dancing=true;if(world)world.classList.add("vip-fallback-dancing");say(b.textContent.trim()+" selected. Dance preview is active while the 3D engine reconnects.");});});
 document.getElementById("vip-membership-activate")?.addEventListener("click",function(){try{localStorage.setItem("tn-vip-local-member","yes");}catch{}const badge=document.getElementById("vip-member-status");if(badge)badge.textContent="LOCAL VIP PASS ACTIVE";say("Your local VIP preview pass is active on this device.");});
 document.getElementById("vip-photo-capture")?.addEventListener("click",function(){say("The photo booth needs the 3D view to load first. Please reload the venue and try again.");});
 document.getElementById("vip-guestbook-form")?.addEventListener("submit",function(e){e.preventDefault();const input=document.getElementById("vip-guestbook-message"),list=document.getElementById("vip-guestbook-list");const value=input?.value.trim();if(!value||value.length<2){say("Add a short greeting before signing the guestbook.");return;}let entries=[];try{entries=JSON.parse(localStorage.getItem("tn-vip-guestbook")||"[]");}catch{}entries.unshift({message:value.slice(0,180),date:new Date().toLocaleDateString()});entries=entries.slice(0,12);try{localStorage.setItem("tn-vip-guestbook",JSON.stringify(entries));}catch{}if(list){list.replaceChildren();entries.forEach(entry=>{const p=document.createElement("p");p.textContent=entry.message+" · "+entry.date;list.appendChild(p);});}input.value="";say("Your greeting was added to this browser's private guestbook.");});
 document.querySelectorAll("[data-vip-event]").forEach(b=>b.addEventListener("click",function(){say(b.dataset.vipEvent+" selected. This is a preview event.");}));
 document.querySelectorAll("[data-vip-safety]").forEach(b=>b.addEventListener("click",function(){say(b.dataset.vipSafety+" preview selected. Live moderation is not connected yet.");}));
 say("The 3D engine did not load. Venue controls are in limited preview mode; reload to restore the full 3D experience.");
 return;
}
const T=window.THREE;
let scene,camera,renderer,frame=0,started=false,last=0,yaw=0,pitch=0,dragging=false;
const keys={},move={x:0,y:0},colliders=[],lights=[],danceRings=[],vibeColors={velvet:[0xff4eaa,0x8d6cff,0x57dfff,0xffc76a],neon:[0x00eaff,0x287bff,0xff36ca,0x5cffbd],starlight:[0xa9caff,0xd7a9ff,0x75eaff,0xf4d7ff]};
let vibe="velvet",audio=null,menu=null,heldDrink=null,seated=false,seatOrigin=null,party=false,dancing=false,danceBaseY=1.68,danceStyle="freestyle";
const mat=(color,rough=.45,metal=.25,emissive=0)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive,emissiveIntensity:.75});
function addMesh(geo,material,x,y,z,parent=scene){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function box(w,h,d,m,x,y,z,solid=false){const o=addMesh(new T.BoxGeometry(w,h,d),m,x,y,z);if(solid)colliders.push({x,z,rx:w/2+.25,rz:d/2+.25});return o;}
function point(color,intensity,distance,x,y,z){const l=new T.PointLight(color,intensity,distance);l.position.set(x,y,z);scene.add(l);lights.push(l);return l;}
function makeSign(label,color){const c=document.createElement("canvas");c.width=1024;c.height=256;const g=c.getContext("2d");g.clearRect(0,0,c.width,c.height);g.textAlign="center";g.textBaseline="middle";const maxWidth=880;let fontSize=104;g.font="900 "+fontSize+"px Arial";while(g.measureText(label).width>maxWidth&&fontSize>42){fontSize-=2;g.font="900 "+fontSize+"px Arial";}g.shadowColor=color;g.shadowBlur=28;g.fillStyle=color;g.fillText(label,512,128,maxWidth);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:t,transparent:true,side:T.DoubleSide,depthWrite:false});}
function sign(label,color,x,y,z,w=9,h=1.8){return addMesh(new T.PlaneGeometry(w,h),makeSign(label,color),x,y,z);}
function build(){
 scene=new T.Scene();scene.background=new T.Color(0x18243b);scene.fog=new T.FogExp2(0x26334b,.0038);
 camera=new T.PerspectiveCamera(66,1,.1,120);camera.position.set(0,1.68,32.5);
 renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:"low-power",failIfMajorPerformanceCaveat:false,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.9;
 scene.add(new T.HemisphereLight(0xd9e7ff,0x49304f,2.7),new T.AmbientLight(0xc1a8d8,1.05));
 const floor=mat(0x30344d,.3,.5,0x15172b),wall=mat(0x302943,.58,.25,0x100b20),gold=mat(0xf0cb7d,.2,.72,0x806020),plum=mat(0x7b3567,.28,.38,0x32102d),glass=new T.MeshPhysicalMaterial({color:0x72dfff,roughness:.12,metalness:.22,transparent:true,opacity:.16});
 box(42,.55,46,floor,0,-.3,0);
 // Exterior arrival court gives guests room to see the full entrance before walking in
 box(24,.5,16,mat(0x171326,.42,.38),0,-.34,27);
 box(4.4,.08,7.2,mat(0x8d356e,.72,.08,0x3b0c38),0,-.02,21.1);
 for(const x of [-7.2,7.2]){box(.28,2.8,.28,gold,x,1.05,25.5);point(x<0?0xff61c7:0x63eaff,1.4,7,x,2,25.5);}
 box(42,9,.8,wall,0,4.1,-22.7);box(.8,9,46,wall,-21,4.1,0);box(.8,9,46,wall,21,4.1,0);box(42,.7,46,wall,0,9,0);
 // Grand VIP entrance: layered illuminated arch, glass wings, and a proper marquee
 const archPath=new T.CatmullRomCurve3([
  new T.Vector3(-6.15,.15,17.7),new T.Vector3(-6.15,3.6,17.7),
  new T.Vector3(-5.75,5.35,17.7),new T.Vector3(-3.9,6.15,17.7),
  new T.Vector3(0,6.35,17.7),new T.Vector3(3.9,6.15,17.7),
  new T.Vector3(5.75,5.35,17.7),new T.Vector3(6.15,3.6,17.7),
  new T.Vector3(6.15,.15,17.7)
 ]);
 const archGlow=addMesh(new T.TubeGeometry(archPath,72,.16,12,false),new T.MeshStandardMaterial({color:0xffb6e1,emissive:0xff3eae,emissiveIntensity:1.45,metalness:.55,roughness:.2}),0,0,0);
 const innerArch=archPath.clone();innerArch.points.forEach(p=>{p.x*=.91;p.y=p.y*.91+.1;});
 addMesh(new T.TubeGeometry(innerArch,72,.055,8,false),new T.MeshBasicMaterial({color:0x78edff}),0,0,0);
 for(const x of [-6.35,6.35]){
  box(.34,5.8,.65,gold,x,2.9,17.8);
  box(1.1,3.8,.12,glass,x<0?-6.85:6.85,2.1,17.8);
  point(x<0?0xff55bd:0x5deaff,4.2,17,x,3.5,16.5);
  for(let y=.7;y<5.3;y+=.72){const jewel=addMesh(new T.SphereGeometry(.075,12,8),new T.MeshBasicMaterial({color:x<0?0xff8bce:0x76efff}),x,y,17.35);jewel.scale.set(1,1.5,1);}
 }
 // Wide dark glass marquee makes the venue name readable from the arrival court
 box(12.5,1.72,.48,mat(0x100e22,.2,.78,0x24133c),0,6.25,17.45);
 box(12.25,.07,.56,gold,0,7.12,17.42);
 box(12.25,.07,.56,gold,0,5.38,17.42);
 sign("VIP AFTER DARK","#ffe2f5",0,6.42,17.17,11.7,1.05);
 sign("THE NIGHT STARTS HERE","#8cefff",0,5.72,17.16,8.4,.42);
 const carpet=mat(0x711c4c,.86,.05);box(4.8,.09,11.5,carpet,0,-.005,23.2);
 box(6.2,.18,1.1,gold,0,.02,17.4);
 for(const x of [-2.6,2.6])for(const z of [18.8,21.2,23.6,26]){addMesh(new T.CylinderGeometry(.09,.14,1.1,16),gold,x,.55,z);addMesh(new T.SphereGeometry(.15,16,12),gold,x,1.17,z);point(x<0?0xff61c7:0x63eaff,1.1,5,x,1.2,z);}
 for(const x of [-8.3,8.3]){box(.16,2.8,.16,gold,x,1.4,24.5);addMesh(new T.SphereGeometry(.24,16,12),new T.MeshBasicMaterial({color:x<0?0xff7acb:0x75edff}),x,2.95,24.5);point(x<0?0xff61c7:0x63eaff,2.4,8,x,2.8,24.5);}
 // Architectural light ribs and mezzanine ring
 for(const x of [-18,18])for(const z of [-14,-4,6]){box(.32,7.2,.32,gold,x,3.6,z);point(x<0?0xff80d2:0x75eaff,2.8,15,x,5.8,z);}
 const ring=addMesh(new T.TorusGeometry(15.6,.12,10,128),gold,0,6.1,-1.5);ring.rotation.x=Math.PI/2;
 // Central mirrored dance floor
 addMesh(new T.CylinderGeometry(8.1,8.35,.32,96),mat(0x25213a,.16,.85),0,.02,-2);
 addMesh(new T.CylinderGeometry(7.55,7.55,.08,96),mat(0x10182b,.12,.7,0x1b3162),0,.22,-2);
 for(let i=0;i<4;i++){const r=addMesh(new T.TorusGeometry(1.9+i*1.55,.055,10,96),new T.MeshBasicMaterial({color:vibeColors[vibe][i],transparent:true,opacity:.88}),0,.3+i*.015,-2);r.rotation.x=Math.PI/2;danceRings.push(r);}
 // Signature mirror ball, radial beams, and moving color pools
 const ball=new T.Group();ball.position.set(0,6.8,-2);scene.add(ball);
 addMesh(new T.SphereGeometry(.92,32,24),new T.MeshStandardMaterial({color:0x687184,roughness:.16,metalness:.96}),0,0,0,ball);
 for(let band=0;band<9;band++)for(let tile=0;tile<20;tile++){const th=(band+.5)*Math.PI/9,ph=tile*Math.PI*2/20+(band%2)*Math.PI/20,n=new T.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));const f=addMesh(new T.BoxGeometry(.19,.205,.035),new T.MeshStandardMaterial({color:[0xf3f5fb,0xb9c5d6,0x8795aa,0xdce4ef][(band*5+tile)%4],roughness:.12,metalness:.98}),0,0,0,ball);f.position.copy(n.clone().multiplyScalar(.94));f.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);}
 scene.userData.ball=ball;
 for(let i=0;i<6;i++){const a=i*Math.PI/3,l=new T.SpotLight(vibeColors[vibe][i%4],34,28,.34,.7,1.2);l.position.set(Math.cos(a)*6,8.2,-2+Math.sin(a)*6);l.target.position.set(0,.2,-2);scene.add(l,l.target);lights.push(l);}
 // Grand stage at the far end, with a new wide LED wall and DJ console
 addMesh(new T.CylinderGeometry(8.4,8.7,.75,64),mat(0x3b2443,.22,.72),0,.45,-16);
 box(18,.4,1.3,plum,0,1.05,-16);box(17,4.6,.45,mat(0x151b34,.2,.7),0,4.1,-21.4);
 sign("THE GRAND STAGE","#9ceeff",0,4.1,-21.12,16,3.8);
 box(5,1.05,1.4,mat(0x12192c,.2,.82),0,1.45,-15.2);box(4.7,.08,.08,mat(0x53eaff,.18,.2,0x42dfff),0,2.02,-14.45);
 for(const x of [-9.6,9.6]){box(.42,6,.55,gold,x,3,-20.7);point(x<0?0xff56bc:0x55eaff,3,12,x,4,-19);}
 // Velvet Bar, rebuilt as a curved front counter with luminous bottle wall
 const bx=-12,bz=7.4,barTop=mat(0x251a32,.18,.75),barFront=mat(0x5b294c,.3,.48);
 box(8.3,1.05,1.55,barFront,bx,1.05,bz,true);box(8.55,.16,1.72,barTop,bx,1.66,bz);box(8.6,.06,1.75,gold,bx,1.55,bz);
 box(8,3.7,.35,wall,bx,2.9,bz-2.1);box(8,.1,.8,gold,bx,2.1,bz-1.62);box(8,.1,.8,gold,bx,3.1,bz-1.62);
 for(let i=0;i<9;i++){const x=bx-3.35+i*.84;addMesh(new T.CylinderGeometry(.12,.16,.6+(i%3)*.12,12),mat([0x7bdcff,0xff75c8,0xb9a1ff][i%3],.2,.25),x,2.55+(i%2)*.05,bz-1.72);point(i%2?0x68dfff:0xff78c8,.65,3,x,3.1,bz-1.5);}
 sign("VELVET BAR","#ff9bd5",bx,4.65,bz-1.84,7,1.25);
 for(let i=0;i<4;i++){const x=bx-3+i*2;const seat=addMesh(new T.CylinderGeometry(.55,.6,.22,24),mat(0x7a3b69,.3,.25),x,.63,bz+2.1);addMesh(new T.CylinderGeometry(.09,.12,.72,16),gold,x,.28,bz+2.1);addMesh(new T.SphereGeometry(.52,20,12),mat(0x4c294c,.4,.2),x,1.08,bz+2.1);colliders.push({x,z:bz+2.1,rx:.65,rz:.65});}
 // Private lounge pods along the right wall
 for(let i=0;i<3;i++){const z=-8+i*8,x=14;box(3.6,.55,3.3,mat(0x38254b,.3,.35),x,.42,z,true);box(3.5,1.25,.35,mat(0x59345f,.3,.25),x,1.15,z-1.45);box(.35,1.05,2.6,gold,x-1.65,.95,z);box(.35,1.05,2.6,gold,x+1.65,.95,z);point(0xa985ff,1.5,6,x,2.8,z);}
 // PRIVATE LOUNGE: move the marquee to the open, room-facing edge so seating cannot hide it.
 box(.2,1.95,7.4,mat(0x171126,.2,.72,0x32164a),10.85,3.85,-7.5);
 box(.28,.09,7.55,gold,10.85,4.84,-7.5);box(.28,.09,7.55,gold,10.85,2.86,-7.5);
 box(.28,1.95,.09,gold,10.85,3.85,-11.25);box(.28,1.95,.09,gold,10.85,3.85,-3.75);
 const privateLoungeSign=sign("PRIVATE LOUNGE","#f4dcff",10.68,3.86,-7.5,6.9,1.22);privateLoungeSign.rotation.y=-Math.PI/2;
 // FLASH LOUNGE: a matching illuminated marquee placed forward of the alcove wall.
 box(.2,1.85,6.4,mat(0x211126,.2,.72,0x40112e),-13.55,3.65,-10.1);
 box(.28,.09,6.55,mat(0xffc2e8,.2,.55,0x9a376f),-13.55,4.59,-10.1);box(.28,.09,6.55,mat(0xffc2e8,.2,.55,0x9a376f),-13.55,2.71,-10.1);
 box(.28,1.85,.09,gold,-13.55,3.65,-13.35);box(.28,1.85,.09,gold,-13.55,3.65,-6.85);
 const flashLoungeSign=sign("FLASH LOUNGE","#ffe0f3",-13.38,3.66,-10.1,5.9,1.08);flashLoungeSign.rotation.y=Math.PI/2;
 // Softer, brighter hospitality lighting with a visible pool of light at each lounge entrance.
 point(0xc49aff,4.8,16,10.1,3.6,-7.5);point(0xffb6e7,4.2,15,-13.1,3.5,-10.1);
 point(0xb99aff,2.8,10,11.2,1.8,-7.5);point(0xff8fce,2.8,10,-12.6,1.8,-10.1);
 // Lounge seating: low velvet sofas, luminous cushions, and gold-edged cocktail tables.
 for(const z of [-8,0,8]){
  box(2.8,.48,3.15,mat(0x382344,.3,.35,0x28102e),14,.48,z,true);
  box(2.75,1.18,.42,mat(0x70416e,.34,.22,0x35112d),14,1.08,z-1.34,true);
  box(.38,.82,2.65,gold,12.62,.8,z,true);box(.38,.82,2.65,gold,15.38,.8,z,true);
  box(2.2,.16,1.95,mat(0xd58abf,.34,.2,0x57234c),14,1.14,z-.2);
  const table=addMesh(new T.CylinderGeometry(.62,.68,.12,32),mat(0x211a30,.16,.85),11.25,.72,z);
  addMesh(new T.CylinderGeometry(.08,.12,.7,16),gold,11.25,.36,z);
  point(0xd7aaff,1.9,7,12.1,2.2,z);
 }
 // Flash Lounge photo alcove gets a welcoming, brighter seating nook.
 box(2.8,.48,2.6,mat(0x48233f,.3,.3,0x32102c),-16,.48,-10,true);
 box(2.7,1.12,.4,mat(0x8a3d70,.3,.2,0x4d163c),-16,1.05,-11.1,true);
 box(.35,.8,2.25,gold,-17.35,.8,-10,true);box(.35,.8,2.25,gold,-14.65,.8,-10,true);
 box(2.05,.14,1.6,mat(0xe59acb,.35,.18,0x6b2a55),-16,1.12,-10.1);
 point(0xff80c8,3.8,12,-14.1,2.6,-10);point(0x79eaff,2.6,10,-17.5,2.4,-10);
 // Accent fixtures, ceiling constellations, and warm edge lighting
 for(let i=0;i<24;i++){const a=i*Math.PI*2/24,x=Math.cos(a)*19,z=Math.sin(a)*19;addMesh(new T.SphereGeometry(.11,10,8),new T.MeshBasicMaterial({color:vibeColors[vibe][i%4]}),x,7.8,z);}
 point(0xff5cbd,6.5,28,0,5,11);point(0x56dfff,5.5,26,0,4,1);point(0x9c78ff,4.8,24,12,4,-5);point(0xffd28a,3.8,22,-12,4,8);point(0x8cefff,4.2,24,0,6,-14);
 scene.userData.partyBeams=[];
 for(let i=0;i<6;i++){const b=addMesh(new T.CylinderGeometry(.025,.025,9,8),new T.MeshBasicMaterial({color:vibeColors[vibe][i%4],transparent:true,opacity:.07}),-10+i*4,4.8,-2);scene.userData.partyBeams.push(b);}
}
function resize(){if(!renderer||!camera)return;const r=host.getBoundingClientRect();const w=Math.max(1,Math.floor(r.width)),h=Math.max(1,Math.floor(r.height));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function blocked(x,z){if(x<-19.2||x>19.2||z<-21.2||z>34)return true;return colliders.some(c=>Math.abs(x-c.x)<c.rx&&Math.abs(z-c.z)<c.rz);}
function setStatus(s){if(status)status.textContent=s;}
function showMenu(){if(!menu){menu=document.createElement("div");menu.className="ad-new-menu";menu.innerHTML='<div class="ad-new-menu-card"><button type="button" class="ad-new-close" aria-label="Close">×</button><p class="eyebrow">✦ THE VELVET BAR</p><h2>Choose your signature sip.</h2><p>Complimentary virtual zero-proof menu.</p><div class="ad-new-drinks"><button data-drink="0"><strong>Velvet Stardust</strong><small>Berry · citrus · sparkle</small></button><button data-drink="1"><strong>Neon Dream</strong><small>Blue raspberry · lime</small></button><button data-drink="2"><strong>Golden Hour</strong><small>Peach · ginger · fizz</small></button></div><p class="ad-new-message">Your night, your way.</p><small>Virtual experience only — no purchase or payment.</small></div>';host.appendChild(menu);menu.addEventListener("click",e=>{if(e.target===menu||e.target.closest(".ad-new-close")){menu.classList.remove("open");return;}const b=e.target.closest("[data-drink]");if(b){if(heldDrink)camera.remove(heldDrink);heldDrink=addMesh(new T.CylinderGeometry(.16,.19,.42,20),mat([0xc34d91,0x3999cf,0xd69a55][Number(b.dataset.drink)],.15,.3),0,0,0,camera);heldDrink.position.set(.48,-.32,-.85);setStatus(b.querySelector("strong").textContent+" is in your hand. Enjoy the atmosphere!");menu.querySelector(".ad-new-message").textContent="✦ Your virtual drink is ready.";}});}
menu.classList.add("open");}
function interact(){if(menu&&menu.classList.contains("open")){menu.classList.remove("open");return;}const x=camera.position.x,z=camera.position.z;if(Math.hypot(x+12,z-9)<6){showMenu();setStatus("Welcome to the Velvet Bar. Choose a virtual zero-proof drink.");return;}if(Math.hypot(x-14,z+8)<5){setStatus("You found the private lounge. The seating area is ready for you—use SIT / DANCE to settle in.");return;}if(Math.hypot(x,z+16)<7){party=!party;scene.userData.partyBeams.forEach((b,i)=>{b.material.opacity=party ? .72 : .07;b.material.color.setHex(vibeColors[vibe][i%4]);});setStatus(party?"✦ GRAND STAGE PARTY LIGHTS ON!":"Stage lighting returned to lounge mode.");return;}if(Math.hypot(x+16,z+12)<4){setStatus("Welcome to the Flash Lounge photo alcove. This is a visual preview, not a camera capture.");return;}if(Math.hypot(x,z+2)<9){dancing=!dancing;setStatus(dancing?"✦ You're on the dance floor. Enjoy the lights!":"Dance break finished. Keep exploring!");return;}setStatus("Explore the club: Velvet Bar left, mirrored dance floor center, Grand Stage ahead, private lounge right. Walk close and press INTERACT.");}
function sitOrDance(){if(seated){seated=false;camera.position.y=1.68;if(seatOrigin)camera.position.copy(seatOrigin);seatOrigin=null;setStatus("You're back on your feet. The night is yours!");return;}const x=camera.position.x,z=camera.position.z;const stools=[-15,-13,-11,-9].map(sx=>({x:sx,z:9.5,d:Math.hypot(x-sx,z-9.5)})).sort((a,b)=>a.d-b.d);if(stools[0].d<2.1){seatOrigin=camera.position.clone();camera.position.set(stools[0].x,1.08,stools[0].z+.9);yaw=0;seated=true;dancing=false;setStatus("You're seated at the Velvet Bar. Order a zero-proof drink with INTERACT.");return;}if(Math.hypot(x,z+2)<9){dancing=!dancing;seated=false;setStatus(dancing?"✦ Dance mode on! The floor is yours.":"Dance mode off. Take a breather.");return;}setStatus("Walk to one of the stools at the Velvet Bar to sit, or step onto the mirrored dance floor to dance.");}
function applyVibe(next){if(!vibeColors[next])return;vibe=next;if(scene){danceRings.forEach((r,i)=>r.material.color.setHex(vibeColors[vibe][i]));scene.userData.partyBeams.forEach((b,i)=>b.material.color.setHex(vibeColors[vibe][i%4]));scene.background.setHex(next==="neon"?0x020d19:next==="starlight"?0x10152b:0x080a18);lights.forEach((l,i)=>{if(l.color)l.color.setHex(vibeColors[vibe][i%4]);});}document.querySelectorAll("[data-vip-vibe]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.vipVibe===vibe)));const s=document.getElementById("after-dark-status");if(s)s.textContent=vibe.charAt(0).toUpperCase()+vibe.slice(1)+" atmosphere selected.";}
function start(){if(started)return;try{if(!renderer){build();resize();}started=true;last=performance.now();setStatus("✦ Welcome to VIP After Dark — Grand Reopening. Walk toward the Velvet Bar on your left.");const tick=()=>{if(!started)return;frame=requestAnimationFrame(tick);const now=performance.now(),dt=Math.min(.04,(now-last)/1000);last=now;const forward=(seated||dancing)?0:(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y;const side=(seated||dancing)?0:(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x;const len=Math.hypot(forward,side)||1,speed=6*dt,dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)/len*speed,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)/len*speed;if(!blocked(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(!blocked(camera.position.x,camera.position.z+dz))camera.position.z+=dz;camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;camera.position.y=seated?1.08:1.68;if(scene.userData.ball)scene.userData.ball.rotation.y+=dt*.34;danceRings.forEach((r,i)=>r.rotation.z+=dt*(i%2?-.16:.2));if(party)scene.userData.partyBeams.forEach((b,i)=>{b.rotation.x=Math.sin(now*.0006+i)*.5;b.rotation.z=Math.cos(now*.0005+i)*.55;});renderer.render(scene,camera);};tick();}catch(e){started=false;setStatus("The new club could not start: "+(e&&e.message?e.message:"graphics error")+". Try reloading TikNation.");console.error("VIP After Dark build error",e);}}
window.startVipAfterDark3D=start;
window.setVipAfterDarkVibe=applyVibe;
document.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE"&&!e.repeat)interact();if(e.code==="Escape"&&menu)menu.classList.remove("open");});
document.addEventListener("keyup",e=>{keys[e.code]=false;});
canvas.addEventListener("pointerdown",e=>{dragging=true;canvas.setPointerCapture?.(e.pointerId);canvas.dataset.lastX=e.clientX;canvas.dataset.lastY=e.clientY;});
canvas.addEventListener("pointermove",e=>{if(!dragging)return;const dx=e.clientX-Number(canvas.dataset.lastX||e.clientX),dy=e.clientY-Number(canvas.dataset.lastY||e.clientY);canvas.dataset.lastX=e.clientX;canvas.dataset.lastY=e.clientY;yaw-=dx*.004;pitch=Math.max(-1.1,Math.min(1.1,pitch-dy*.003));});
canvas.addEventListener("pointerup",()=>dragging=false);canvas.addEventListener("pointercancel",()=>dragging=false);
const pad=document.getElementById("nocturne-joystick")||document.getElementById("after-dark-pad"),knob=document.getElementById("nocturne-joystick-knob")||document.getElementById("after-dark-knob");if(pad&&knob){let active=false;const reset=()=>{active=false;move.x=move.y=0;knob.style.transform="translate(0,0)";};const update=e=>{const r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),d=Math.hypot(dx,dy),k=Math.min(1,28/(d||1));move.x=dx*k/28;move.y=dy*k/28;knob.style.transform="translate("+move.x*28+"px,"+move.y*28+"px)";};pad.addEventListener("pointerdown",e=>{active=true;pad.setPointerCapture(e.pointerId);update(e);});pad.addEventListener("pointermove",e=>{if(active)update(e);});pad.addEventListener("pointerup",reset);pad.addEventListener("pointercancel",reset);}
document.getElementById("after-dark-interact")?.addEventListener("click",interact);document.getElementById("after-dark-sit-dance")?.addEventListener("click",sitOrDance);
document.getElementById("after-dark-sound")?.addEventListener("click",()=>{const AC=window.AudioContext||window.webkitAudioContext;if(!AC){setStatus("Ambient audio is unavailable in this browser.");return;}if(!audio){audio=new AC();const osc=audio.createOscillator(),gain=audio.createGain();osc.type="sine";osc.frequency.value=110;gain.gain.value=.014;osc.connect(gain);gain.connect(audio.destination);osc.start();document.getElementById("after-dark-sound").textContent="♫ AMBIENCE ON";}else{audio.close();audio=null;document.getElementById("after-dark-sound").textContent="♫ AMBIENCE";}});
document.querySelectorAll("[data-vip-vibe]").forEach(b=>b.addEventListener("click",()=>applyVibe(b.dataset.vipVibe)));
function vipNote(message){const el=document.getElementById("vip-expansion-status");if(el)el.textContent=message;setStatus(message);}
function saveGuestbook(){const input=document.getElementById("vip-guestbook-message"),list=document.getElementById("vip-guestbook-list");if(!input||!list)return;const value=input.value.trim();if(value.length<2){vipNote("Add a short greeting before signing the guestbook.");return;}const entry={message:value.slice(0,180),date:new Date().toLocaleDateString()};let entries=[];try{entries=JSON.parse(localStorage.getItem("tn-vip-guestbook")||"[]");}catch{}entries.unshift(entry);entries=entries.slice(0,12);try{localStorage.setItem("tn-vip-guestbook",JSON.stringify(entries));}catch{}input.value="";renderGuestbook();vipNote("Your greeting was added to this browser's private guestbook.");}
function renderGuestbook(){const list=document.getElementById("vip-guestbook-list");if(!list)return;let entries=[];try{entries=JSON.parse(localStorage.getItem("tn-vip-guestbook")||"[]");}catch{}list.replaceChildren();if(!entries.length){const p=document.createElement("p");p.className="vip-empty-note";p.textContent="The guestbook is waiting for its first hello.";list.appendChild(p);return;}entries.forEach(entry=>{const item=document.createElement("article"),msg=document.createElement("p"),date=document.createElement("small");msg.textContent=entry.message;date.textContent=entry.date+" · saved on this device";item.append(msg,date);list.appendChild(item);});}
function capturePhoto(){const preview=document.getElementById("vip-photo-preview"),link=document.getElementById("vip-photo-download");if(!canvas||!preview||!link)return;try{const url=canvas.toDataURL("image/png");preview.src=url;preview.hidden=false;link.href=url;link.hidden=false;vipNote("Your VIP photo is ready. It captures the current 3D view on this device.");}catch(e){vipNote("The photo could not be captured in this browser. Try again after the venue finishes loading.");}}

document.getElementById("vip-membership-activate")?.addEventListener("click",()=>{try{localStorage.setItem("tn-vip-local-member","yes");}catch{}const badge=document.getElementById("vip-member-status");if(badge)badge.textContent="LOCAL VIP PASS ACTIVE";vipNote("Your local VIP preview pass is active on this device. It is not an account membership.");});
document.querySelectorAll("[data-vip-dance-style]").forEach(b=>b.addEventListener("click",()=>{danceStyle=b.dataset.vipDanceStyle;document.querySelectorAll("[data-vip-dance-style]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));dancing=true;vipNote(b.textContent.trim()+" dance style selected. Step onto the dance floor to enjoy the animation.");}));
document.getElementById("vip-photo-capture")?.addEventListener("click",capturePhoto);
document.getElementById("vip-guestbook-form")?.addEventListener("submit",e=>{e.preventDefault();saveGuestbook();});
renderGuestbook();
try{if(localStorage.getItem("tn-vip-local-member")==="yes"){const badge=document.getElementById("vip-member-status");if(badge)badge.textContent="LOCAL VIP PASS ACTIVE";}}catch{}
document.querySelectorAll("[data-vip-event]").forEach(b=>b.addEventListener("click",()=>vipNote(b.dataset.vipEvent+" selected. This is a preview event; no real booking or broadcast is active.")));
document.querySelectorAll("[data-vip-safety]").forEach(b=>b.addEventListener("click",()=>vipNote(b.dataset.vipSafety+" preview selected. Real reporting, blocking, muting and moderation require connected accounts and are not active in this prototype.")));

window.addEventListener("resize",resize);
document.addEventListener("visibilitychange",()=>{if(document.hidden){started=false;cancelAnimationFrame(frame);}else if(page.classList.contains("active")&&!document.getElementById("after-dark-room")?.classList.contains("hidden"))start();});
if(page.classList.contains("active")&&!document.getElementById("after-dark-room")?.classList.contains("hidden"))start();
})();