/* TikNation VIP After Dark — first-person walkable Three.js nightclub */
(function(){
 "use strict";
 const page=document.getElementById("page-after-dark"),host=document.getElementById("after-dark-world"),canvas=document.getElementById("after-dark-canvas"),status=document.getElementById("after-dark-walk-status");
 if(!page||!host||!canvas)return;
 if(!window.THREE){if(status)status.textContent="The 3D engine could not load. Refresh while online.";return;}
 const T=window.THREE;let scene,camera,renderer,clock,active=false,raf=0,yaw=0,pitch=0,drag=false,lx=0,ly=0,discoBall=null,floorRings=[],ledCtx=null,ledTexture=null,ledMaterial=null,ledClock=0;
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
  // Wide animated LED wall behind the performance stage.
  box(12.8,2.9,.42,mat(0x171326,.28,.7),0,3.65,-19.28);
  box(12.45,2.55,.08,mat(0x090d19,.2,.4),0,3.65,-19.03);
  const ledCanvas=document.createElement("canvas");ledCanvas.width=768;ledCanvas.height=256;ledCtx=ledCanvas.getContext("2d");
  ledTexture=new T.CanvasTexture(ledCanvas);ledTexture.colorSpace=T.SRGBColorSpace;
  ledMaterial=new T.MeshBasicMaterial({map:ledTexture,side:T.DoubleSide});
  const ledPlane=new T.Mesh(new T.PlaneGeometry(12.1,2.2),ledMaterial);ledPlane.position.set(0,3.65,-18.97);scene.add(ledPlane);
  for(const x of [-6.25,6.25])box(.12,2.85,.16,gold,x,3.65,-18.91);
  // Speaker stacks flank the stage with visible driver cones.
  for(const x of [-8.1,8.1]){
   box(1.25,3.7,1.15,mat(0x111421,.32,.6),x,1.95,-16.7);
   for(const y of [.9,2.05,2.9]){
    const cone=new T.Mesh(new T.CylinderGeometry(.34,.38,.1,32),mat(0x090b13,.3,.75));cone.rotation.x=Math.PI/2;cone.position.set(x,y,-16.08);scene.add(cone);
    const rim=new T.Mesh(new T.TorusGeometry(.29,.035,8,32),chrome);rim.position.set(x,y,-15.99);scene.add(rim);
   }
   const speakerGlow=new T.PointLight(x<0?0xff54bd:0x58dfff,1.5,7);speakerGlow.position.set(x,2.5,-15.5);scene.add(speakerGlow);
  }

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
   const glow=new T.PointLight(side<0?0xff65c8:0x65dfff,3.2,10);glow.position.set(x,3,z);scene.add(glow);if(side<0&&z===-5){const vipGlow=new T.PointLight(0xff86c9,.9,8);vipGlow.position.set(x,2.4,z+1.3);scene.add(vipGlow);scene.userData.vipLights=[vipGlow];}
  }
  // Decorative illuminated privacy screens divide the booths while leaving the walkways open.
  for(const side of [-1,1])for(const z of [-.5,9.2]){
   const x=side*15.1;box(.12,2.8,2.5,mat(0x30203e,.35,.4),x,1.4,z);
   for(let k=0;k<4;k++)box(.16,2.55,.035,mat(0xff9bd8,.28,.3,{emissive:0x9e347e,emissiveIntensity:1.3}),x+side*.09,1.4,z-1+k*.66);
   const finial=new T.PointLight(side<0?0xff65c8:0x65dfff,1.4,5);finial.position.set(x,2.4,z);scene.add(finial);
  }
  // Side corridors connect lounge areas back to the dance floor.
  for(const side of [-1,1]){box(.15,5,18,trim,side*16.2,2.5,1);for(let z=-7;z<=9;z+=4){const lamp=box(.12,.55,.12,mat(0xffffff,.2,.1,{emissive:side<0?0xff48bd:0x54dfff,emissiveIntensity:2}),side*17.25,3,z);lamp.castShadow=false;}}

  // Signature entrance portal: an open, illuminated arrival moment rather than a blocking door.
  const portalMetal=mat(0xc8a9d8,.24,.78,{emissive:0x6e3b82,emissiveIntensity:.45});
  for(const x of [2.25,9.75]){
   box(.42,5.8,.62,portalMetal,x,2.9,16.7);
   box(.62,.18,.8,gold,x,5.72,16.7);
   const sconce=new T.PointLight(x<5?0xff72c8:0x6adfff,2.4,8);sconce.position.set(x,4.6,16.25);scene.add(sconce);
  }
  box(8,.42,.65,portalMetal,6,5.75,16.7);
  const welcome=textPlane("WELCOME TO AFTER DARK",0xffc7ed);welcome.scale.set(1.35,.32,1);welcome.position.set(6,4.95,16.34);scene.add(welcome);
  for(const x of [3.1,8.9]){
   const post=new T.Mesh(new T.CylinderGeometry(.055,.07,1.05,12),chrome);post.position.set(x,.53,15.1);scene.add(post);
   const cap=new T.Mesh(new T.SphereGeometry(.14,12,8),gold);cap.position.set(x,1.08,15.1);scene.add(cap);
  }
  // A proper cocktail bar on the right side, with a lit counter, backbar shelving and stools.
  const barStone=mat(0x211d32,.2,.58),barFront=mat(0x382039,.34,.38,{emissive:0x4c1748,emissiveIntensity:.55});
  box(6.2,1.05,1.15,barFront,12.15,.92,-12.6);colliders.push({x:12.15,z:-12.6,w:6.2,d:1.2});
  const barLight=new T.PointLight(0xff8acb,1.4,9);barLight.position.set(12.1,2.5,-11.4);scene.add(barLight);scene.userData.barLight=barLight;
  box(6.45,.16,1.35,gold,12.15,1.52,-12.6);
  box(6.1,.1,.08,mat(0xff7bcf,.18,.2,{emissive:0xff43bd,emissiveIntensity:2.1}),12.15,.55,-11.99);
  const barSign=textPlane("THE VELVET BAR",0xffd5ed);barSign.scale.set(1.12,.35,1);barSign.position.set(12.15,2.75,-11.88);scene.add(barSign);
  // Bright wayfinding makes the bar visible from the dance floor.
  const barHeader=textPlane("VELVET BAR  →",0xffc4e8);barHeader.scale.set(1.55,.52,1);barHeader.position.set(11.9,4.25,-8.25);scene.add(barHeader);
  box(7.2,.16,.22,gold,12.15,4.65,-8.35);
  const barArchGlow=new T.PointLight(0xff65c8,3.2,13);barArchGlow.position.set(11.8,3.6,-8.5);scene.add(barArchGlow);
  for(let i=0;i<5;i++){const guide=new T.Mesh(new T.BoxGeometry(.9,.035,.16),mat(0xff75d0,.2,.2,{emissive:0xff38bb,emissiveIntensity:1.7}));guide.position.set(10.15+i*.95,.025,-8.4);scene.add(guide);}
  // Backbar shelves are mounted along the side wall; warm shelf lighting gives the room depth.
  for(let level=0;level<3;level++){
   box(.28,.12,5.6,gold,16.55,2.05+level*1.05,-12.6);
   const shelfLight=new T.PointLight(level===1?0xffc18b:0xff73c7,1.15,6);shelfLight.position.set(16.15,2.2+level*1.05,-12.6);scene.add(shelfLight);
   for(let bottle=0;bottle<8;bottle++){
    const hue=[0x42bfa2,0x8c72d8,0xd88b62,0x66a7dc][(bottle+level)%4];
    const glass=mat(hue,.18,.25,{transparent:true,opacity:.88,emissive:hue,emissiveIntensity:.12});
    const shape=new T.Mesh(new T.CylinderGeometry(.105,.13,.42,10),glass);shape.position.set(16.28,2.32+level*1.05,-15+bottle*.68);scene.add(shape);
    const neck=new T.Mesh(new T.CylinderGeometry(.045,.06,.16,8),glass);neck.position.set(16.28,2.61+level*1.05,-15+bottle*.68);scene.add(neck);
   }
  }
  // A visible bartender and ready-to-serve zero-proof glassware.
  const bartender=new T.Group();bartender.position.set(15.25,0,-12.6);scene.add(bartender);
  const shirt=mat(0xe8dce8,.6,.05),vest=mat(0x24172e,.7,.1),skin=mat(0xc98c72,.8,.02),hair=mat(0x211827,.7,.02);
  const body=new T.Mesh(new T.CylinderGeometry(.48,.56,1.3,18),shirt);body.position.set(0,2.05,0);bartender.add(body);
  const waistcoat=new T.Mesh(new T.CylinderGeometry(.49,.57,.82,18),vest);waistcoat.position.set(0,2,-.02);bartender.add(waistcoat);
  const head=new T.Mesh(new T.SphereGeometry(.35,18,14),skin);head.position.set(0,3,0);bartender.add(head);
  const cap=new T.Mesh(new T.SphereGeometry(.36,18,12,0,Math.PI*2,0,Math.PI*.48),hair);cap.position.set(0,3.12,0);bartender.add(cap);
  for(const side of [-1,1]){const arm=new T.Mesh(new T.CylinderGeometry(.13,.17,.9,12),shirt);arm.position.set(side*.55,2.08,0);arm.rotation.z=side*.22;bartender.add(arm);}
  const bartenderGlow=new T.PointLight(0xffc2dc,1.1,5);bartenderGlow.position.set(14.7,3.3,-11.8);scene.add(bartenderGlow);
  for(let i=0;i<3;i++){const glass=new T.Mesh(new T.CylinderGeometry(.13,.1,.38,18,1,true),new T.MeshPhysicalMaterial({color:0xe7f4ff,roughness:.08,transparent:true,opacity:.34,transmission:.4}));glass.position.set(10.2+i*1.7,1.82,-12.45);scene.add(glass);const liquid=new T.Mesh(new T.CylinderGeometry(.1,.085,.15,16),mat([0xff6caa,0x55d9d2,0xffc46f][i],.2,.1));liquid.position.set(10.2+i*1.7,1.68,-12.45);scene.add(liquid);}
  // Three stools with foot rails, spaced so the bar remains approachable.
  for(const z of [-10.7,-12.6,-14.5]){
   const stem=new T.Mesh(new T.CylinderGeometry(.075,.11,.72,12),chrome);stem.position.set(8.55,.42,z);scene.add(stem);
   const base=new T.Mesh(new T.CylinderGeometry(.32,.36,.09,18),chrome);base.position.set(8.55,.08,z);scene.add(base);
   const seat=new T.Mesh(new T.CylinderGeometry(.36,.38,.16,20),velvet);seat.position.set(8.55,.86,z);scene.add(seat);
   colliders.push({x:8.55,z,w:.72,d:.72});
  }
  // Architectural wall panels and pendant fixtures add a sense of a finished venue.
  for(const side of [-1,1]){
   for(const z of [-15,-7,1,9]){
    const panel=box(.12,3.5,2.8,mat(0x29213b,.45,.4),side*17.35,3.2,z);
    const inset=box(.035,2.7,2.05,mat(0x24182f,.38,.3,{emissive:side<0?0x321b55:0x401b3e,emissiveIntensity:.35}),side*17.26,3.2,z);
    for(const y of [2,4.4])box(.08,.07,2.25,gold,side*17.18,y,z);
   }
  }
  for(const x of [-13,-6,1,8,15]){
   const cable=new T.Mesh(new T.CylinderGeometry(.018,.018,1.1,8),chrome);cable.position.set(x,7.25,8);scene.add(cable);
   const pendant=new T.Mesh(new T.CylinderGeometry(.18,.42,.32,18),mat(0x34243f,.22,.62,{emissive:0x9b3f91,emissiveIntensity:.7}));pendant.position.set(x,6.65,8);scene.add(pendant);
   const glow=new T.PointLight(x%2?0xff8acb:0x7c9cff,1.1,7);glow.position.set(x,6.35,8);scene.add(glow);
  }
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
  if(status)status.textContent="Walkable club ready · WASD / pad to move · E interact · M ambient sound.";
 }
 function resize(){if(!renderer)return;const w=host.clientWidth||innerWidth,h=host.clientHeight||520;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 function blocked(x,z){if(Math.abs(x)>17||z>18.8||z< -18.8)return true;return colliders.some(c=>Math.abs(x-c.x)<c.w/2+.42&&Math.abs(z-c.z)<c.d/2+.42);}

 // Walk-up interactions: E activates the DJ, dance floor, lounge and bar.
 const interactionZones=[
  {id:"dj",x:-10,z:-9.1,r:3.1,label:"DJ booth",ready:"Press E to trigger the DJ light show.",done:"DJ light show activated — the stage beams are moving."},
  {id:"dance",x:0,z:1,r:3.2,label:"Dance floor",ready:"Press E to energize the dance floor.",done:"Dance floor energized — the floor lights are pulsing."},
  {id:"vip",x:-12,z:-2.1,r:2.8,label:"VIP lounge",ready:"Press E to open the VIP lounge ambiance.",done:"VIP lounge ambiance is on — warm private lighting."},
  {id:"bar",x:12,z:-9.7,r:3.35,label:"Velvet Bar",ready:"You are at the Velvet Bar — press E to browse the virtual drink menu.",done:"Welcome back to the Velvet Bar — press E to order."}
 ];
 const interactionState={dj:false,dance:false,vip:false,bar:false};
 let nearbyZone=null,ambientAudio=null,audioNodes=null,djShow=false,dancePulse=false;
 function updateInteractionPrompt(){
  nearbyZone=interactionZones.find(z=>Math.hypot(camera.position.x-z.x,camera.position.z-z.z)<z.r)||null;
  if(status){
   if(nearbyZone)status.textContent=interactionState[nearbyZone.id]?nearbyZone.done:nearbyZone.ready;
   else status.textContent="Explore the club · WASD / pad to move · E to interact · M to toggle ambient sound.";
  }
 }
 function startAmbientSound(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!ambientAudio){ambientAudio=new AC();const master=ambientAudio.createGain();master.gain.value=.035;master.connect(ambientAudio.destination);
   const low=ambientAudio.createOscillator(),mid=ambientAudio.createOscillator(),filter=ambientAudio.createBiquadFilter();
   low.type="sine";low.frequency.value=54;mid.type="triangle";mid.frequency.value=81;filter.type="lowpass";filter.frequency.value=145;
   const lowGain=ambientAudio.createGain(),midGain=ambientAudio.createGain();lowGain.gain.value=.42;midGain.gain.value=.12;
   low.connect(lowGain);mid.connect(midGain);lowGain.connect(filter);midGain.connect(filter);filter.connect(master);low.start();mid.start();audioNodes={master,filter};
  }
  if(ambientAudio.state==="suspended")ambientAudio.resume();
  audioNodes.master.gain.setTargetAtTime(.035,ambientAudio.currentTime,.25);
  if(status)status.textContent="Ambient club soundscape on · M toggles it. Licensed music and live audio are not connected.";
 }
 function toggleAmbientSound(){
  if(!ambientAudio){startAmbientSound();return;}
  if(ambientAudio.state==="suspended"){ambientAudio.resume();audioNodes.master.gain.setTargetAtTime(.035,ambientAudio.currentTime,.2);if(status)status.textContent="Ambient club soundscape on.";}
  else{audioNodes.master.gain.setTargetAtTime(0,ambientAudio.currentTime,.15);ambientAudio.suspend();if(status)status.textContent="Ambient club soundscape off.";}
 }
 let barMenu=null,barMenuMessage=null,heldDrink=null;
 const virtualDrinks=[
  {id:"berry",name:"Velvet Berry Fizz",detail:"Blackberry, lime and sparkling bubbles"},
  {id:"peach",name:"Starlight Spritz",detail:"Peach, citrus and fresh mint"},
  {id:"garden",name:"Neon Garden Cooler",detail:"Cucumber, melon and lime"},
  {id:"ruby",name:"Ruby Sunset",detail:"Blood orange, pomegranate and soda"},
  {id:"water",name:"Sparkling Water",detail:"Chilled, crisp and refreshing"},
  {id:"citrus",name:"Citrus Soda",detail:"Lemon, orange and a little sparkle"}
 ];
 function createBarMenu(){
  if(barMenu)return;
  if(getComputedStyle(host).position==="static")host.style.position="relative";
  host.style.overflow="hidden";
  const css=document.createElement("style");
  css.textContent='#vip-bar-menu{position:absolute;z-index:20;inset:10px;display:none;align-items:center;justify-content:center;padding:10px;background:#080713bb;backdrop-filter:blur(8px);border-radius:16px}#vip-bar-menu.open{display:flex}#vip-bar-menu .card{width:min(540px,100%);max-height:100%;overflow:auto;padding:18px;border:1px solid #d88cbd;border-radius:18px;background:linear-gradient(145deg,#291832,#101c31);color:#fff0fa;box-shadow:0 18px 60px #0009}#vip-bar-menu h2{margin:5px 0;font-size:27px}#vip-bar-menu p{color:#d8c5e0;font-size:13px}#vip-bar-menu .list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}#vip-bar-menu button{cursor:pointer}#vip-bar-menu .drink{display:flex;flex-direction:column;gap:6px;text-align:left;padding:13px;border:1px solid #76517d;border-radius:12px;background:#392442;color:white;min-height:88px}#vip-bar-menu .drink small{color:#e0cfe7}#vip-bar-menu .close{float:right;border:1px solid #a67aab;border-radius:50%;background:#21172d;color:white;width:34px;height:34px;font-size:20px}#vip-bar-menu .message{padding:10px;background:#ffffff12;border-radius:9px;min-height:38px;color:#ffd9ef}@media(max-width:520px){#vip-bar-menu .list{grid-template-columns:1fr}#vip-bar-menu .card{padding:13px}}';
  document.head.appendChild(css);
  barMenu=document.createElement("div");barMenu.id="vip-bar-menu";barMenu.setAttribute("role","dialog");barMenu.setAttribute("aria-modal","true");
  barMenu.innerHTML='<div class="card"><button class="close" type="button" aria-label="Close">×</button><div style="color:#ff9bd6;font-size:11px;letter-spacing:.18em">✦ THE VELVET BAR</div><h2>What can I get you?</h2><p>Choose a virtual zero-proof drink. Your bartender will prepare it for your night.</p><div class="list">'+virtualDrinks.map(d=>'<button class="drink" type="button" data-vip-drink="'+d.id+'"><strong>'+d.name+'</strong><small>'+d.detail+'</small><small>Order ↗</small></button>').join("")+'</div><p class="message" id="vip-bar-message" aria-live="polite">Your bartender is ready.</p><p>Virtual drinks only · no purchase or payment.</p></div>';
  host.appendChild(barMenu);barMenuMessage=barMenu.querySelector("#vip-bar-message");
  barMenu.addEventListener("click",e=>{if(e.target===barMenu||e.target.closest(".close")){barMenu.classList.remove("open");return;}const b=e.target.closest("[data-vip-drink]");if(b)orderVirtualDrink(b.dataset.vipDrink);});
 }
 function showBarMenu(){createBarMenu();barMenu.classList.add("open");if(barMenuMessage)barMenuMessage.textContent="Your bartender is ready. Pick your drink.";}
 function orderVirtualDrink(id){
  const drink=virtualDrinks.find(d=>d.id===id);if(!drink)return;
  if(heldDrink)camera.remove(heldDrink);
  const colors={berry:0xd93f87,peach:0xffc66e,garden:0x51cfae,ruby:0xd94a52,water:0x9de9ff,citrus:0xffd65c};
  const group=new T.Group(),glass=new T.Mesh(new T.CylinderGeometry(.105,.075,.27,20,1,true),new T.MeshPhysicalMaterial({color:0xf4f4ff,roughness:.08,transparent:true,opacity:.3,transmission:.5}));
  group.add(glass);const liquid=new T.Mesh(new T.CylinderGeometry(.076,.067,.13,18),mat(colors[id],.18,.08,{emissive:colors[id],emissiveIntensity:.16}));liquid.position.y=-.025;group.add(liquid);
  const straw=new T.Mesh(new T.CylinderGeometry(.009,.009,.31,8),mat(0xffe9f7,.25,.05));straw.position.set(.035,.16,0);straw.rotation.z=-.13;group.add(straw);
  group.position.set(.42,-.34,-.72);group.rotation.set(.12,-.2,-.12);camera.add(group);heldDrink=group;
  const light=scene.userData.barLight;if(light)light.intensity=4.2;
  if(barMenuMessage)barMenuMessage.textContent="✦ "+drink.name+" — order received! Your bartender smiles and slides it across the bar. Your virtual drink is in hand.";
  if(status)status.textContent="Your "+drink.name+" is served. Enjoy the club!";
  interactionState.bar=true;
 }
 function interact(){
  if(!nearbyZone){if(status)status.textContent="Walk closer to the DJ booth, dance floor, VIP lounge or Velvet Bar to interact.";return;}
  if(nearbyZone.id==="bar"){showBarMenu();return;}
  interactionState[nearbyZone.id]=!interactionState[nearbyZone.id];
  if(nearbyZone.id==="dj"){djShow=interactionState.dj;if(ledMaterial)ledMaterial.emissive=new T.Color(interactionState.dj?0x39204c:0x000000);}
  if(nearbyZone.id==="dance"){dancePulse=interactionState.dance;}
  if(nearbyZone.id==="vip"){const lights=scene.userData.vipLights||[];lights.forEach(l=>l.intensity=interactionState.vip?5:.9);}
  if(status)status.textContent=interactionState[nearbyZone.id]?nearbyZone.done:nearbyZone.ready;
  startAmbientSound();
 }
 function update(dt){if(barMenu?.classList.contains("open")){camera.rotation.order="YXZ";camera.rotation.set(pitch,yaw,0,"YXZ");return;}const speed=keys.Shift?7.2:4.5;let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y,s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x;const n=Math.hypot(f,s);if(n>1){f/=n;s/=n;}const dir=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),side=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const dx=(dir.x*f+side.x*s)*speed*dt,dz=(dir.z*f+side.z*s)*speed*dt;const nx=camera.position.x+dx,nz=camera.position.z+dz;if(!blocked(nx,camera.position.z))camera.position.x=nx;if(!blocked(camera.position.x,nz))camera.position.z=nz;camera.position.y=1.7;camera.rotation.order="YXZ";camera.rotation.set(pitch,yaw,0,"YXZ");updateInteractionPrompt();}
 function animate(){if(!active)return;raf=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;update(dt);
  ledClock+=dt;if(ledCtx&&ledTexture&&ledClock>.08){ledClock=0;const g=ledCtx,w=768,h=256;g.clearRect(0,0,w,h);const grad=g.createLinearGradient(0,0,w,h);grad.addColorStop(0,"#100d27");grad.addColorStop(.5,"#401b49");grad.addColorStop(1,"#0b2037");g.fillStyle=grad;g.fillRect(0,0,w,h);g.textAlign="center";g.font="900 43px Arial";g.fillStyle="#ffe1f3";g.shadowColor="#ff59c9";g.shadowBlur=18;g.fillText("VIP AFTER DARK",w/2,72);g.shadowBlur=0;for(let i=0;i<54;i++){const bh=20+Math.abs(Math.sin(t*2.2+i*.53))*105;g.fillStyle=["#ff5dc8","#8f75ff","#58dfff","#ffbf86"][i%4];g.globalAlpha=.52+Math.sin(t*2+i)*.25;g.fillRect(12+i*14,218-bh,8,bh);}g.globalAlpha=1;g.fillStyle="#eac8ed";g.font="600 16px Arial";g.fillText("MUSIC  •  MOVEMENT  •  MOMENTS",w/2,244);ledTexture.needsUpdate=true;}if(discoBall)discoBall.rotation.y=t*.72;floorRings.forEach((r,i)=>{r.rotation.z=t*(i%2?-.12:.12);r.material.opacity=.52+Math.sin(t*2+i)*.2+(dancePulse ? .22 : 0);});scene.fog.density=.022+Math.sin(t*.4)*.004;beams.forEach(o=>{o.l.target.position.x=Math.sin(t*.65+o.phase)*8;o.l.target.position.z=-5+Math.cos(t*.5+o.phase)*5;o.l.target.updateMatrixWorld();o.l.intensity=(82+Math.sin(t*1.8+o.phase)*28)*(djShow?1.7:1);});wash.forEach(o=>{o.l.position.x=o.x+Math.sin(t*.45+o.phase)*2.8;o.l.intensity=6+Math.sin(t*1.7+o.phase)*2.4;});renderer.render(scene,camera);}
 function start(){if(active)return;active=true;clock.start();resize();animate();}
  // Expose an explicit start hook so the age-gate action does not depend only on observers.
  window.startVipAfterDark3D=start;
  if(window.__VIP_AFTER_DARK_START_REQUESTED)requestAnimationFrame(start);
  if(window.ResizeObserver){const roomResize=new ResizeObserver(()=>{if(!document.getElementById("after-dark-room").classList.contains("hidden"))resize();});roomResize.observe(host);}
 function stop(){active=false;if(raf)cancelAnimationFrame(raf);raf=0;}
 window.addEventListener("keydown",e=>{if(!active)return;if(e.code==="Escape"&&barMenu?.classList.contains("open")){barMenu.classList.remove("open");return;}if(e.code==="KeyE"&&!e.repeat){if(barMenu?.classList.contains("open")){barMenu.classList.remove("open");return;}interact();return;}if(e.code==="KeyM"&&!e.repeat){toggleAmbientSound();return;}keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();});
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