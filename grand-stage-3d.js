/* TikNation Grand Stage — real-time walkable Three.js venue */
(function(){
  "use strict";
  const page=document.getElementById("page-entertainment");
  if(!page)return;
  const host=document.getElementById("grand-stage-world");
  const canvas=document.getElementById("grand-stage-canvas");
  const status=document.getElementById("grand-stage-status");
  if(!host||!canvas||!window.THREE){if(status)status.textContent="The 3D engine could not load. Check your connection and refresh.";return;}
  const THREE=window.THREE;
  let renderer,scene,camera,clock,raf=0,active=false,dragging=false,lastX=0,lastY=0,yaw=0,pitch=0;
  let move={x:0,y:0},keys={},lookPointer=null;
  const colliders=[];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function material(color,roughness=.75,metalness=.05,extra={}){return new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});}
  function box(w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
  function addCollider(x,z,w,d){colliders.push({x,z,w,d});}
  function beam(a,b,color,intensity,angle=Math.PI/7){const l=new THREE.SpotLight(color,intensity,48,angle,.55,1.25);l.position.set(...a);l.target.position.set(...b);l.castShadow=false;scene.add(l,l.target);return l;}
  function makeRibbedCurtain(x,z,w,h,side){box(w,h,.38,material(0x17131f,.94),x,h/2+1,z);for(let i=0;i<18;i++){box(.10,h+.03,.18,material(i%2?0x302337:0x211a2b,.92),x-w/2+.12+i*(w-.24)/17,h/2+1,z-.22);}}
  function build(){
    scene=new THREE.Scene();scene.background=new THREE.Color(0x171d30);scene.fog=new THREE.FogExp2(0x252b40,.0045);
    camera=new THREE.PerspectiveCamera(72,1,.1,180);camera.position.set(0,1.72,13.5);
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.65;
    clock=new THREE.Clock();
    scene.add(new THREE.HemisphereLight(0xe3edff,0x51445f,2.25));
    const ambient=new THREE.AmbientLight(0xb4c5ff,.9);scene.add(ambient);
    const stageFill=new THREE.DirectionalLight(0xffe5ce,2.1);stageFill.position.set(0,18,-12);scene.add(stageFill);
    const audienceFill=new THREE.DirectionalLight(0x9fcaff,.85);audienceFill.position.set(0,12,12);scene.add(audienceFill);
    const floorMat=material(0x45485a,.28,.32);
    const floor=box(54,.35,76,floorMat,0,-.22,-9);floor.receiveShadow=true;
    const floorGrid=new THREE.GridHelper(54,54,0x444457,0x30303f);floorGrid.position.set(0,-.035,-9);floorGrid.material.transparent=true;floorGrid.material.opacity=.13;scene.add(floorGrid);
    const wall=material(0x303448,.84),dark=material(0x171c2b,.82),gold=material(0xd7b77f,.38,.48),steel=material(0x78849c,.35,.62);
    // Auditorium walls and upper balcony galleries.
    box(1,12,76,wall,-27,5.8,-9);box(1,12,76,wall,27,5.8,-9);
    box(54,12,1,wall,0,5.8,29);box(54,12,1,dark,0,5.8,-47);
    for(let side of [-1,1]){
      box(9,.55,35,material(0x252633,.75),side*22,5,-8);
      box(9,.25,35,gold,side*22,4.68,-8);
      for(let z=-23;z<8;z+=3)box(8,.16,.13,steel,side*22,4.35,z);
      for(let z=-24;z<12;z+=5){const s=box(.15,2.4,.15,gold,side*17.8,3.5,z);s.castShadow=false;}
    }
    // Stage platform and broad empty deck.
    const deck=box(25,1.1,11,material(0x454457,.28,.28),0,.65,-21);deck.position.y=.65;deck.castShadow=true;const accessRamp=new THREE.Mesh(new THREE.BoxGeometry(8,.18,4.15),material(0x343340,.38,.2));accessRamp.position.set(0,.59,-13.45);accessRamp.rotation.x=.30;accessRamp.receiveShadow=true;accessRamp.castShadow=true;scene.add(accessRamp);
    box(25,.12,.25,gold,0,1.22,-26.5);box(25,.12,.25,gold,0,1.22,-15.5);
    // Finished performance surface: illuminated fascia, clean edge lines and a central light runway.
    box(25,1.0,.32,material(0x272a3b,.3,.42,{emissive:0x242b55,emissiveIntensity:.65}),0,.62,-26.42);
    box(24.5,.08,.12,material(0xffdca0,.25,.25,{emissive:0xffbd68,emissiveIntensity:2.2}),0,1.27,-26.22);
    for(const side of [-1,1]){
      box(.12,.06,10.1,material(side<0?0x9cecff:0xff9fd0,.22,.15,{emissive:side<0?0x4abfff:0xff4f9d,emissiveIntensity:2.4}),side*12.25,1.24,-21);
      const edgeGlow=new THREE.PointLight(side<0?0x76dfff:0xff8fc9,3.2,18);edgeGlow.position.set(side*11.7,2.2,-21);scene.add(edgeGlow);
    }
    for(let i=0;i<7;i++){
      const x=-9+i*3;
      const inset=box(.035,.025,7.6,material(i%2?0x9feaff:0xffc9ed,.2,.1,{emissive:i%2?0x65cfff:0xff8ac8,emissiveIntensity:1.8}),x,1.22,-21);
      inset.castShadow=false;
    }
    // Broad stage wash keeps the performance area readable on mobile screens.
    for(const [x,c] of [[-8,0x8bdcff],[-3,0xffb9d8],[3,0xb7ffe8],[8,0xffd58c]]){
      const wash=new THREE.PointLight(c,4.5,24);wash.position.set(x,5.2,-19.5);scene.add(wash);
    }

    for(let x=-11;x<=11;x+=2.2){const light= new THREE.PointLight(0xb6a1ff,.45,4);light.position.set(x,1.15,-15.2);scene.add(light);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),new THREE.MeshBasicMaterial({color:0xe5d9ff}));bulb.position.copy(light.position);scene.add(bulb);}
    // Proscenium columns, arch and velvet curtains.
    box(1.2,12,1.1,material(0x302b39,.5),-13,6,-20);box(1.2,12,1.1,material(0x302b39,.5),13,6,-20);
    box(27,1.3,1.2,material(0x34303d,.48),0,11.5,-20);
    makeRibbedCurtain(-11.2,-19.1,3.4,9.6,"l");makeRibbedCurtain(11.2,-19.1,3.4,9.6,"r");
    // Large LED wall with subtle animated color wash.
    const ledMat=new THREE.MeshStandardMaterial({color:0x43527b,emissive:0x536fca,emissiveIntensity:2.4,roughness:.24,metalness:.08});
    box(19,7.6,.5,dark,0,6.2,-27.1);
    const led=box(18.2,6.9,.12,ledMat,0,6.2,-26.78);const ledTitle=makeText("TIKNATION",0xe9dcff);ledTitle.scale.set(3.1,3.1,1);ledTitle.position.set(0,6.4,-26.67);scene.add(ledTitle);const ledSubtitle=makeText("THE WORLD IS YOURS",0x9ceee5);ledSubtitle.scale.set(1.15,.75,1);ledSubtitle.position.set(0,4.55,-26.66);scene.add(ledSubtitle);
    const trim=box(18.8,.12,.2,gold,0,2.55,-26.65);box(18.8,.12,.2,gold,0,9.85,-26.65);box(.12,7.3,.2,gold,-9.4,6.2,-26.65);box(.12,7.3,.2,gold,9.4,6.2,-26.65);
    // Lighting trusses and fixtures.
    for(const z of [-24,-17,-10,0]){
      const truss=box(38,.22,.24,steel,0,12.3,z);
      for(let x=-17;x<=17;x+=2.8){box(.17,.17,.65,steel,x,12.3,z);const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.16,.23,.36,12),material(0x161924,.35,.7));lamp.rotation.x=Math.PI/2;lamp.position.set(x,11.9,z);scene.add(lamp);}
    }
    const colors=[0x9d83ff,0x82dfff,0xffc58b,0xff8dbb,0x9fffe1,0xffffff];
    for(let i=0;i<8;i++){const x=-15+i*(30/7),c=colors[i%colors.length];beam([x,11.8,-16],[x*.42,1,-23],c,155,.24);}
    for(let i=0;i<4;i++){const x=-12+i*8;beam([x,11.7,-7],[x*.35,1,-19],colors[(i+1)%colors.length],115,.3);}
    // Connected backstage wings: open passages lead directly off both sides of the stage.
    const wingFloor=material(0x202331,.42,.22);
    box(7.8,.22,22,wingFloor,-21.2,-.04,-27);
    box(7.8,.22,22,wingFloor,21.2,-.04,-27);
    // Outer backstage walls and short inner returns leave a wide, doorless entrance beside the stage.
    box(.45,8,22,wall,-25.1,4,-27);box(.45,8,22,wall,25.1,4,-27);
    box(7.8,8,.45,wall,-21.2,4,-38.1);box(7.8,8,.45,wall,21.2,4,-38.1);
    box(.45,8,5.2,wall,-17.4,4,-35.5);box(.45,8,5.2,wall,17.4,4,-35.5);
    box(.45,8,5.4,wall,-17.4,4,-14.5);box(.45,8,5.4,wall,17.4,4,-14.5);
    // Low warm work lights make the connected wings readable without adding equipment or clutter.
    for(const side of [-1,1])for(const z of [-34,-27,-20]){
      const sconce=new THREE.PointLight(0xffc98d,2.2,12);sconce.position.set(side*24,3.4,z);scene.add(sconce);
      box(.12,.8,.12,material(0xffd9a6,.35,.1,{emissive:0xb77c3c,emissiveIntensity:1.4}),side*24.7,3.4,z);
    }
    // Architectural practicals along the room.
    for(let z=-37;z<=22;z+=8){for(let side of [-1,1]){const p=new THREE.PointLight(0x9baeff,1.7,15);p.position.set(side*25,7,z);scene.add(p);box(.12,.65,.12,material(0xc5baff,.35,.1,{emissive:0x7662bd,emissiveIntensity:1.5}),side*25,7,z);}}
    const exitMat=material(0x173d35,.4,.1,{emissive:0x1b8a70,emissiveIntensity:.65});
    box(3.5,1.1,.15,exitMat,0,8.7,27.4);
    const exitText=makeText("EXIT",0x9dffe0);exitText.position.set(0,8.7,27.25);scene.add(exitText);
    // Collision boundaries: keep the visitor inside the hall, off the proscenium walls.
    addCollider(-27, -9,1,76);addCollider(27,-9,1,76);addCollider(0,29,54,1);addCollider(0,-47,54,1);
    addCollider(0,-27,25,1.3);
    addCollider(-14.5,-22,2,12);addCollider(14.5,-22,2,12);
    resize();
    if(status)status.textContent="3D venue ready. Walk with the pad, drag to look, and explore the stage.";
  }
  function makeText(text,color){const c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");ctx.clearRect(0,0,512,128);ctx.font="bold 76px Arial";ctx.textAlign="center";ctx.fillStyle="#"+color.toString(16).padStart(6,"0");ctx.shadowColor="#8fffe0";ctx.shadowBlur=18;ctx.fillText(text,256,88);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide});return new THREE.Mesh(new THREE.PlaneGeometry(4,1),m);}
  function resize(){if(!renderer||!host)return;const w=host.clientWidth||innerWidth,h=host.clientHeight||520;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function collides(x,z){if(Math.abs(x)>25.3||z>27||z< -45.5)return true;for(const c of colliders){if(Math.abs(x-c.x)<c.w/2+.45&&Math.abs(z-c.z)<c.d/2+.45)return true;}return false;}
  function update(dt){const speed=keys.Shift?8:4.8;let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y;let s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x;const len=Math.hypot(f,s);if(len>1){f/=len;s/=len;}const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));const side=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const dx=(dir.x*f+side.x*s)*speed*dt,dz=(dir.z*f+side.z*s)*speed*dt;const nx=camera.position.x+dx,nz=camera.position.z+dz;if(!collides(nx,camera.position.z))camera.position.x=nx;if(!collides(camera.position.x,nz))camera.position.z=nz;const onDeck=Math.abs(camera.position.x)<12.2&&camera.position.z<=-15.5&&camera.position.z>=-26.5;const onRamp=Math.abs(camera.position.x)<4.1&&camera.position.z< -11.35&&camera.position.z> -15.65;const rampHeight=onRamp?clamp((-camera.position.z-11.35)/4.15,0,1.2):0;camera.position.y=1.72+(onDeck?1.2:rampHeight);camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;}
  function animate(){if(!active)return;raf=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);const t=clock.elapsedTime;scene.fog.density=.0045+Math.sin(t*.23)*.0005;renderer.render(scene,camera);}
  function start(){if(active)return;active=true;clock.start();resize();animate();}
  function stop(){active=false;if(raf)cancelAnimationFrame(raf);raf=0;}
  function teleport(where){if(where==="entrance"){camera.position.set(0,1.72,13.5);yaw=0;}else if(where==="stage"){camera.position.set(0,2.92,-18);yaw=0;}else if(where==="backstage"){camera.position.set(-20,1.72,-28);yaw=0;}pitch=0;camera.rotation.set(pitch,yaw,0,"YXZ");}
  // Keyboard and mouse-look.
  window.addEventListener("keydown",e=>{if(!active)return;keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();});
  window.addEventListener("keyup",e=>{keys[e.code]=false;});
  canvas.addEventListener("click",()=>{if(!matchMedia("(pointer:coarse)").matches&&canvas.requestPointerLock)canvas.requestPointerLock();});
  document.addEventListener("mousemove",e=>{if(!active||document.pointerLockElement!==canvas)return;yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0018,-1.05,1.05);});
  // Touch drag rotates view; movement pad remains independent.
  canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")return;dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{if(!dragging||e.pointerType==="mouse")return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=clamp(pitch-dy*.003,-1.05,1.05);});
  canvas.addEventListener("pointerup",()=>dragging=false);canvas.addEventListener("pointercancel",()=>dragging=false);
  const pad=document.getElementById("grand-stage-pad"),knob=document.getElementById("grand-stage-knob");let padId=null;
  if(pad){pad.addEventListener("pointerdown",e=>{e.preventDefault();padId=e.pointerId;pad.setPointerCapture(padId);padMove(e);});pad.addEventListener("pointermove",e=>{if(e.pointerId===padId)padMove(e);});const release=e=>{if(e.pointerId!==padId)return;padId=null;move={x:0,y:0};if(knob)knob.style.transform="translate(0,0)";};pad.addEventListener("pointerup",release);pad.addEventListener("pointercancel",release);}
  function padMove(e){const r=pad.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let x=(e.clientX-cx)/(r.width*.34),y=(e.clientY-cy)/(r.height*.34);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}move={x,y};if(knob)knob.style.transform="translate("+x*25+"px,"+y*25+"px)";}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else if(page.classList.contains("active"))start();});
  const observer=new MutationObserver(()=>{if(page.classList.contains("active")){start();setTimeout(resize,80);}else stop();});observer.observe(page,{attributes:true,attributeFilter:["class"]});
  window.addEventListener("resize",resize);
  try{build();if(page.classList.contains("active"))start();}catch(err){console.error("[TikNation 3D stage]",err);if(status)status.textContent="The 3D stage hit a problem while starting. Please refresh.";}
})();