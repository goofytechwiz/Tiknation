/* TikNation VIP After Dark — clean, independent first-person 3D venue */
(function(){
"use strict";
const page=document.getElementById("page-after-dark"),host=document.getElementById("after-dark-world"),canvas=document.getElementById("after-dark-canvas"),status=document.getElementById("after-dark-walk-status");
if(!page||!host||!canvas)return;
if(!window.THREE){if(status)status.textContent="The 3D engine is unavailable. Please reload when connected.";return;}
const T=window.THREE;let scene,camera,renderer,raf=0,started=false,yaw=0,pitch=0,drag=false,lastX=0,lastY=0,menu=null,audio=null;
const keys={},move={x:0,y:0},walls=[],lights=[],rings=[];
const vibes={velvet:{bg:0x090b18,fog:0x171225,colors:[0xff4cae,0x9a75ff,0x60e5ff,0xffc78c]},neon:{bg:0x020d18,fog:0x071c2c,colors:[0x00eaff,0x337dff,0xff36ca,0x59ffc2]},starlight:{bg:0x0b1125,fog:0x182443,colors:[0xa9caff,0xd3b2ff,0x7cecff,0xf2d9ff]}};
const material=(color,rough=.4,metal=.3,emissive=0)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive,emissiveIntensity:1.25});
function mesh(geometry,mat,x,y,z,rx=0,ry=0,rz=0,parent=scene){const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function block(w,h,d,mat,x,y,z){return mesh(new T.BoxGeometry(w,h,d),mat,x,y,z);}
function glow(color,intensity,distance,x,y,z){const light=new T.PointLight(color,intensity,distance);light.position.set(x,y,z);scene.add(light);lights.push(light);return light;}
function sign(text,color){const c=document.createElement("canvas");c.width=1024;c.height=256;const g=c.getContext("2d");g.clearRect(0,0,1024,256);g.textAlign="center";g.textBaseline="middle";g.font="900 92px Arial";g.shadowColor=color;g.shadowBlur=35;g.fillStyle=color;g.fillText(text,512,128);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false});}
function build(){
 scene=new T.Scene();scene.background=new T.Color(vibes.velvet.bg);scene.fog=new T.FogExp2(vibes.velvet.fog,.012);
 camera=new T.PerspectiveCamera(72,1,.1,120);camera.position.set(0,1.68,17);
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
 scene.add(new T.HemisphereLight(0xbacbff,0x241326,1.8),new T.AmbientLight(0x8c7da8,.55));
 const floor=material(0x11182a,.18,.78),wall=material(0x171627,.6,.4),trim=material(0xd5b77e,.22,.82,0x4d3213),glass=new T.MeshPhysicalMaterial({color:0x7bc8e7,roughness:.12,metalness:.25,transparent:true,opacity:.18});
 block(42,.5,46,floor,0,-.28,0);block(42,9,1,wall,0,4.2,-22);block(1,9,46,wall,-21,4.2,0);block(1,9,46,wall,21,4.2,0);block(42,.5,46,wall,0,9,0);
 for(let x=-18;x<=18;x+=6){block(.15,8,.2,trim,x,4,-21.4);block(.15,8,.2,trim,x,4,21.4)}
 for(let z=-16;z<=16;z+=8){block(.08,5.8,5.8,glass,-20.4,4,z);block(.08,5.8,5.8,glass,20.4,4,z)}
 for(let x=-16;x<=16;x+=8)block(.16,.18,42,trim,x,8.45,0);
 for(let z=-16;z<=16;z+=8)block(40,.18,.16,trim,0,8.45,z);
 // Entry arch and arrival lighting
 for(const x of [-5.2,5.2])block(.34,5.8,.5,trim,x,2.9,17.4);block(10.7,.32,.55,trim,0,5.8,17.4);mesh(new T.PlaneGeometry(8,1.25),sign("WELCOME TO AFTER DARK","#ffe0f3"),0,4.75,17.12);
 glow(0xff62bb,3.8,18,0,5,12);glow(0x63ddff,2.5,14,0,4,3);
 // Center dance floor and animated concentric rings
 mesh(new T.CylinderGeometry(7.4,7.7,.35,96),material(0x29213d,.2,.75),0,.02,-2);
 mesh(new T.CylinderGeometry(6.8,6.8,.08,96),material(0x111a30,.12,.65,0x172c5b),0,.23,-2);
 for(let i=0;i<4;i++){const r=mesh(new T.TorusGeometry(1.7+i*1.45,.045,10,96),new T.MeshBasicMaterial({color:vibes.velvet.colors[i],transparent:true,opacity:.9}),0,.29+i*.012,-2,Math.PI/2);rings.push(r)}
 const globe=mesh(new T.SphereGeometry(.9,28,22),material(0xe2eaff,.08,1),0,6.7,-2);mesh(new T.SphereGeometry(.92,18,14),new T.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.28}),0,0,0,0,0,0,globe);
 for(let i=0;i<8;i++){const a=i*Math.PI/4,l=new T.SpotLight(vibes.velvet.colors[i%4],65,36,.36,.72,1);l.position.set(Math.cos(a)*13,7.8,Math.sin(a)*13-2);l.target.position.set(0,0,-2);scene.add(l,l.target);lights.push(l)}
 // Stage at far end, with wide LED wall and DJ platform
 mesh(new T.CylinderGeometry(8.2,8.5,.72,64,1,false,Math.PI*.08,Math.PI*.84),material(0x382342,.24,.68),0,.48,-15.2,0,Math.PI,0);
 block(18,5,.5,material(0x171a31,.18,.7),0,4.1,-21.1);mesh(new T.PlaneGeometry(17.4,4.3),sign("THE SHOW STARTS HERE","#a8eaff"),0,4.15,-20.82);
 for(const x of [-9.7,9.7]){block(.45,6,.55,trim,x,3,-20.7);glow(x<0?0xff55b9:0x61eaff,3,12,x,4,-19)}
 block(4.8,1.1,1.4,material(0x11192c,.2,.8),10,1.1,-13.1);block(4.5,.12,.12,material(0x66eaff,.2,.2,0x37dfff),10,1.72,-12.3);
 // Velvet bar: left side near the entrance, unmistakable and easy to reach
 const bx=-10,bz=8.5;block(7,.95,1.35,material(0x292238,.2,.72),bx,1,bz);block(7.3,.16,1.5,trim,bx,1.55,bz);block(7,.12,.1,material(0xff74c8,.2,.2,0xff39b7),bx,.55,bz+.72);
 block(7,3.4,.4,material(0x1b1c30,.4,.6),bx,3.1,-1.2);for(let i=0;i<3;i++){block(7.1,.12,.5,trim,bx,2.1+i*.95,-.88);glow(i===1?0x67eaff:0xff70c4,1.4,7,bx,2.35+i*.95,-.4)}
 mesh(new T.PlaneGeometry(7.6,1.35),sign("THE VELVET BAR  ✦","#ffd2ec"),bx,5.45,bz+1.05);\n // Bright arrival beacon and floor trail make the bar impossible to miss.\n glow(0xff58c8,5.5,20,bx,5.9,bz+1.4);\n for(let i=0;i<5;i++){const marker=mesh(new T.TorusGeometry(.48,.055,8,32),new T.MeshBasicMaterial({color:0xff8bd2}),-2-i*1.35,.045,14-i*1.15,Math.PI/2);rings.push(marker)}\n mesh(new T.PlaneGeometry(3.2,.55),sign("BAR  ←","#ffe2f5"),-3.2,2.6,13.8);
 for(let i=0;i<12;i++){const x=bx-3+i*.54,col=[0x55c8b5,0x9b7cff,0xd98b63,0x6ca9df][i%4];mesh(new T.CylinderGeometry(.13,.15,.5,12),material(col,.2,.25),x,2.48,-.48);mesh(new T.CylinderGeometry(.05,.06,.17,8),material(col,.2,.25),x,2.81,-.48)}
 // stools and a clear approach lane
 for(const z of [-1.4,1,3.4]){mesh(new T.CylinderGeometry(.34,.38,.13,20),material(0x9b588b),-9.2,.9,z);mesh(new T.CylinderGeometry(.07,.1,.8,12),trim,-9.2,.43,z)}
 // Lounge suites on right side
 for(const z of [-7,5]){block(5,.55,2.5,material(0x492642,.55,.2),14,.45,z);block(5,1.2,.35,material(0x96517e,.5,.15),14,1.1,z-1);mesh(new T.CylinderGeometry(.7,.8,.14,32),trim,10.7,.72,z+1.9);glow(0x7bdfff,2.2,8,10.7,1.6,z+1.9)}
 for(const x of [-18,18])for(const z of [-14,-6,2,10]){block(.42,7,.42,trim,x,3.5,z);glow(x<0?0xff5cba:0x6aeaff,1.2,8,x,4,z)}
 // Invisible boundary barriers and feature proximity zones
 walls.push({x:-14,z:1,w:7.3,d:1.7},{x:10,z:-13.1,w:4.9,d:1.6},{x:14,z:-7,w:5.2,d:2.8},{x:14,z:5,w:5.2,d:2.8});
 const grid=new T.GridHelper(42,42,0x594a78,0x302b4b);grid.position.y=.006;scene.add(grid);
}
function resize(){if(!renderer)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
function vibe(name){const p=vibes[name]||vibes.velvet;if(scene){scene.background.setHex(p.bg);scene.fog.color.setHex(p.fog)}lights.forEach((l,i)=>{if(l.color)l.color.setHex(p.colors[i%4])});rings.forEach((r,i)=>r.material.color.setHex(p.colors[i%4]));document.querySelectorAll("[data-vip-vibe]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.vipVibe===name)));const s=document.getElementById("after-dark-status");if(s)s.textContent=name.charAt(0).toUpperCase()+name.slice(1)+" atmosphere selected."}
function blocked(x,z){if(x< -19.1||x>19.1||z< -20.5||z>20.5)return true;return walls.some(w=>Math.abs(x-w.x)<w.w/2+.48&&Math.abs(z-w.z)<w.d/2+.48)}
const drinks=[["Velvet Berry Fizz","Berry · sparkling · zero-proof"],["Starlight Citrus","Citrus · chilled · zero-proof"],["Neon Garden Cooler","Mint · lime · zero-proof"],["Ruby Sunset","Pomegranate · orange · zero-proof"],["Sparkling Water","Bright and refreshing"],["Peach Glow","Peach · bubbles · zero-proof"]];
function showBar(){if(!menu){menu=document.createElement("div");menu.className="ad-new-menu";menu.innerHTML='<div class="ad-new-menu-card"><button type="button" class="ad-new-close" aria-label="Close">×</button><p class="eyebrow">✦ THE VELVET BAR</p><h2>What are we pouring?</h2><p>Choose a virtual zero-proof drink for your night.</p><div class="ad-new-drinks">'+drinks.map((d,i)=>'<button type="button" data-drink="'+i+'"><strong>'+d[0]+'</strong><small>'+d[1]+'</small></button>').join("")+'</div><p class="ad-new-message" aria-live="polite">The bar is open.</p><small>Virtual preview only · no purchase or payment.</small></div>';host.appendChild(menu);menu.addEventListener("click",e=>{if(e.target===menu||e.target.closest(".ad-new-close")){menu.classList.remove("open");return}const b=e.target.closest("[data-drink]");if(b){const d=drinks[Number(b.dataset.drink)];menu.querySelector(".ad-new-message").textContent=d[0]+" is ready. Enjoy your night ✦"}})}menu.classList.add("open")}
function interact(){if(menu&&menu.classList.contains("open")){menu.classList.remove("open");return}const x=camera.position.x,z=camera.position.z;if(Math.hypot(x+6.5,z-8.5)<5.2){showBar();if(status)status.textContent="You're at the Velvet Bar. Choose a virtual drink.";return}if(Math.hypot(x-10,z+13)<4){if(status)status.textContent="DJ booth lights activated. The show stage is ready for a performance.";return}if(Math.hypot(x,z+2)<5.5){rings.forEach(r=>r.material.opacity=.95);if(status)status.textContent="You're on the dance floor. The lights are glowing.";return}if(Math.hypot(x-14,z-5)<5){if(status)status.textContent="Welcome to the VIP lounge.";return}if(status)status.textContent="Explore the room. The huge pink VELVET BAR sign is ahead and to your left."}
function start(){if(started)return;started=true;if(!renderer){try{build();resize()}catch(e){started=false;if(status)status.textContent="The 3D venue could not start on this device. Please reload.";console.error(e);return}}if(status)status.textContent="You're inside VIP After Dark. Walk toward the glowing bar on your left.";const animate=()=>{if(!started)return;raf=requestAnimationFrame(animate);const dt=Math.min(.04,clockDelta());const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y;const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x;const len=Math.hypot(forward,side)||1;const speed=6.2*dt;const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)/len*speed,dz=(-Math.cos(yaw)*forward+Math.sin(yaw)*side)/len*speed;if(!blocked(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(!blocked(camera.position.x,camera.position.z+dz))camera.position.z+=dz;camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;rings.forEach((r,i)=>{r.rotation.z+=dt*(i%2?-.14:.18)});renderer.render(scene,camera)};animate()}
let lastTime=0;function clockDelta(){const now=performance.now(),d=lastTime?Math.min(.04,(now-lastTime)/1000):.016;lastTime=now;return d}
window.startVipAfterDark3D=start;window.setVipAfterDarkVibe=vibe;
document.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE"&&!e.repeat)interact();if(e.code==="Escape"&&menu)menu.classList.remove("open")});
document.addEventListener("keyup",e=>{keys[e.code]=false});
canvas.addEventListener("pointerdown",e=>{if(e.target.closest(".ad-new-menu"))return;drag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture?.(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=Math.max(-1.15,Math.min(1.15,pitch-dy*.0035))});
canvas.addEventListener("pointerup",()=>drag=false);canvas.addEventListener("pointercancel",()=>drag=false);
const pad=document.getElementById("after-dark-pad"),knob=document.getElementById("after-dark-knob");if(pad&&knob){let active=false;const reset=()=>{active=false;move.x=move.y=0;knob.style.transform="translate(0,0)"};pad.addEventListener("pointerdown",e=>{active=true;pad.setPointerCapture(e.pointerId);update(e)});pad.addEventListener("pointermove",e=>{if(active)update(e)});pad.addEventListener("pointerup",reset);pad.addEventListener("pointercancel",reset);function update(e){const r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),d=Math.hypot(dx,dy),scale=Math.min(1,27/(d||1));move.x=dx*scale/27;move.y=dy*scale/27;knob.style.transform="translate("+move.x*27+"px,"+move.y*27+"px)"}}
document.getElementById("after-dark-interact")?.addEventListener("click",interact);
document.getElementById("after-dark-sound")?.addEventListener("click",()=>{if(!audio){const C=window.AudioContext||window.webkitAudioContext;if(!C){if(status)status.textContent="Ambient audio is not supported in this browser.";return}audio=new C();const osc=audio.createOscillator(),gain=audio.createGain();osc.type="sine";osc.frequency.value=110;gain.gain.value=.018;osc.connect(gain);gain.connect(audio.destination);osc.start();document.getElementById("after-dark-sound").textContent="♫ AMBIENCE ON";}else{audio.close();audio=null;document.getElementById("after-dark-sound").textContent="♫ AMBIENCE";}});
document.querySelectorAll("[data-vip-vibe]").forEach(b=>b.addEventListener("click",()=>vibe(b.dataset.vipVibe)));
window.addEventListener("resize",resize);document.addEventListener("visibilitychange",()=>{if(document.hidden){started=false;cancelAnimationFrame(raf)}else if(page.classList.contains("active")&&!document.getElementById("after-dark-room").classList.contains("hidden"))start()});
document.addEventListener("click",e=>{const b=e.target.closest("#after-dark-enter");if(b){requestAnimationFrame(start)}});
if(page.classList.contains("active")&&!document.getElementById("after-dark-room").classList.contains("hidden"))start();
})();