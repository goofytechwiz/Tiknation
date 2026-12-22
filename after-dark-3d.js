/* TikNation — VIP After Dark / new venue build */
(function(){
"use strict";
const page=document.getElementById("page-after-dark"),host=document.getElementById("after-dark-world"),canvas=document.getElementById("after-dark-canvas"),status=document.getElementById("after-dark-walk-status");
if(!page||!host||!canvas||!window.THREE)return;
const T=window.THREE;
let scene,camera,renderer,clock,active=false,raf=0,yaw=0,pitch=0,drag=false,lx=0,ly=0,barMenu=null,heldDrink=null,ambient=null;
const keys={},move={x:0,y:0},colliders=[],spots=[],rings=[],wash=[];
const palettes={velvet:{bg:0x080b18,fog:0x101326,colors:[0xff4fae,0x9a6cff,0x63dff5,0xffc58b]},neon:{bg:0x030d1a,fog:0x071a2c,colors:[0x00eaff,0x347cff,0xff36cb,0x60ffba]},starlight:{bg:0x0a1024,fog:0x172342,colors:[0xa7c8ff,0xc9aaff,0x79eaff,0xf0d9ff]}};
const mat=(c,r=.42,m=.35,e=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e,emissiveIntensity:e?1.15:0});
function add(geo,m,x,y,z,rx=0,ry=0,rz=0,parent=scene){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function box(w,h,d,m,x,y,z){return add(new T.BoxGeometry(w,h,d),m,x,y,z);}
function point(c,i,d,x,y,z){const l=new T.PointLight(c,i,d);l.position.set(x,y,z);scene.add(l);wash.push(l);return l;}
function label(text,color="#ffe5f5",w=1024,h=256){const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.clearRect(0,0,w,h);g.textAlign="center";g.textBaseline="middle";g.font="900 76px Arial";g.shadowColor=color;g.shadowBlur=30;g.fillStyle=color;g.fillText(text,w/2,h/2);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide});}
function build(){
scene=new T.Scene();scene.background=new T.Color(palettes.velvet.bg);scene.fog=new T.FogExp2(palettes.velvet.fog,.018);
camera=new T.PerspectiveCamera(70,1,.1,120);camera.position.set(0,1.7,14);
renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;clock=new T.Clock();
scene.add(new T.HemisphereLight(0xb7c9ff,0x201126,1.7),new T.AmbientLight(0x9d8bbd,.5));
const floor=mat(0x111626,.19,.72);box(42,.5,46,floor,0,-.28,0);
const wall=mat(0x111827,.65,.42),edge=mat(0xb8a3d9,.24,.78,0x6a4b9d),gold=mat(0xd9b77b,.2,.85,0x65421c),glass=new T.MeshPhysicalMaterial({color:0x4d7b9a,roughness:.12,metalness:.45,transparent:true,opacity:.24});
box(42,9,1,wall,0,4.3,-22);box(1,9,46,wall,-21,4.3,0);box(1,9,46,wall,21,4.3,0);box(42,.5,46,mat(0x0a0d18,.6,.3),0,9,0);
for(const x of [-18,-12,-6,0,6,12,18]){box(.16,8,.25,edge,x,4,-21.35);box(.16,8,.25,edge,x,4,21.35);}
for(const side of [-1,1]){
for(let z=-16;z<=16;z+=8){box(.18,6.5,.22,edge,side*20.2,3.4,z);const win=box(.08,5.7,6,glass,side*20.08,3.5,z);win.castShadow=false;}
}
// Floating ceiling trusses and architectural light rails.
for(const z of [-16,-8,0,8,16])box(40,.18,.22,edge,0,8.45,z);
for(const x of [-16,-8,0,8,16])box(.18,.18,42,edge,x,8.45,0);
// Arrival portal, facing the first-person entrance.
for(const x of [-5.2,5.2]){box(.34,5.8,.55,gold,x,2.9,17.7);point(x<0?0xff70bd:0x62ddff,2.5,9,x,4.7,17);}
box(10.7,.32,.6,gold,0,5.75,17.7);
const welcome=add(new T.PlaneGeometry(8,1.35),label("THE NIGHT IS YOURS","#ffe2f5"),0,4.75,17.36);welcome.material.depthWrite=false;
// Central circular dance floor.
const deck=add(new T.CylinderGeometry(7.4,7.7,.32,96),mat(0x20243a,.2,.72),0,.03,-2);
const dance=add(new T.CylinderGeometry(6.85,6.85,.08,96),mat(0x111a2d,.16,.65,0x132c55),0,.22,-2);
for(let i=0;i<4;i++){const r=add(new T.TorusGeometry(2.1+i*1.3,.045,10,96),new T.MeshBasicMaterial({color:[0xff58bb,0x6be7ff,0x9b7cff,0xffd08c][i],transparent:true,opacity:.9}),0,.29+i*.01,-2,Math.PI/2);rings.push(r);}
for(let a=0;a<24;a++){const ang=a*Math.PI/12;const x=Math.cos(ang)*6.9,z=-2+Math.sin(ang)*6.9;add(new T.BoxGeometry(.55,.045,.12),mat(0x6ceaff,.22,.2,0x42cfff),x,.27,z,0,-ang,0);}
// Central mirror globe and overhead canopy.
const globe=add(new T.SphereGeometry(.92,32,24),mat(0xdce8ff,.08,1),0,6.75,-2);const wire=add(new T.SphereGeometry(.94,18,14),new T.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.3}),0,0,0,0,0,0,globe);
for(let i=0;i<8;i++){const a=i*Math.PI/4;const beam=new T.SpotLight(palettes.velvet.colors[i%4],75,38,.34,.7,1.1);beam.position.set(Math.cos(a)*13,7.8,Math.sin(a)*13-2);beam.target.position.set(0,0,-2);scene.add(beam,beam.target);spots.push({beam,a});}
// Main performance stage: wide, shallow, elegant and clearly visible.
const stage=add(new T.CylinderGeometry(8.2,8.5,.75,64,1,false,Math.PI*.08,Math.PI*.84),mat(0x33213f,.24,.65),0,.48,-15.4,0,Math.PI,0);
box(15,.16,.28,gold,0,.93,-12.2);
const backdrop=box(18,5,.45,mat(0x13162b,.18,.7),0,4.2,-21.05);
const ledCanvas=document.createElement("canvas");ledCanvas.width=900;ledCanvas.height=260;const led=ledCanvas.getContext("2d");const ledTex=new T.CanvasTexture(ledCanvas);ledTex.colorSpace=T.SRGBColorSpace;
const ledPlane=add(new T.PlaneGeometry(17.2,4.35),new T.MeshBasicMaterial({map:ledTex}),0,4.15,-20.78);
const stageTitle=add(new T.PlaneGeometry(6.8,1),label("AFTER DARK","#ffd9ee"),0,6.75,-20.7);
for(const x of [-9.7,9.7]){box(.5,6,.6,gold,x,3,-20.7);point(x<0?0xff55ba:0x66dfff,3,12,x,4,-19.8);}
// Side VIP suites with low modular couches and table lights.
const sofa=mat(0x43233f,.55,.18),seat=mat(0x8a4a78,.5,.15);
for(const side of [-1,1])for(const z of [-7,5]){
const x=side*14;
box(5,.55,2.5,sofa,x,.45,z);box(5,1.25,.35,seat,x,1.1,z-1.05);
box(.38,.9,2.5,sofa,x-2.3,.7,z);box(.38,.9,2.5,sofa,x+2.3,.7,z);
for(let k=0;k<3;k++)box(1.35,.2,1.65,seat,x+(k-1)*1.48,.83,z+.12);
const table=add(new T.CylinderGeometry(.7,.8,.14,32),gold,x-side*3.3,.72,z+1.9);
point(side<0?0xff63bd:0x68dfff,2.2,7,x-side*3.3,1.5,z+1.9);
colliders.push({x,z,w:5.2,d:2.8});
}
// New bar: immediately visible on the left as guests enter, with backlit shelves.
const barX=-14,barZ=1;
box(7,.95,1.4,mat(0x272236,.2,.7),barX,1,barZ);box(7.3,.16,1.55,gold,barX,1.55,barZ);
box(7,.12,.09,mat(0xff77c7,.2,.2,0xff39b7),barX,.55,barZ+.72);
box(7.4,3.4,.4,mat(0x1b1c30,.4,.6),barX,3.1,-1.2);
for(let j=0;j<3;j++){box(7.1,.12,.55,gold,barX,2.1+j*.95,-.86);point(j===1?0x65eaff:0xff75c7,1.3,6,barX,2.3+j*.95,-.45);}
const barSign=add(new T.PlaneGeometry(6.2,1.05),label("THE VELVET ROOM BAR","#ffd4ed"),barX,5.1,-.92);
for(let i=0;i<12;i++){const x=barX-3+i*.53;const color=[0x55c8b5,0x9b7cff,0xd98b63,0x6ca9df][i%4];add(new T.CylinderGeometry(.12,.14,.48,12),mat(color,.2,.25),x,2.48,-.48);add(new T.CylinderGeometry(.05,.06,.16,8),mat(color,.2,.25),x,2.78,-.48);}
const bartender=new T.Group();bartender.position.set(-14,0,-.1);scene.add(bartender);
add(new T.CylinderGeometry(.46,.55,1.35,18),mat(0xe8dce8,.6,.05),0,2.05,0,0,0,0,bartender);
add(new T.CylinderGeometry(.49,.57,.82,18),mat(0x24172e,.6,.1),0,2,-.03,0,0,0,bartender);
add(new T.SphereGeometry(.34,18,14),mat(0xc98c72,.8,.02),0,3,0,0,0,0,bartender);
for(const s of [-1,1])add(new T.CylinderGeometry(.13,.17,.9,12),mat(0xe8dce8,.6,.05),s*.55,2.05,0,0,0,s*.22,bartender);
colliders.push({x:-14,z:1,w:7.3,d:1.7});
// Entrance-side bar stools and interaction approach remain clear.
for(const z of [-1.2,1,3.2]){add(new T.CylinderGeometry(.34,.38,.13,20),seat,-9.3,.9,z);add(new T.CylinderGeometry(.07,.1,.78,12),gold,-9.3,.43,z);add(new T.CylinderGeometry(.34,.38,.09,20),gold,-9.3,.08,z);colliders.push({x:-9.3,z,w:.75,d:.75});}
// DJ console on stage-right.
box(4.6,1.2,1.45,mat(0x161b2d,.2,.75),10,1.05,-13.3);box(4.3,.12,.12,mat(0x63eaff,.2,.2,0x28dfff),10,1.68,-12.5);colliders.push({x:10,z:-13.3,w:4.7,d:1.6});
const djSign=add(new T.PlaneGeometry(3.2,.65),label("DJ / LIVE SET","#9fefff"),10,2.35,-12.45);
// High architectural columns and warm floor-edge guides.
for(const x of [-18,18])for(const z of [-14,-6,2,10]){box(.4,7,.4,edge,x,3.5,z);point(x<0?0xff5cba:0x6aeaff,1.1,7,x,4,z);}
for(let i=0;i<9;i++){const x=-16+i*4;box(2.2,.045,.12,mat(0x8e73bd,.2,.2,0x5c3b96),x,.02,18.6);}
point(0xff65bf,3.4,18,0,5,7);point(0x65dfff,2.8,16,0,4,-4);
applyVibe(document.getElementById("after-dark-room")?.dataset.vibe||"velvet");
resize();
}
function applyVibe(name){const p=palettes[name]||palettes.velvet;if(scene){scene.background.setHex(p.bg);scene.fog.color.setHex(p.fog);}spots.forEach((s,i)=>s.beam.color.setHex(p.colors[i%4]));rings.forEach((r,i)=>r.material.color.setHex(p.colors[i%4]));document.getElementById("after-dark-room").dataset.vibe=name;return !!scene;}
window.setVipAfterDarkVibe=applyVibe;
function resize(){if(!renderer)return;const w=host.clientWidth||innerWidth,h=host.clientHeight||540;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function blocked(x,z){if(Math.abs(x)>19.2||z>20||z< -20)return true;return colliders.some(c=>Math.abs(x-c.x)<c.w/2+.45&&Math.abs(z-c.z)<c.d/2+.45);}
const zones=[{id:"bar",x:-10.5,z:1,r:3.4,ready:"At the bar — press E to browse the virtual drinks.",done:"Your virtual drink is ready. Enjoy your night."},{id:"dj",x:7.5,z:-10.4,r:3.2,ready:"Press E to activate the DJ light show.",done:"DJ lights are moving across the room."},{id:"vip",x:13,z:5,r:3.3,ready:"Press E to activate the VIP suite lighting.",done:"VIP suite lighting is on."},{id:"dance",x:0,z:-2,r:5.2,ready:"Press E to activate the dance-floor pulse.",done:"The dance floor is glowing."}];
let nearby=null;const done={};
const drinks=[["Velvet Berry Fizz","Berry · sparkling · zero-proof","berry"],["Starlight Citrus","Citrus · chilled · zero-proof","citrus"],["Neon Garden Cooler","Mint · lime · zero-proof","garden"],["Ruby Sunset","Pomegranate · orange · zero-proof","ruby"],["Sparkling Water","Bright and refreshing","water"],["Peach Glow","Peach · bubbles · zero-proof","peach"]];
function makeMenu(){if(barMenu)return;barMenu=document.createElement("div");barMenu.className="ad-new-menu";barMenu.innerHTML='<div class="ad-new-menu-card"><button class="ad-new-close" type="button" aria-label="Close">×</button><p class="eyebrow">✦ THE VELVET ROOM BAR</p><h2>What are we pouring?</h2><p>Choose a virtual zero-proof drink. Your bartender will prepare it for your night.</p><div class="ad-new-drinks">'+drinks.map(d=>'<button type="button" data-drink="'+d[2]+'"><strong>'+d[0]+'</strong><small>'+d[1]+'</small></button>').join("")+'</div><p class="ad-new-message" aria-live="polite">The bar is open.</p><small>Virtual experience only · no purchase or payment.</small></div>';host.appendChild(barMenu);barMenu.addEventListener("click",e=>{if(e.target===barMenu||e.target.closest(".ad-new-close")){barMenu.classList.remove("open");return;}const b=e.target.closest("[data-drink]");if(b)order(b.dataset.drink);});}
function openMenu(){makeMenu();barMenu.classList.add("open");}
function order(id){const d=drinks.find(x=>x[2]===id);if(!d)return;if(heldDrink)camera.remove(heldDrink);const colors={berry:0xd93f87,citrus:0xffcf58,garden:0x51cfae,ruby:0xd94a52,water:0x9de9ff,peach:0xffa86e};const g=new T.Group();add(new T.CylinderGeometry(.11,.08,.29,20,1,true),new T.MeshPhysicalMaterial({color:0xf4f4ff,roughness:.08,transparent:true,opacity:.32,transmission:.5}),0,0,0,0,0,0,g);add(new T.CylinderGeometry(.078,.068,.14,18),mat(colors[id],.18,.08,colors[id]),0,-.035,0,0,0,0,g);add(new T.CylinderGeometry(.009,.009,.3,8),mat(0xffe9f7,.25,.05),.035,.16,0,0,0,-.13,g);g.position.set(.42,-.34,-.72);camera.add(g);heldDrink=g;barMenu.querySelector(".ad-new-message").textContent="✦ "+d[0]+" served. Your bartender gives you a smile.";done.bar=true;if(status)status.textContent=d[0]+" is served — enjoy the club!";}
function interact(){if(!nearby){status.textContent="Walk closer to the bar, DJ booth, VIP suite or dance floor to interact.";return;}if(nearby.id==="bar"){openMenu();return;}done[nearby.id]=!done[nearby.id];if(status)status.textContent=done[nearby.id]?nearby.done:nearby.ready;}
function update(dt){if(barMenu?.classList.contains("open"))return;const speed=keys.Shift?7:4.6;let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y,s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x,n=Math.hypot(f,s);if(n>1){f/=n;s/=n;}const dir=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),side=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const dx=(dir.x*f+side.x*s)*speed*dt,dz=(dir.z*f+side.z*s)*speed*dt,nx=camera.position.x+dx,nz=camera.position.z+dz;if(!blocked(nx,camera.position.z))camera.position.x=nx;if(!blocked(camera.position.x,nz))camera.position.z=nz;camera.position.y=1.7;camera.rotation.order="YXZ";camera.rotation.set(pitch,yaw,0,"YXZ");nearby=zones.find(z=>Math.hypot(camera.position.x-z.x,camera.position.z-z.z)<z.r)||null;if(status)status.textContent=nearby?(done[nearby.id]?nearby.done:nearby.ready):"Explore the room · W A S D / move pad · E interact · drag to look.";}
function animate(){if(!active)return;raf=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;update(dt);if(led){led.clearRect(0,0,900,260);const gr=led.createLinearGradient(0,0,900,260);gr.addColorStop(0,"#101326");gr.addColorStop(.5,"#51234e");gr.addColorStop(1,"#0b2638");led.fillStyle=gr;led.fillRect(0,0,900,260);led.textAlign="center";led.font="900 42px Arial";led.fillStyle="#ffe5f5";led.shadowColor="#ff58bb";led.shadowBlur=22;led.fillText("THE NIGHT IS YOURS",450,65);led.shadowBlur=0;for(let i=0;i<60;i++){const h=18+Math.abs(Math.sin(t*2+i*.46))*112;led.fillStyle=["#ff58bb","#9a7cff","#64e8ff","#ffcf8b"][i%4];led.fillRect(12+i*14.8,225-h,9,h);}ledTex.needsUpdate=true;}globe.rotation.y=t*.7;rings.forEach((r,i)=>{r.rotation.z=t*(i%2?-.15:.15);r.material.opacity=.62+Math.sin(t*2+i)*.2;});spots.forEach((s,i)=>{s.beam.intensity=70+Math.sin(t*1.4+i)*18;s.beam.target.position.x=Math.sin(t*.42+s.a)*8;s.beam.target.position.z=-5+Math.cos(t*.5+s.a)*5;s.beam.target.updateMatrixWorld();});wash.forEach((l,i)=>{l.intensity=1.1+Math.sin(t*1.2+i)*.25;});renderer.render(scene,camera);}
function start(){if(active)return;active=true;clock.start();resize();animate();}
function stop(){active=false;if(raf)cancelAnimationFrame(raf);raf=0;}
window.startVipAfterDark3D=start;if(window.__VIP_AFTER_DARK_START_REQUESTED)requestAnimationFrame(start);
if(window.ResizeObserver){const ro=new ResizeObserver(()=>{if(!document.getElementById("after-dark-room").classList.contains("hidden"))resize();});ro.observe(host);}
window.addEventListener("resize",resize);
window.addEventListener("keydown",e=>{if(!active)return;if(e.code==="Escape"&&barMenu?.classList.contains("open")){barMenu.classList.remove("open");return;}if(e.code==="KeyE"&&!e.repeat){if(barMenu?.classList.contains("open"))barMenu.classList.remove("open");else interact();return;}if(e.code==="KeyM"&&!e.repeat){if(!ambient){const C=window.AudioContext||window.webkitAudioContext;if(C){ambient=new C();const o=ambient.createOscillator(),g=ambient.createGain();o.type="sine";o.frequency.value=55;g.gain.value=.018;o.connect(g).connect(ambient.destination);o.start();ambient._osc=o;ambient._gain=g;}}else if(ambient.state==="running")ambient.suspend();else ambient.resume();return;}keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();});
window.addEventListener("keyup",e=>keys[e.code]=false);
canvas.addEventListener("click",()=>{if(!matchMedia("(pointer:coarse)").matches&&canvas.requestPointerLock)canvas.requestPointerLock();});
document.addEventListener("mousemove",e=>{if(!active||document.pointerLockElement!==canvas)return;yaw-=e.movementX*.0022;pitch=Math.max(-.85,Math.min(.85,pitch-e.movementY*.0018));});
canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")return;drag=true;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener("pointermove",e=>{if(!drag||e.pointerType==="mouse")return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;yaw-=dx*.004;pitch=Math.max(-.85,Math.min(.85,pitch-dy*.003));});
canvas.addEventListener("pointerup",()=>drag=false);canvas.addEventListener("pointercancel",()=>drag=false);
const pad=document.getElementById("after-dark-pad"),knob=document.getElementById("after-dark-knob");let pid=null;
function padMove(e){const r=pad.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.34),y=(e.clientY-r.top-r.height/2)/(r.height*.34),n=Math.hypot(x,y);if(n>1){x/=n;y/=n;}move.x=x;move.y=y;if(knob)knob.style.transform="translate("+x*22+"px,"+y*22+"px)";}
if(pad){pad.addEventListener("pointerdown",e=>{e.preventDefault();pid=e.pointerId;pad.setPointerCapture(pid);padMove(e);});pad.addEventListener("pointermove",e=>{if(e.pointerId===pid)padMove(e);});const release=e=>{if(e.pointerId!==pid)return;pid=null;move.x=move.y=0;if(knob)knob.style.transform="translate(0,0)";};pad.addEventListener("pointerup",release);pad.addEventListener("pointercancel",release);}
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else if(page.classList.contains("active")&&!document.getElementById("after-dark-room").classList.contains("hidden"))start();});
new MutationObserver(()=>{if(page.classList.contains("active")&&!document.getElementById("after-dark-room").classList.contains("hidden")){start();setTimeout(resize,80);}else stop();}).observe(page,{attributes:true,attributeFilter:["class"]});
new MutationObserver(()=>{if(!document.getElementById("after-dark-room").classList.contains("hidden")){start();setTimeout(resize,80);}else stop();}).observe(document.getElementById("after-dark-room"),{attributes:true,attributeFilter:["class"]});
try{build();if(page.classList.contains("active")&&!document.getElementById("after-dark-room").classList.contains("hidden"))start();}catch(e){console.error("[VIP After Dark]",e);if(status)status.textContent="3D startup error: "+(e?.message||"unknown browser error");}
})();