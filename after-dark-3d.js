/* TikNation VIP After Dark — first-person walkable Three.js nightclub */
(function(){
 "use strict";
 const page=document.getElementById("page-after-dark"),host=document.getElementById("after-dark-world"),canvas=document.getElementById("after-dark-canvas"),status=document.getElementById("after-dark-walk-status");
 if(!page||!host||!canvas)return;
 if(!window.THREE){if(status)status.textContent="The 3D engine could not load. Refresh while online.";return;}
 const T=window.THREE;let scene,camera,renderer,clock,active=false,raf=0,yaw=0,pitch=0,drag=false,lx=0,ly=0,discoBall=null,floorRings=[];
 const keys={},move={x:0,y:0},colliders=[],beams=[],wash=[];
 const vipPalettes={
  velvet:{background:0x080914,fog:0x171020,spots:[0xff4ebd,0x8c62ff,0x6b70ff,0xffb0d4,0xb18aff],wash:[0xff4ebd,0x9a55d8,0x725bff,0xff86c7,0xb18aff],rings:[0xff59c9,0xd78bff,0xffb1d8]},
  neon:{background:0x030b18,fog:0x071b2b,spots:[0x00f0ff,0x1c7dff,0xff2bd6,0x65ffb8,0x8d4dff],wash:[0x00eaff,0x267cff,0xff28c8,0x53ffb2,0x9b5cff],rings:[0x00eaff,0xff29d2,0x65ffb8]},
  starlight:{background:0x080d20,fog:0x101a36,spots:[0x9bbdff,0xc8a8ff,0x77e5ff,0xf0d8ff,0x718dff],wash:[0x829fff,0xc3a1ff,0x78dfff,0xe5c9ff,0x8caeff],rings:[0x9bbdff,0xc8a8ff,0x77e5ff]}
 };
 function setVipAfterDarkVibe(name){
  const p=vipPalettes[name]||vipPalettes.velvet;
  if(scene){scene.background.setHex(p.background);if(scene.fog)scene.fog.color.setHex(p.fog);}
  beams.forEach((o,i)=>o.l.color.setHex(p.spots[i%p.spots.length]));
  wash.forEach((o,i)=>o.l.color.setHex(p.wash[i%p.wash.length]));
  floorRings.forEach((r,i)=>r.material.color.setHex(p.rings[i%p.rings.length]));
  const room=document.getElementById("after-dark-room");if(room)room.dataset.vibe=name;
  return !!scene;
 }
 window.setVipAfterDarkVibe=setVipAfterDarkVibe;
 const mat=(color,roughness=.55,metalness=.15,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
 function box(w,h,d,m,x,y,z){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
 function addWall(x,y,z,w,h,d,m){box(w,h,d,m,x,y,z);colliders.push({x,z,w,d});}
 function textPlane(label,color){const c=document.createElement("canvas");c.width=512;c.height=128;const g=c.getContext("2d");g.font="bold 70px Arial";g.textAlign="center";g.fillStyle="#"+color.toString(16).padStart(6,"0");g.shadowColor="#ff64c8";g.shadowBlur=22;g.fillText(label,256,88);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const mesh=new T.Mesh(new T.PlaneGeometry(6,1.5),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide}));return mesh;}
 function spot(x,z,color,phase){const l=new T.SpotLight(color,95,38,.42,.55,1.2);l.position.set(x,10,z);l.target.position.set(x*.35,0,-5);scene.add(l,l.target);beams.push({l,x,z,phase});}
 function build(){
  scene=new T.Scene();scene.background=new T.Color(0x080914);scene.fog=new T.FogExp2(0x111020,.025);
  camera=new T.PerspectiveCamera(72,1,.1,100);camera.position.set(0,1.7,16);
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.shadowMap.enabled=true;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;clock=new T.Clock();
  scene.add(new T.HemisphereLight(0xd9d8ff,0x25152d,1.7),new T.AmbientLight(0x9b80c4,.55));
  const floor=mat(0x17182c,.24,.55);box(38,.5,44,floor,0,-.28,0);
  // Polished dance-floor grid and luminous inlays.
  for(let x=-16;x<=16;x+=4)box(.035,.018,25,mat(0x754b9d,.25,.25,{emissive:0x4a1b80,emissiveIntensity:.7}),x,-.015,4);
  for(let z=-16;z<=16;z+=4)box(34,.018,.035,mat(0x4a648e,.25,.25,{emissive:0x183d79,emissiveIntensity:.7}),0,-.012,z);
  const wall=mat(0x171529,.72,.22),trim=mat(0xb48acb,.25,.6,{emissive:0x6d2b8e,emissiveIntensity:.5}),gold=mat(0xf1c5df,.22,.65,{emissive:0x7a2e71,emissiveIntensity:.35});
  // Perimeter walls; broad front entrance remains open.
  addWall(-18,4,0,1,8,40,wall);addWall(18,4,0,1,8,40,wall);addWall(0,4,-20,36,8,1,wall);
  addWall(-8,4,20,20,8,1,wall);addWall(14,4,20,8,8,1,wall);
  for(let x=-15;x<=15;x+=5){box(.12,7,.18,trim,x,3.6,-19.35);const p=new T.PointLight(x%10?0xff53c1:0x57ddff,2.5,13);p.position.set(x,4,-17);scene.add(p);}
  // Ceiling canopy, suspended trusses and moving light fixtures.
  box(36,.5,40,mat(0x0e1020,.7,.2),0,8.2,0);
  for(const z of [-15,-5,5,15]){box(35,.18,.22,trim,0,7.8,z);for(let x=-15;x<=15;x+=5){const lamp=new T.Mesh(new T.CylinderGeometry(.13,.22,.3,12),mat(0x22243a,.2,.7,{emissive:0x9a4da0,emissiveIntensity:.45}));lamp.position.set(x,7.55,z);scene.add(lamp);}}
  // Main performance stage, raised deck, steps and chrome pole.
  box(15,.85,5.5,mat(0x30213e,.25,.45),0,.42,-13.3);box(15,.16,.18,gold,0,.92,-10.5);
  box(1.1,.25,2.5,mat(0x54325d,.3,.35),0,.95,-9.2);box(1.1,.25,1.7,mat(0x68406d,.3,.35),0,1.1,-8.6);
  const pole=new T.Mesh(new T.CylinderGeometry(.09,.09,5.5,24),mat(0xe4e9f5,.12,.92,{metalness:1}));pole.position.set(0,3.75,-13.2);pole.castShadow=true;scene.add(pole);colliders.push({x:0,z:-13.2,w:.75,d:.75});
  const ring=new T.Mesh(new T.TorusGeometry(2.1,.07,12,64),mat(0xff78d4,.25,.55,{emissive:0xff36b6,emissiveIntensity:1.4}));ring.rotation.x=Math.PI/2;ring.position.set(0,1.02,-13.2);scene.add(ring);
  const sign=textPlane("AFTER DARK",0xffc7ed);sign.scale.set(2.4,1.3,1);sign.position.set(0,5.5,-19.35);scene.add(sign);
  // DJ booth at stage-left with decks and illuminated fascia.
  box(4.5,1.25,1.6,mat(0x24223a,.22,.6),-10,1.1,-11.5);colliders.push({x:-10,z:-11.5,w:4.5,d:1.6});box(4.2,.12,.15,mat(0x78eaff,.2,.2,{emissive:0x27cfff,emissiveIntensity:2}),-10,1.65,-10.65);
  for(let x=-11.3;x<=-8.7;x+=1.3){const deck=new T.Mesh(new T.CylinderGeometry(.42,.42,.09,32),mat(0x090d19,.25,.7));deck.rotation.x=Math.PI/2;deck.position.set(x,1.78,-11.3);scene.add(deck);}
  const djText=textPlane("DJ BOOTH",0x8feeff);djText.scale.set(1.5,.35,1);djText.position.set(-10,2.35,-10.65);scene.add(djText);
  // VIP lounges: upholstered modular sofas, individual cushions, chrome feet and cocktail tables.
  const velvet=mat(0x351d3d,.78,.12),seatLeather=mat(0x87466f,.48,.18),cushionMats=[mat(0xc56b9e,.72,.08),mat(0x6c477f,.72,.08),mat(0x9b6a9c,.72,.08)],chrome=mat(0xcbd5e8,.18,.9,{metalness:1});
  for(const side of [-1,1])for(const z of [-5,4]){
   const x=side*12;
   box(4.5,.42,1.9,velvet,x,.38,z);
   box(4.5,1.05,.34,seatLeather,x,.98,z-.78);
   box(.38,.72,1.85,velvet,x-2.05,.66,z);
   box(.38,.72,1.85,velvet,x+2.05,.66,z);
   box(3.65,.18,1.38,seatLeather,x,.69,z+.12);
   for(let i=0;i<3;i++){
    const cushion=box(1.05,.2,1.12,cushionMats[i],x+(i-1)*1.15,.84,z+.12);cushion.rotation.z=(i-1)*-.025;
    const pillow=box(.78,.72,.22,cushionMats[(i+1)%3],x+(i-1)*1.12,.99,z-.52);pillow.rotation.z=(i-1)*-.08;
   }
   for(const fx of [-1.85,1.85])for(const fz of [-.68,.68]){const foot=new T.Mesh(new T.CylinderGeometry(.055,.07,.32,10),chrome);foot.position.set(x+fx,.12,z+fz);scene.add(foot);}
   colliders.push({x,z,w:4.5,d:2.15});
   const tx=x-side*2.9,tz=z+1.65;
   const table=new T.Mesh(new T.CylinderGeometry(.66,.74,.13,32),gold);table.position.set(tx,.68,tz);scene.add(table);
   const stem=new T.Mesh(new T.CylinderGeometry(.09,.14,.62,16),chrome);stem.position.set(tx,.36,tz);scene.add(stem);
   const base=new T.Mesh(new T.CylinderGeometry(.42,.48,.1,24),chrome);base.position.set(tx,.08,tz);scene.add(base);
   const tabletopGlow=new T.PointLight(side<0?0xff65c8:0x65dfff,1.5,5);tabletopGlow.position.set(tx,1.05,tz);scene.add(tabletopGlow);
   const glow=new T.PointLight(side<0?0xff65c8:0x65dfff,3.2,10);glow.position.set(x,3,z);scene.add(glow);
  }
  // Decorative illuminated privacy screens divide the booths while leaving the walkways open.
  for(const side of [-1,1])for(const z of [-.5,9.2]){
   const x=side*15.1;box(.12,2.8,2.5,mat(0x30203e,.35,.4),x,1.4,z);
   for(let k=0;k<4;k++)box(.16,2.55,.035,mat(0xff9bd8,.28,.3,{emissive:0x9e347e,emissiveIntensity:1.3}),x+side*.09,1.4,z-1+k*.66);
   const finial=new T.PointLight(side<0?0xff65c8:0x65dfff,1.4,5);finial.position.set(x,2.4,z);scene.add(finial);
  }
  // Side corridors connect lounge areas back to the dance floor.
  for(const side of [-1,1]){box(.15,5,18,trim,side*16.2,2.5,1);for(let z=-7;z<=9;z+=4){const lamp=box(.12,.55,.12,mat(0xffffff,.2,.1,{emissive:side<0?0xff48bd:0x54dfff,emissiveIntensity:2}),side*17.25,3,z);lamp.castShadow=false;}}
  // Light wash pools and moving overhead beams.
  const colors=[0xff4ebd,0x6d65ff,0x48ddff,0xffd08a,0xb18aff];
  colors.forEach((c,i)=>{const l=new T.PointLight(c,8,24);l.position.set(-13+i*6.5,4,-2);scene.add(l);wash.push({l,x:-13+i*6.5,phase:i*.9});});
  for(let i=0;i<7;i++)spot(-15+i*5,-5,colors[i%colors.length],i*.8);
  // Mirror-ball centerpiece and luminous dance-floor rings.
  discoBall=new T.Mesh(new T.SphereGeometry(1.05,28,20),mat(0xd9e4f5,.12,.98,{metalness:1}));discoBall.position.set(0,6.65,-1.5);scene.add(discoBall);
  const mirrorWire=new T.Mesh(new T.SphereGeometry(1.075,18,14),new T.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.42}));discoBall.add(mirrorWire);
  const discoPin=new T.Mesh(new T.CylinderGeometry(.035,.035,1.15,10),trim);discoPin.position.set(0,7.55,-1.5);scene.add(discoPin);
  const discoGlow=new T.PointLight(0x9cecff,2.8,18);discoGlow.position.set(0,5.9,-1.5);scene.add(discoGlow);
  for(let i=0;i<3;i++){const ring=new T.Mesh(new T.TorusGeometry(2.1+i*1.25,.035,8,72),new T.MeshBasicMaterial({color:[0xff59c9,0x65e5ff,0xb58cff][i],transparent:true,opacity:.78}));ring.rotation.x=Math.PI/2;ring.position.set(0,.03+i*.012,1);scene.add(ring);floorRings.push(ring);}
  // Fine laser lines cross above the crowd without blocking movement.
  for(let i=0;i<6;i++){const points=[new T.Vector3(-15+i*6,7.15,-7),new T.Vector3((i%2?1:-1)*11,.12,8-(i%3)*5)];const geometry=new T.BufferGeometry().setFromPoints(points);const beam=new T.Line(geometry,new T.LineBasicMaterial({color:[0xff4ebd,0x57ddff,0x9d76ff][i%3],transparent:true,opacity:.48}));scene.add(beam);}
  // Soft haze sheets at ankle height.
  for(let i=0;i<5;i++){const haze=new T.Mesh(new T.PlaneGeometry(15,3),new T.MeshBasicMaterial({color:i%2?0x7b55bd:0x9d3d88,transparent:true,opacity:.045,depthWrite:false,side:T.DoubleSide}));haze.position.set((i-2)*4,.5,-4+i*5);haze.rotation.x=-.12;scene.add(haze);}
  // Keep navigation open between entrance, dance floor, DJ, VIP and stage.
  setVipAfterDarkVibe(document.getElementById("after-dark-room")?.dataset.vibe||"velvet");
  resize();
  if(status)status.textContent="Walkable club ready · drag to look, use the pad to move.";
 }
 function resize(){if(!renderer)return;const w=host.clientWidth||innerWidth,h=host.clientHeight||520;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 function blocked(x,z){if(Math.abs(x)>17||z>18.8||z< -18.8)return true;return colliders.some(c=>Math.abs(x-c.x)<c.w/2+.42&&Math.abs(z-c.z)<c.d/2+.42);}
 function update(dt){const speed=keys.Shift?7.2:4.5;let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y,s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x;const n=Math.hypot(f,s);if(n>1){f/=n;s/=n;}const dir=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),side=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const dx=(dir.x*f+side.x*s)*speed*dt,dz=(dir.z*f+side.z*s)*speed*dt;const nx=camera.position.x+dx,nz=camera.position.z+dz;if(!blocked(nx,camera.position.z))camera.position.x=nx;if(!blocked(camera.position.x,nz))camera.position.z=nz;camera.position.y=1.7;camera.rotation.order="YXZ";camera.rotation.set(pitch,yaw,0,"YXZ");}
 function animate(){if(!active)return;raf=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;update(dt);if(discoBall)discoBall.rotation.y=t*.72;floorRings.forEach((r,i)=>{r.rotation.z=t*(i%2?-.12:.12);r.material.opacity=.52+Math.sin(t*2+i)*.2;});scene.fog.density=.022+Math.sin(t*.4)*.004;beams.forEach(o=>{o.l.target.position.x=Math.sin(t*.65+o.phase)*8;o.l.target.position.z=-5+Math.cos(t*.5+o.phase)*5;o.l.target.updateMatrixWorld();o.l.intensity=82+Math.sin(t*1.8+o.phase)*28;});wash.forEach(o=>{o.l.position.x=o.x+Math.sin(t*.45+o.phase)*2.8;o.l.intensity=6+Math.sin(t*1.7+o.phase)*2.4;});renderer.render(scene,camera);}
 function start(){if(active)return;active=true;clock.start();resize();animate();}
  // Expose an explicit start hook so the age-gate action does not depend only on observers.
  window.startVipAfterDark3D=start;
  if(window.__VIP_AFTER_DARK_START_REQUESTED)requestAnimationFrame(start);
  if(window.ResizeObserver){const roomResize=new ResizeObserver(()=>{if(!document.getElementById("after-dark-room").classList.contains("hidden"))resize();});roomResize.observe(host);}
 function stop(){active=false;if(raf)cancelAnimationFrame(raf);raf=0;}
 window.addEventListener("keydown",e=>{if(!active)return;keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();});
 window.addEventListener("keyup",e=>keys[e.code]=false);
 canvas.addEventListener("click",()=>{if(!matchMedia("(pointer:coarse)").matches&&canvas.requestPointerLock)canvas.requestPointerLock();});
 document.addEventListener("mousemove",e=>{if(!active||document.pointerLockElement!==canvas)return;yaw-=e.movementX*.0022;pitch=Math.max(-.9,Math.min(.9,pitch-e.movementY*.0018));});
 canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")return;drag=true;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener("pointermove",e=>{if(!drag||e.pointerType==="mouse")return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;yaw-=dx*.004;pitch=Math.max(-.9,Math.min(.9,pitch-dy*.003));});
 canvas.addEventListener("pointerup",()=>drag=false);canvas.addEventListener("pointercancel",()=>drag=false);
 const pad=document.getElementById("after-dark-pad"),knob=document.getElementById("after-dark-knob");let pid=null;
 function padMove(e){const r=pad.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.34),y=(e.clientY-r.top-r.height/2)/(r.height*.34),n=Math.hypot(x,y);if(n>1){x/=n;y/=n;}move.x=x;move.y=y;if(knob)knob.style.transform="translate("+x*22+"px,"+y*22+"px)";}
 if(pad){pad.addEventListener("pointerdown",e=>{e.preventDefault();pid=e.pointerId;pad.setPointerCapture(pid);padMove(e);});pad.addEventListener("pointermove",e=>{if(e.pointerId===pid)padMove(e);});const release=e=>{if(e.pointerId!==pid)return;pid=null;move.x=move.y=0;if(knob)knob.style.transform="translate(0,0)";};pad.addEventListener("pointerup",release);pad.addEventListener("pointercancel",release);}
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else if(page.classList.contains("active")&&!document.getElementById("after-dark-room").classList.contains("hidden"))start();});
 new MutationObserver(()=>{if(page.classList.contains("active")&&!document.getElementById("after-dark-room").classList.contains("hidden")){start();setTimeout(resize,80);}else stop();}).observe(page,{attributes:true,attributeFilter:["class"]});
 new MutationObserver(()=>{if(!document.getElementById("after-dark-room").classList.contains("hidden")){start();setTimeout(resize,80);}else stop();}).observe(document.getElementById("after-dark-room"),{attributes:true,attributeFilter:["class"]});
 window.addEventListener("resize",resize);
 try{build();if(page.classList.contains("active")&&!document.getElementById("after-dark-room").classList.contains("hidden"))start();}catch(e){console.error("[VIP After Dark 3D]",e);if(status)status.textContent="3D startup error: "+(e&&e.message?e.message:"unknown browser error");}
})();