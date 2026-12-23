/* TikNation VIP After Dark — clean, independent first-person 3D venue */
(function(){
"use strict";
const page=document.getElementById("page-after-dark"),host=document.getElementById("after-dark-world"),canvas=document.getElementById("after-dark-canvas"),status=document.getElementById("after-dark-walk-status");
if(!page||!host||!canvas)return;
if(!window.THREE){if(status)status.textContent="The 3D engine is unavailable. Please reload when connected.";return;}
const T=window.THREE;let scene,camera,renderer,raf=0,started=false,yaw=0,pitch=0,drag=false,lastX=0,lastY=0,menu=null,audio=null;
const keys={},move={x:0,y:0},walls=[],lights=[],rings=[],seats=[-12.5,-10.85,-9.15,-7.5].map(x=>({x,z:10.65})),loungeSeats=[{x:14,z:-6.15},{x:14,z:5.85}];let seated=false,seatedArea="bar",seatReturn=null,arrivalDone=false,arrivalEffect=null;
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
 // VIP arrivals runway: plush carpet, brass stanchions and animated welcome lighting.
 const carpetMat= new T.MeshStandardMaterial({color:0x761b4d,roughness:.88,metalness:.04});
 block(3.35,.075,9.2,carpetMat,0,.015,12.7);
 const carpetEdgeMat=material(0xd9b36d,.24,.82,0x51320e),arrivalGlowMats=[];
 for(const x of [-1.72,1.72]){
  block(.11,.045,9.25,carpetEdgeMat,x,.055,12.7);
  const stripMat=new T.MeshBasicMaterial({color:x<0?0xff70cb:0x70eaff,transparent:true,opacity:.58});
  const strip=block(.045,.035,8.9,stripMat,x*1.04,.075,12.7);arrivalGlowMats.push(stripMat);
  for(const z of [9.1,12.7,16.3]){
   const px=x*1.25;
   mesh(new T.CylinderGeometry(.075,.12,1.05,16),carpetEdgeMat,px,.55,z);
   mesh(new T.SphereGeometry(.14,16,12),carpetEdgeMat,px,1.12,z);
   mesh(new T.TorusGeometry(.12,.025,8,24),new T.MeshBasicMaterial({color:x<0?0xff8bd5:0x8beaff}),px,1.18,z,Math.PI/2);
  }
 }
 // Velvet ropes between the gold posts, kept outside the walking lane.
 for(const x of [-2.15,2.15])for(const z of [10.9,14.5]){
  const rope=mesh(new T.CylinderGeometry(.025,.025,3.0,10),material(0x9d315e,.48,.35),x,.91,z,Math.PI/2,0,0);
 }
 const arrivalSign=mesh(new T.PlaneGeometry(4.8,.72),sign("VIP ARRIVALS  ✦","#ffe0f4"),0,2.25,16.8);
 scene.userData.arrivalLights=arrivalGlowMats;
 // Center dance floor and animated concentric rings
 mesh(new T.CylinderGeometry(7.4,7.7,.35,96),material(0x29213d,.2,.75),0,.02,-2);
 mesh(new T.CylinderGeometry(6.8,6.8,.08,96),material(0x111a30,.12,.65,0x172c5b),0,.23,-2);
 for(let i=0;i<4;i++){const r=mesh(new T.TorusGeometry(1.7+i*1.45,.045,10,96),new T.MeshBasicMaterial({color:vibes.velvet.colors[i],transparent:true,opacity:.9}),0,.29+i*.012,-2,Math.PI/2);rings.push(r)}
 // Signature mirrored disco ball: tiled mirror facets, ceiling mount and moving floor reflections.
 const discoMount=mesh(new T.CylinderGeometry(.035,.035,.82,12),trim,0,8.12,-2);
 mesh(new T.TorusGeometry(.25,.035,10,32),trim,0,7.68,-2,Math.PI/2);
 const discoBall=new T.Group();discoBall.position.set(0,6.7,-2);scene.add(discoBall);
 mesh(new T.SphereGeometry(.86,32,24),new T.MeshStandardMaterial({color:0x424958,roughness:.22,metalness:.88}),0,0,0,0,0,0,discoBall);
 const mirrorTones=[0xcbd5e3,0xf2f5fa,0x929eaf,0xdde4ed,0xaeb9c9];
 for(let band=0;band<9;band++){
  const theta=(band+.5)*Math.PI/9;
  for(let tile=0;tile<20;tile++){
   const phi=tile*Math.PI*2/20+(band%2)*Math.PI/20;
   const normal=new T.Vector3(Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi));
   const facet=new T.Mesh(new T.BoxGeometry(.19,.205,.035),new T.MeshStandardMaterial({color:mirrorTones[(band*7+tile*3)%mirrorTones.length],roughness:.16,metalness:.94,emissive:0x303746,emissiveIntensity:.22}));
   facet.position.copy(normal.clone().multiplyScalar(.89));
   facet.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
   facet.rotateZ(((band+tile)%3-1)*.035);
   facet.castShadow=true;discoBall.add(facet);
  }
 }
 const discoSpots=[];
 const spotColors=[0xff4fba,0x55dfff,0xffd36c,0x9b79ff,0x6dffc8,0xffffff];
 for(let i=0;i<24;i++){
  const spot=new T.Mesh(new T.CircleGeometry(.105+(i%3)*.035,14),new T.MeshBasicMaterial({color:spotColors[i%spotColors.length],transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide}));
  spot.rotation.x=-Math.PI/2;spot.position.y=.34;scene.add(spot);
  discoSpots.push({mesh:spot,phase:i*Math.PI*2/24,radius:2.1+(i%6)*.83,speed:.22+(i%5)*.035});
 }
 const discoWash=[0xff5ac8,0x55dfff,0xffd36c,0x9b79ff];
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,beam=new T.SpotLight(discoWash[i],32,22,.28,.7,1.2);
  beam.position.set(Math.cos(a)*4,8.15,-2+Math.sin(a)*4);
  beam.target.position.set(0,6.7,-2);scene.add(beam,beam.target);lights.push(beam);
 }
 discoBall.userData.spin=true;
 scene.userData.discoBall=discoBall;scene.userData.discoSpots=discoSpots;
 // Six low-intensity neon laser columns for the dance-floor Party Mode.
 const partyLasers=[];
 const laserColors=[0xff4fc8,0x55eaff,0xffd36c,0x9c7bff,0x63ffc8,0xff78a8];
 for(let i=0;i<6;i++){
  const x=(i%3-1)*4.6,z=-2+(i<3?-2.8:2.8);
  const beam=new T.Mesh(new T.CylinderGeometry(.028,.028,10,8),new T.MeshBasicMaterial({color:laserColors[i],transparent:true,opacity:.08,depthWrite:false}));
  beam.position.set(x,4.9,z);beam.rotation.set(.22*(i%2?1:-1),0,(i%3-1)*.2);scene.add(beam);
  partyLasers.push({mesh:beam,phase:i*.9,baseX:x,baseZ:z});
 }
 scene.userData.partyLasers=partyLasers;scene.userData.partyMode=false;
 // VIP Flash Lounge photo-moment booth: a decorative local scene, not a camera capture.
 const boothX=-14,boothZ=-11.2;
 block(3.8,3.8,.22,material(0x17182e,.3,.5),boothX,1.9,boothZ-1.05);
 for(const x of [boothX-1.85,boothX+1.85]){block(.18,3.9,.24,trim,x,1.95,boothZ-.9);glow(x<boothX?0xff58c4:0x68eaff,2.2,7,x,2.2,boothZ-.35);}
 block(3.9,.2,.3,trim,boothX,3.95,boothZ-.9);
 const boothHalo=mesh(new T.TorusGeometry(1.15,.055,12,64),new T.MeshBasicMaterial({color:0xff6bc9,emissive:0x8d174f}),boothX,2.15,boothZ+.1,0,0,0);
 const boothSign=mesh(new T.PlaneGeometry(3.5,.55),sign("THE FLASH LOUNGE","#ff8bd5"),boothX,4.35,boothZ-.76);
 const boothFloor=mesh(new T.CircleGeometry(1.55,48),new T.MeshBasicMaterial({color:0x9a68ff,transparent:true,opacity:.16,side:T.DoubleSide}),boothX,.025,boothZ+.35,-Math.PI/2);
 const boothLight=new T.SpotLight(0xff8bd5,0,10,.48,.65,1);boothLight.position.set(boothX,5,boothZ+1.5);boothLight.target.position.set(boothX,0,boothZ+.2);scene.add(boothLight,boothLight.target);
 scene.userData.photoBooth={halo:boothHalo,floor:boothFloor,light:boothLight,active:false,mood:0};
 for(let i=0;i<8;i++){const a=i*Math.PI/4,l=new T.SpotLight(vibes.velvet.colors[i%4],65,36,.36,.72,1);l.position.set(Math.cos(a)*13,7.8,Math.sin(a)*13-2);l.target.position.set(0,0,-2);scene.add(l,l.target);lights.push(l)}
 // Stage at far end, with wide LED wall and DJ platform
 mesh(new T.CylinderGeometry(8.2,8.5,.72,64,1,false,Math.PI*.08,Math.PI*.84),material(0x382342,.24,.68),0,.48,-15.2,0,Math.PI,0);
 block(18,5,.5,material(0x171a31,.18,.7),0,4.1,-21.1);mesh(new T.PlaneGeometry(17.4,4.3),sign("THE SHOW STARTS HERE","#a8eaff"),0,4.15,-20.82);
 for(const x of [-9.7,9.7]){block(.45,6,.55,trim,x,3,-20.7);glow(x<0?0xff55b9:0x61eaff,3,12,x,4,-19)}
 block(4.8,1.1,1.4,material(0x11192c,.2,.8),10,1.1,-13.1);block(4.5,.12,.12,material(0x66eaff,.2,.2,0x37dfff),10,1.72,-12.3);
 // The Velvet Bar — a detailed, welcoming cocktail-lounge build.
 const bx=-10,bz=8.5;
 const barStone=material(0x211a2d,.22,.62),barWood=material(0x5a304e,.28,.48),brass=material(0xd6b36f,.2,.82),pinkGlass=material(0xff62c4,.16,.45,0x7a174e);
 block(7.2,1.05,1.45,barWood,bx,1.03,bz);block(7.45,.16,1.62,barStone,bx,1.63,bz);block(7.5,.07,1.66,brass,bx,1.53,bz);
 block(6.7,.09,.08,pinkGlass,bx,.62,bz+.75);for(let i=0;i<5;i++)block(.035,.68,.045,brass,bx-2.75+i*1.37,1.05,bz+.74);
 // Back bar, shelves and bottle silhouettes.
 block(7.1,3.7,.38,barStone,bx,2.95,bz-1.85);
 for(let level=0;level<3;level++){const sy=2.05+level*1.02;block(7.15,.1,.72,brass,bx,sy,bz-1.38);block(6.9,.045,.05,pinkGlass,bx,sy+.12,bz-1.0);glow(level===1?0x70dcff:0xff83ca,1.15,7,bx,sy+.32,bz-.95);}
 for(let i=0;i<18;i++){const x=bx-3.05+(i%9)*.76,y=2.34+Math.floor(i/9)*1.02,palette=[0x48a99a,0x9a6cc7,0xc27b45,0x5d9acb,0xb84d76],bottle=material(palette[i%palette.length],.16,.24);mesh(new T.CylinderGeometry(.105,.14,.48,12),bottle,x,y,bz-1.0);mesh(new T.CylinderGeometry(.045,.055,.14,10),bottle,x,y+.31,bz-1.0);mesh(new T.CylinderGeometry(.12,.12,.035,12),material(0xe7d8c4,.28,.1),x,y-.12,bz-1.0);}
 // Three brass taps and a drip tray.
 block(2.25,.08,.65,brass,bx,1.82,bz-.32);
 for(let i=0;i<3;i++){const x=bx-.72+i*.72;mesh(new T.CylinderGeometry(.045,.055,.48,12),brass,x,2.08,bz-.35);mesh(new T.CylinderGeometry(.12,.12,.13,12),material(0xf0e8dd,.2,.15),x,2.35,bz-.35);block(.1,.34,.12,material([0x77d8d0,0xd8a0ce,0xa9c7f2][i],.2,.2),x,2.56,bz-.35);}
 // Hanging glassware and warm pendant globes.
 for(let i=0;i<8;i++){const x=bx-2.55+i*.73;block(.025,.65,.025,brass,x,4.95,bz-.5);mesh(new T.SphereGeometry(.14,12,10),new T.MeshBasicMaterial({color:0xffd8a2}),x,4.58,bz-.5);mesh(new T.CylinderGeometry(.055,.12,.24,12),new T.MeshPhysicalMaterial({color:0xb9e9ef,roughness:.08,transparent:true,opacity:.52}),x,4.18,bz-.5);}
 for(const x of [bx-2.2,bx,bx+2.2]){block(.045,.55,.045,brass,x,5.15,bz-.95);mesh(new T.SphereGeometry(.24,18,14),new T.MeshBasicMaterial({color:0xffb5df}),x,4.82,bz-.95);glow(0xff83ce,1.35,5,x,4.7,bz-.95);}
 mesh(new T.PlaneGeometry(7.7,1.25),sign("THE VELVET BAR  ✦","#ffd2ec"),bx,5.72,bz+1.05);mesh(new T.PlaneGeometry(4.1,.48),sign("ZERO-PROOF  ·  HOUSE SPECIALS","#bcefff"),bx,3.75,bz+1.04);
 // Four upholstered stools with brass stems and footrests.
 for(const x of [bx-2.5,bx-.85,bx+.85,bx+2.5]){mesh(new T.CylinderGeometry(.37,.4,.16,24),material(0x9b588b,.3,.25),x,.93,bz+2.15);mesh(new T.CylinderGeometry(.09,.12,.78,16),brass,x,.48,bz+2.15);mesh(new T.TorusGeometry(.25,.035,8,24),brass,x,.3,bz+2.15);mesh(new T.CylinderGeometry(.31,.31,.08,24),material(0x3b2944,.25,.35),x,.12,bz+2.15);}
 block(8,.035,4.1,material(0x261b35,.65,.1),bx,.015,bz+3.6);
 for(let i=0;i<5;i++){const marker=mesh(new T.TorusGeometry(.48,.055,8,32),new T.MeshBasicMaterial({color:0xff8bd2}),-2-i*1.35,.045,14-i*1.15,Math.PI/2);rings.push(marker);}
 mesh(new T.PlaneGeometry(3.2,.55),sign("BAR  ←","#ffe2f5"),-3.2,2.6,13.8);glow(0xff58c8,5.5,20,bx,5.9,bz+1.4);
 // VIP portrait gallery: original neon artwork, not real member photos.
 function guestPortrait(accent,secondary,label){
  const cv=document.createElement("canvas");cv.width=512;cv.height=720;const g=cv.getContext("2d");
  const grad=g.createLinearGradient(0,0,512,720);grad.addColorStop(0,"#100d27");grad.addColorStop(.55,"#1b2445");grad.addColorStop(1,"#321638");g.fillStyle=grad;g.fillRect(0,0,512,720);
  for(let i=0;i<34;i++){g.fillStyle="rgba(255,255,255,.65)";g.beginPath();g.arc((i*137)%512,(i*211)%720,1+(i%3),0,Math.PI*2);g.fill();}
  g.strokeStyle=accent;g.lineWidth=7;g.shadowColor=accent;g.shadowBlur=28;g.beginPath();g.arc(256,260,148,0,Math.PI*2);g.stroke();
  g.fillStyle=secondary;g.shadowColor=secondary;g.shadowBlur=38;g.beginPath();g.arc(256,224,72,0,Math.PI*2);g.fill();g.beginPath();g.ellipse(256,520,142,188,0,Math.PI,Math.PI*2);g.fill();
  g.shadowBlur=0;g.textAlign="center";g.fillStyle="#fff4fc";g.font="900 34px Arial";g.fillText(label,256,650);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tex});
 }
 const portraitData=[["#ff67c8","#b45aff","TONIGHT"],["#65eaff","#3974d8","SPOTLIGHT"],["#ffd17b","#e16c9e","VIP MOMENT"]];
 for(let i=0;i<3;i++){const z=-15+i*6.2,frame=material(0xd6b879,.22,.82),back=material(0x17152b,.3,.55);block(.2,2.85,2.12,frame,20.22,4.25,z);block(.22,2.57,1.84,back,20.08,4.25,z);mesh(new T.PlaneGeometry(1.72,2.43),guestPortrait(portraitData[i][0],portraitData[i][1],portraitData[i][2]),19.955,4.25,z,0,-Math.PI/2);glow(i===1?0x67eaff:0xff66c7,1.1,4,19.6,4.25,z);}
 mesh(new T.PlaneGeometry(5.6,.62),sign("THE VIP WALL  ✦  YOUR NIGHT, YOUR MOMENT","#ffe0f4"),19.9,6.15,-8.8,0,-Math.PI/2);
 const guestBase=mesh(new T.CylinderGeometry(.9,1.05,.24,48),material(0x30213f,.22,.78),14,.12,-1);
 const guestRing=mesh(new T.TorusGeometry(.92,.055,10,64),new T.MeshBasicMaterial({color:0xff75cf,transparent:true,opacity:.85}),14,.27,-1,Math.PI/2);
 const guestBeam=mesh(new T.ConeGeometry(1.45,6.4,40,1,true),new T.MeshBasicMaterial({color:0x9cecff,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide}),14,3.55,-1);
 const guestLight=new T.SpotLight(0xff8bd5,0,15,.34,.55,1.2);guestLight.position.set(14,8,-1);guestLight.target.position.set(14,.2,-1);scene.add(guestLight,guestLight.target);
 scene.userData.guestSpot={active:false,ring:guestRing,beam:guestBeam,light:guestLight,base:guestBase};
 // Lounge suites and interactive VIP tables
 const loungeTableStates=[];
 for(const z of [-7,5]){
  block(5,.55,2.5,material(0x492642,.55,.2),14,.45,z);block(5,1.2,.35,material(0x96517e,.5,.15),14,1.1,z-1);
  const tx=10.7,tz=z+1.9,top=mesh(new T.CylinderGeometry(.82,.86,.16,48),material(0x30243d,.2,.72),tx,.78,tz),rim=mesh(new T.TorusGeometry(.77,.035,10,48),trim,tx,.88,tz,Math.PI/2),stem=mesh(new T.CylinderGeometry(.12,.2,.68,20),trim,tx,.36,tz),foot=mesh(new T.CylinderGeometry(.48,.52,.1,32),trim,tx,.07,tz);
  const lampMat=new T.MeshBasicMaterial({color:0x8beaff}),lamp=mesh(new T.SphereGeometry(.2,20,16),lampMat,tx,1.12,tz),lampRing=mesh(new T.TorusGeometry(.27,.025,8,32),new T.MeshBasicMaterial({color:0xff8bd5}),tx,1.12,tz,Math.PI/2),light=new T.PointLight(0x7bdfff,2.2,8);light.position.set(tx,1.6,tz);scene.add(light);
  loungeTableStates.push({top,rim,lamp,lampRing,light,on:true,mood:0});
 }
 scene.userData.loungeTables=loungeTableStates;
 for(const x of [-18,18])for(const z of [-14,-6,2,10]){block(.42,7,.42,trim,x,3.5,z);glow(x<0?0xff5cba:0x6aeaff,1.2,8,x,4,z)}

 // Hidden Secret VIP Room — a separate walk-in suite tucked behind a glowing door.
 const secretFloor=material(0x21142e,.2,.72),secretWall=material(0x24172f,.42,.52),secretTrim=material(0xe2c27b,.2,.82,0x62431a);
 block(8.2,.22,8.6,secretFloor,-14,0,-5.5);
 block(8.2,.22,8.6,secretWall,-14,4.25,-5.5);
 block(.22,4.2,8.6,secretWall,-18.1,2.1,-5.5);
 block(.22,4.2,8.6,secretWall,-9.9,2.1,-5.5);
 block(8.2,4.2,.22,secretWall,-14,2.1,-9.8);
 block(8.2,4.2,.22,secretWall,-14,2.1,-1.2);
 // Gold architectural ribs and ceiling coves.
 for(const x of [-17.7,-10.3]){block(.12,3.8,.12,secretTrim,x,2,-5.5);glow(x< -14?0xff62c4:0x67eaff,2.2,7,x,3,-5.5);}
 for(const z of [-9.35,-1.65])block(7.5,.12,.12,secretTrim,-14,3.85,z);
 block(5.8,.16,.18,secretTrim,-14,3.75,-5.5);
 // A dramatic velvet feature wall and glowing central artwork.
 block(.12,3.1,5.2,material(0x391b43,.5,.35),-17.94,2,-5.5);
 const secretHalo=mesh(new T.TorusGeometry(1.25,.07,12,64),new T.MeshBasicMaterial({color:0xff75ce,emissive:0x8b245f}),-17.78,2.35,-5.5,0,Math.PI/2);
 mesh(new T.SphereGeometry(.72,32,24),new T.MeshPhysicalMaterial({color:0x7a55bd,metalness:.65,roughness:.18,emissive:0x29104d,emissiveIntensity:.8}),-17.55,2.35,-5.5);
 const secretSign=mesh(new T.PlaneGeometry(5.6,.75),sign("THE HIDDEN SANCTUARY","#ffe0f4"),-14,3.25,-9.66);
 // Low velvet sofas and a jewel-lit cocktail table.
 for(const z of [-7.65,-3.35]){
  block(2.7,.48,1.15,material(0x71365f,.48,.22),-12.1,.52,z);
  block(2.7,.7,.28,material(0x8a4775,.48,.18),-12.1,.92,z-((z< -5)?-.55:.55));
  for(const x of [-13.15,-11.05])block(.22,.42,.95,secretTrim,x,.65,z);
 }
 const secretTable=mesh(new T.CylinderGeometry(.95,1.02,.14,48),material(0x342642,.16,.82),-14,1,-5.5);
 mesh(new T.TorusGeometry(.9,.035,10,48),new T.MeshBasicMaterial({color:0x77eaff}),-14,1.09,-5.5,Math.PI/2);
 const secretLamp=glow(0xff68c9,3.5,10,-14,3.1,-5.5);glow(0x6beaff,2.2,8,-11,2.8,-8);glow(0xb27aff,2.2,8,-11,2.8,-3);
 // Doorway faces the main club; its frame is visible from the dance floor.
 block(.24,3.5,2.1,secretTrim,-9.78,1.8,-5.5);
 block(.3,2.95,1.55,material(0x3b1b43,.25,.72),-9.62,1.55,-5.5);
 mesh(new T.PlaneGeometry(1.3,2.55),sign("✦ SECRET VIP ✦","#ffe1f5"),-9.43,1.85,-5.5,0,Math.PI/2);
 const doorGlow=glow(0xff63c7,2.8,8,-9.2,2,-5.5);
 scene.userData.secretRoom={inside:false,doorGlow,halo:secretHalo,table:secretTable,lamp:secretLamp};
 // Invisible boundary barriers and feature proximity zones
 walls.push({x:-14,z:1,w:7.3,d:1.7},{x:10,z:-13.1,w:4.9,d:1.6},{x:14,z:-7,w:5.2,d:2.8},{x:14,z:5,w:5.2,d:2.8},{x:-10,z:8.5,w:7.2,d:1.45},{x:-10,z:6.65,w:7.1,d:.38});
 const grid=new T.GridHelper(42,42,0x594a78,0x302b4b);grid.position.y=.006;scene.add(grid);
}
let guestPanel=null;
let loungePanel=null;
let photoPanel=null;
function showPhotoBooth(){
 if(photoPanel){photoPanel.remove();photoPanel=null;}
 if(!document.getElementById("ad-photo-panel-style")){
  const style=document.createElement("style");style.id="ad-photo-panel-style";
  style.textContent=".ad-photo-panel{position:absolute;z-index:84;inset:0;display:grid;place-items:center;padding:18px;background:rgba(5,7,18,.76);backdrop-filter:blur(10px)}.ad-photo-card{position:relative;width:min(92%,430px);padding:24px;border:1px solid rgba(255,139,213,.45);border-radius:20px;background:linear-gradient(145deg,rgba(35,13,42,.98),rgba(8,22,42,.98));box-shadow:0 0 44px rgba(255,90,190,.18);color:#fff;text-align:center;font-family:Arial,sans-serif}.ad-photo-card h2{margin:8px 0}.ad-photo-card p{color:#d8d4e8;font-size:13px;line-height:1.5}.ad-photo-card button{width:100%;margin-top:9px;padding:13px;border:1px solid rgba(255,255,255,.18);border-radius:12px;background:rgba(255,255,255,.08);color:#fff;font-weight:800}.ad-photo-card .ad-photo-close{position:absolute;right:12px;top:10px;width:auto;padding:5px 10px;font-size:20}";
  document.head.appendChild(style);
 }
 photoPanel=document.createElement("div");photoPanel.className="ad-photo-panel";
 photoPanel.innerHTML='<div class="ad-photo-card" role="dialog" aria-modal="true" aria-label="Flash Lounge effects"><button class="ad-photo-close" type="button" aria-label="Close">×</button><p>✦ VIP AFTER DARK ✦</p><h2>The Flash Lounge</h2><p>Step into the glowing frame and choose your photo-moment lighting. This is a decorative in-world preview; camera capture and sharing are not connected.</p><button data-photo-mood="0">PINK DIAMOND FRAME</button><button data-photo-mood="1">ICE BLUE SPOTLIGHT</button><button data-photo-mood="2">GOLDEN GLAMOUR</button><button data-photo-toggle="1">TURN THE FLASH ON</button></div>';
 host.appendChild(photoPanel);
 photoPanel.addEventListener("click",e=>{
  if(e.target===photoPanel||e.target.closest(".ad-photo-close")){photoPanel.remove();photoPanel=null;return;}
  const s=scene.userData.photoBooth,m=e.target.closest("[data-photo-mood]"),t=e.target.closest("[data-photo-toggle]");
  if(m){const palette=[0xff62c4,0x69eaff,0xffc56e],col=palette[Number(m.dataset.photoMood)]||palette[0];s.mood=Number(m.dataset.photoMood);s.halo.material.color.setHex(col);s.floor.material.color.setHex(col);s.light.color.setHex(col);if(status)status.textContent="The Flash Lounge frame has changed. Step into the glowing arch!";return;}
  if(t){s.active=!s.active;s.light.intensity=s.active?38:0;s.halo.material.emissive.setHex(s.active?0x8d174f:0x000000);t.textContent=s.active?"TURN THE FLASH OFF":"TURN THE FLASH ON";if(status)status.textContent=s.active?"The Flash Lounge spotlight is on. Strike a pose!":"The Flash Lounge spotlight is off.";return;}
 });
}
function showLoungeTable(index){
 if(loungePanel){loungePanel.remove();loungePanel=null;}
 if(!document.getElementById("ad-lounge-panel-style")){
  const style=document.createElement("style");style.id="ad-lounge-panel-style";
  style.textContent=".ad-lounge-panel{position:absolute;z-index:83;inset:0;display:grid;place-items:center;padding:18px;background:rgba(5,7,18,.72);backdrop-filter:blur(9px)}.ad-lounge-card{position:relative;width:min(92%,430px);padding:24px;border:1px solid rgba(139,234,255,.4);border-radius:20px;background:linear-gradient(145deg,rgba(30,13,43,.97),rgba(8,24,43,.97));box-shadow:0 0 42px rgba(94,212,255,.16);color:#fff;text-align:center;font-family:Arial,sans-serif}.ad-lounge-card h2{margin:7px 0}.ad-lounge-card p{color:#d8d4e8;font-size:13px;line-height:1.5}.ad-lounge-card button{width:100%;margin-top:9px;padding:13px;border:1px solid rgba(255,255,255,.18);border-radius:12px;background:rgba(255,255,255,.08);color:#fff;font-weight:800}.ad-lounge-card .ad-lounge-close{position:absolute;right:12px;top:10px;width:auto;padding:5px 10px;font-size:20px}";
  document.head.appendChild(style);
 }
 loungePanel=document.createElement("div");loungePanel.className="ad-lounge-panel";
 loungePanel.innerHTML='<div class="ad-lounge-card" role="dialog" aria-modal="true" aria-label="VIP lounge table"><button class="ad-lounge-close" type="button" aria-label="Close">×</button><p>✦ THE VIP LOUNGE ✦</p><h2>Your table, your atmosphere</h2><p>Set the glow around your lounge table. These controls change the local 3D room.</p><button data-lounge-light="toggle">✧ TABLE LANTERN: '+(scene.userData.loungeTables[index].on?"ON":"OFF")+'</button><button data-lounge-mood="0">STARDUST · ICE BLUE</button><button data-lounge-mood="1">ROSE VELVET · PINK</button><button data-lounge-mood="2">GOLDEN HOUR · AMBER</button></div>';
 host.appendChild(loungePanel);
 loungePanel.addEventListener("click",e=>{
  if(e.target===loungePanel||e.target.closest(".ad-lounge-close")){loungePanel.remove();loungePanel=null;return;}
  const s=scene.userData.loungeTables[index],lightBtn=e.target.closest("[data-lounge-light]"),moodBtn=e.target.closest("[data-lounge-mood]");
  if(lightBtn){s.on=!s.on;s.light.intensity=s.on?2.2:0;s.lamp.visible=s.on;s.lampRing.visible=s.on;lightBtn.textContent="✧ TABLE LANTERN: "+(s.on?"ON":"OFF");if(status)status.textContent=s.on?"Your VIP table lantern is glowing.":"Your VIP table lantern is off.";return;}
  if(moodBtn){const palettes=[{color:0x8beaff,ring:0x8beaff},{color:0xff72c8,ring:0xffb2df},{color:0xffc36d,ring:0xffe0a1}],p=palettes[Number(moodBtn.dataset.loungeMood)]||palettes[0];s.mood=Number(moodBtn.dataset.loungeMood);s.light.color.setHex(p.color);s.lamp.material.color.setHex(p.color);s.lampRing.material.color.setHex(p.ring);s.rim.material.color.setHex(p.ring);if(status)status.textContent="Lounge atmosphere changed. Make yourself comfortable.";return;}
 });
}
function setGuestSpotlight(active){
 const s=scene&&scene.userData.guestSpot;if(!s)return;s.active=active;s.light.intensity=active?48:0;s.beam.visible=active;s.ring.material.opacity=active?1:.45;s.ring.material.color.setHex(active?0x9cecff:0xff75cf);
 if(status)status.textContent=active?"You're in the VIP spotlight! The guest podium is glowing.":"The guest spotlight is resting. Step back in whenever you're ready.";
}
function showGuestSpotlight(){
 if(guestPanel){guestPanel.remove();guestPanel=null;}
 if(!document.getElementById("ad-guest-panel-style")){const style=document.createElement("style");style.id="ad-guest-panel-style";style.textContent=".ad-guest-panel{position:absolute;z-index:82;inset:0;display:grid;place-items:center;padding:18px;background:rgba(5,7,18,.72);backdrop-filter:blur(9px)}.ad-guest-card{position:relative;width:min(92%,430px);padding:24px;border:1px solid rgba(255,160,222,.42);border-radius:20px;background:linear-gradient(145deg,rgba(35,12,43,.97),rgba(8,24,43,.97));box-shadow:0 0 42px rgba(255,73,190,.2);color:#fff;text-align:center;font-family:Arial,sans-serif}.ad-guest-card h2{margin:7px 0;font-size:25px}.ad-guest-card p{color:#ded8ed;font-size:13px;line-height:1.5}.ad-guest-card button{width:100%;margin-top:10px;padding:13px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:linear-gradient(90deg,#a83e91,#286d91);color:white;font-weight:800;letter-spacing:.08em}.ad-guest-close{position:absolute!important;right:12px;top:10px;width:auto!important;padding:4px 10px!important;background:rgba(255,255,255,.08)!important;font-size:20px}.ad-guest-kicker{color:#9feaff!important;font-size:10px!important;font-weight:800;letter-spacing:.28em}";document.head.appendChild(style);}
 guestPanel=document.createElement("div");guestPanel.className="ad-guest-panel";guestPanel.innerHTML='<div class="ad-guest-card" role="dialog" aria-modal="true" aria-label="Guest spotlight"><button class="ad-guest-close" type="button" aria-label="Close">×</button><p class="ad-guest-kicker">✦ THE VIP WALL ✦</p><h2>Your moment in the lights</h2><p>Step onto the glowing podium and light up the room. This is a local visual preview; member photos and shared live guest profiles are not connected yet.</p><button type="button" data-spot="on">✧ TAKE THE SPOTLIGHT</button><button type="button" data-spot="off">TURN SPOTLIGHT OFF</button></div>';
 host.appendChild(guestPanel);guestPanel.addEventListener("click",e=>{if(e.target===guestPanel||e.target.closest(".ad-guest-close")){guestPanel.remove();guestPanel=null;return;}const b=e.target.closest("[data-spot]");if(b)setGuestSpotlight(b.dataset.spot==="on");});
}
function showArrivalWelcome(){
 if(document.getElementById("ad-arrival-welcome"))return;
 if(!document.getElementById("ad-arrival-welcome-style")){
  const style=document.createElement("style");style.id="ad-arrival-welcome-style";
  style.textContent="@keyframes adWelcomeIn{0%{opacity:0;transform:translateY(18px) scale(.96);filter:blur(7px)}18%{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}76%{opacity:1}100%{opacity:0;transform:translateY(-10px) scale(1.02);filter:blur(3px)}}@keyframes adWelcomeLine{0%,100%{transform:scaleX(.25);opacity:.35}45%{transform:scaleX(1);opacity:1}}.ad-arrival-welcome{position:fixed;z-index:9999;top:clamp(62px,12vh,118px);left:12px;right:12px;display:flex;justify-content:center;pointer-events:none;text-align:center;animation:adWelcomeIn 3.4s ease both}.ad-arrival-welcome-card{max-width:min(92vw,560px);padding:17px 26px 15px;border:1px solid rgba(255,190,236,.38);border-radius:18px;background:linear-gradient(135deg,rgba(24,8,34,.88),rgba(10,23,43,.82));box-shadow:0 0 38px rgba(255,73,190,.24),inset 0 0 25px rgba(104,220,255,.08);backdrop-filter:blur(12px)}.ad-arrival-kicker{margin:0 0 7px;color:#9feeff;font:700 10px/1.4 Arial,sans-serif;letter-spacing:.34em}.ad-arrival-title{margin:0;color:#fff2fb;font:900 clamp(20px,4.8vw,31px)/1.12 Arial,sans-serif;letter-spacing:.09em;text-shadow:0 0 12px #ff63c8,0 0 26px rgba(115,210,255,.55)}.ad-arrival-rule{height:2px;width:70%;margin:11px auto 9px;background:linear-gradient(90deg,transparent,#ff70ca,#8beaff,transparent);transform-origin:center;animation:adWelcomeLine 1.8s ease-in-out infinite}.ad-arrival-tag{margin:0;color:#f3d9ed;font:600 11px/1.5 Arial,sans-serif;letter-spacing:.2em}";
  document.head.appendChild(style);
 }
 const overlay=document.createElement("div");overlay.id="ad-arrival-welcome";overlay.className="ad-arrival-welcome";
 overlay.innerHTML='<div class="ad-arrival-welcome-card"><p class="ad-arrival-kicker">✦ THE VELVET DOORS ARE OPEN ✦</p><h2 class="ad-arrival-title">WELCOME TO VIP AFTER DARK</h2><div class="ad-arrival-rule"></div><p class="ad-arrival-tag">YOUR NIGHT. YOUR WORLD.</p></div>';
 document.body.appendChild(overlay);setTimeout(()=>overlay.remove(),3600);
}
let djPanel=null;
function showDJBooth(){
 if(djPanel){djPanel.remove();djPanel=null;}
 if(!document.getElementById("ad-dj-panel-style")){
  const style=document.createElement("style");style.id="ad-dj-panel-style";
  style.textContent=".ad-dj-panel{position:absolute;z-index:80;inset:0;display:grid;place-items:center;padding:18px;background:rgba(5,7,18,.72);backdrop-filter:blur(9px)}.ad-dj-card{position:relative;width:min(92%,460px);padding:24px;border:1px solid rgba(128,224,255,.42);border-radius:20px;background:linear-gradient(145deg,rgba(31,13,43,.97),rgba(8,24,43,.97));box-shadow:0 0 42px rgba(94,212,255,.18),0 0 32px rgba(255,75,190,.16);color:#fff;text-align:center;font-family:Arial,sans-serif}.ad-dj-card h2{margin:6px 0 8px;font-size:25px;letter-spacing:.04em}.ad-dj-card p{color:#d7d4e8;font-size:13px;line-height:1.5}.ad-dj-kicker{color:#9feaff!important;font-size:10px!important;font-weight:800;letter-spacing:.28em}.ad-dj-sets{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:18px 0}.ad-dj-sets button,.ad-dj-close{border:1px solid rgba(255,255,255,.18);border-radius:12px;background:rgba(255,255,255,.07);color:#fff;padding:13px 10px;font-weight:800;cursor:pointer}.ad-dj-sets button:active{transform:scale(.98)}.ad-dj-sets small{display:block;margin-top:5px;color:#c7c8dc;font-size:10px;font-weight:500}.ad-dj-close{position:absolute;right:12px;top:12px;padding:5px 10px;font-size:20px}";
  document.head.appendChild(style);
 }
 djPanel=document.createElement("div");djPanel.className="ad-dj-panel";
 djPanel.innerHTML='<div class="ad-dj-card" role="dialog" aria-modal="true" aria-label="VIP DJ booth"><button class="ad-dj-close" type="button" aria-label="Close">×</button><p class="ad-dj-kicker">✦ THE VIP DJ BOOTH ✦</p><h2>Set the room's energy</h2><p>Choose a visual set. The dance-floor lights will change to match your night.</p><div class="ad-dj-sets"><button data-set="0">MIDNIGHT HOUSE<small>Electric violet + blue</small></button><button data-set="1">NEON POP<small>Hot pink + aqua</small></button><button data-set="2">GOLDEN HOUR<small>Amber + rose</small></button><button data-set="3">DREAMWAVE<small>Ice blue + lavender</small></button></div><p class="ad-dj-note">Visual lighting preview · no licensed music is playing.</p></div>';
 host.appendChild(djPanel);
 djPanel.addEventListener("click",e=>{
  if(e.target===djPanel||e.target.closest(".ad-dj-close")){djPanel.remove();djPanel=null;return;}
  const b=e.target.closest("[data-set]");if(!b)return;
  const palettes=[[0x9b78ff,0x55dfff,0x6148d8,0xc6a5ff],[0xff3fb4,0x4deeff,0xff78d5,0x9bfff0],[0xffbd62,0xff6f91,0xffdc9a,0xd78b72],[0xa9d9ff,0xc9aaff,0x73efff,0xe3d5ff]];
  const names=["Midnight House","Neon Pop","Golden Hour","Dreamwave"],colors=palettes[Number(b.dataset.set)]||palettes[0];
  if(scene.userData.discoSpots)scene.userData.discoSpots.forEach((s,i)=>s.mesh.material.color.setHex(colors[i%colors.length]));
  rings.forEach((r,i)=>r.material.color.setHex(colors[i%colors.length]));
  if(status)status.textContent=names[Number(b.dataset.set)]+" visual set is live. The dance floor is glowing!";
  djPanel.remove();djPanel=null;
 });
}
function createArrivalEffect(){
 const group=new T.Group();group.position.set(camera.position.x,0,camera.position.z);scene.add(group);
 const ring=new T.Mesh(new T.TorusGeometry(1.15,.055,12,72),new T.MeshBasicMaterial({color:0xff7bd0,transparent:true,opacity:.95}));
 ring.rotation.x=Math.PI/2;ring.position.y=.08;group.add(ring);
 const inner=new T.Mesh(new T.TorusGeometry(.72,.025,10,64),new T.MeshBasicMaterial({color:0x78eaff,transparent:true,opacity:.9}));
 inner.rotation.x=Math.PI/2;inner.position.y=.1;group.add(inner);
 const count=84,positions=new Float32Array(count*3),velocities=[];
 for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=.7+Math.random()*2.4;positions[i*3]=Math.cos(a)*(.2+Math.random()*.45);positions[i*3+1]=.25+Math.random()*.5;positions[i*3+2]=Math.sin(a)*(.2+Math.random()*.45);velocities.push([Math.cos(a)*s,.8+Math.random()*2.1,Math.sin(a)*s]);}
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(positions,3));
 const points=new T.Points(geo,new T.PointsMaterial({color:0xffc8ed,size:.095,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending}));
 group.add(points);const light=new T.PointLight(0xff62c4,5,9);light.position.y=1.8;group.add(light);
 arrivalEffect={group,ring,inner,points,velocities,elapsed:0};showArrivalWelcome();if(status)status.textContent="A little arrival magic… welcome to VIP After Dark!";
}
function updateArrival(dt){
 if(!arrivalEffect)return;const a=arrivalEffect;a.elapsed+=dt;const pos=a.points.geometry.attributes.position;
 for(let i=0;i<a.velocities.length;i++){pos.array[i*3]+=a.velocities[i][0]*dt;pos.array[i*3+1]+=a.velocities[i][1]*dt;pos.array[i*3+2]+=a.velocities[i][2]*dt;}
 pos.needsUpdate=true;const fade=Math.max(0,1-a.elapsed/2.4);a.points.material.opacity=fade;a.ring.material.opacity=fade;a.inner.material.opacity=fade;
 a.ring.scale.setScalar(1+a.elapsed*.75);a.inner.scale.setScalar(1+a.elapsed*.48);a.group.children[3].intensity=5*fade;
 if(a.elapsed>2.5){scene.remove(a.group);a.points.geometry.dispose();a.points.material.dispose();a.ring.material.dispose();a.inner.material.dispose();arrivalEffect=null;}
}
function resize(){if(!renderer)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
function vibe(name){const p=vibes[name]||vibes.velvet;if(scene){scene.background.setHex(p.bg);scene.fog.color.setHex(p.fog)}lights.forEach((l,i)=>{if(l.color)l.color.setHex(p.colors[i%4])});rings.forEach((r,i)=>r.material.color.setHex(p.colors[i%4]));document.querySelectorAll("[data-vip-vibe]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.vipVibe===name)));const s=document.getElementById("after-dark-status");if(s)s.textContent=name.charAt(0).toUpperCase()+name.slice(1)+" atmosphere selected."}
function blocked(x,z){if(x< -19.1||x>19.1||z< -20.5||z>20.5)return true;return walls.some(w=>Math.abs(x-w.x)<w.w/2+.48&&Math.abs(z-w.z)<w.d/2+.48)}
const drinks=[["Velvet Berry Fizz","Berry · sparkling · zero-proof"],["Starlight Citrus","Citrus · chilled · zero-proof"],["Neon Garden Cooler","Mint · lime · zero-proof"],["Ruby Sunset","Pomegranate · orange · zero-proof"],["Sparkling Water","Bright and refreshing"],["Peach Glow","Peach · bubbles · zero-proof"]];
let activeDrink=null,heldDrink=null;
function makeDrink(index){
 const palette=[0xc94f91,0xf2b84b,0x42c6a0,0xb83e58,0x9bdff4,0xf3a66f],group=new T.Group();
 const glassMat=new T.MeshBasicMaterial({color:0xe6fbff,transparent:true,opacity:.34,side:T.DoubleSide});
 const liquidMat=new T.MeshBasicMaterial({color:palette[index%palette.length]});
 const brightMat=new T.MeshBasicMaterial({color:0xffffff});
 mesh(new T.CylinderGeometry(.17,.135,.48,32,1,true),glassMat,0,.25,0,0,0,0,group);
 mesh(new T.CylinderGeometry(.132,.12,.23,28),liquidMat,0,.16,0,0,0,0,group);
 mesh(new T.TorusGeometry(.17,.018,10,36),brightMat,0,.5,0,0,0,0,group);
 mesh(new T.CylinderGeometry(.015,.015,.34,10),new T.MeshBasicMaterial({color:0xfff1c9}),.065,.53,0,0,0,.12,group);
 mesh(new T.SphereGeometry(.085,18,12),new T.MeshBasicMaterial({color:index===1?0xffd35a:0xff8dbd}),-.055,.39,.045,0,0,0,group);
 mesh(new T.TorusGeometry(.11,.018,8,24),new T.MeshBasicMaterial({color:0xffffff}),-.055,.39,.045,Math.PI/2,0,0,group);
 group.scale.setScalar(1.65);
 return group;
}
function pickUpDrink(){
 if(!activeDrink||heldDrink)return;
 heldDrink=activeDrink;scene.remove(heldDrink);camera.add(heldDrink);
 heldDrink.visible=true;heldDrink.position.set(.42,-.28,-.82);heldDrink.rotation.set(0,0,0);heldDrink.scale.setScalar(2.15);
 if(menu)menu.classList.remove("open");
 if(status)status.textContent=drinks[heldDrink.userData.drinkIndex][0]+" is in your hand. Press INTERACT or E to set it back on the bar.";
}
function setDownDrink(){
 if(!heldDrink)return;
 camera.remove(heldDrink);scene.add(heldDrink);
 heldDrink.position.set(-8.6,1.74,9.12);heldDrink.rotation.set(0,0,0);
 activeDrink=heldDrink;heldDrink=null;
 if(status)status.textContent="Your drink is resting on the Velvet Bar. Choose another drink or pick it up again.";
}
function showBar(){
 if(!menu){
  menu=document.createElement("div");menu.className="ad-new-menu";
  menu.innerHTML='<div class="ad-new-menu-card"><button type="button" class="ad-new-close" aria-label="Close">×</button><p class="eyebrow">✦ THE VELVET BAR</p><h2>What are we pouring?</h2><p>Choose a virtual zero-proof drink for your night.</p><div class="ad-new-drinks">'+drinks.map((d,i)=>'<button type="button" data-drink="'+i+'"><strong>'+d[0]+'</strong><small>'+d[1]+'</small></button>').join("")+'</div><p class="ad-new-message" aria-live="polite">The bar is open.</p><button type="button" class="ad-drink-action" hidden>✧ PICK UP DRINK</button><button type="button" class="ad-drink-action ad-stand-action" hidden>✧ STAND UP</button><small>Virtual preview only · no purchase or payment.</small></div>';
  host.appendChild(menu);
  menu.addEventListener("click",e=>{
   if(e.target===menu||e.target.closest(".ad-new-close")){menu.classList.remove("open");return}
   if(e.target.closest(".ad-stand-action")){standUp();menu.classList.remove("open");return}if(e.target.closest(".ad-drink-action")){if(heldDrink)setDownDrink();else pickUpDrink();return}
   const btn=e.target.closest("[data-drink]");
   if(btn){
    const i=Number(btn.dataset.drink),d=drinks[i];
    if(activeDrink&&activeDrink!==heldDrink)scene.remove(activeDrink);
    activeDrink=makeDrink(i);activeDrink.userData.drinkIndex=i;
    activeDrink.position.set(-8.6,1.74,9.12);scene.add(activeDrink);
    pickUpDrink();
    menu.querySelector(".ad-new-message").textContent=d[0]+" is now in your hand. Enjoy your night!";
    const action=menu.querySelector(".ad-drink-action");action.hidden=true;action.textContent="✧ SET DOWN DRINK";
   }
  });
 }
 menu.classList.add("open");
 const action=menu.querySelector(".ad-drink-action");
 if(action){action.hidden=!activeDrink||!!heldDrink;action.textContent="✧ PICK UP DRINK"}const stand=menu.querySelector(".ad-stand-action");if(stand)stand.hidden=!seated;
}
function sitDown(seat,area="bar"){seated=true;seatedArea=area;seatReturn={x:camera.position.x,y:camera.position.y,z:camera.position.z};camera.position.set(seat.x,1.86,seat.z);if(status)status.textContent=area==="bar"?"You are seated at the Velvet Bar. Press INTERACT or E to order, or stand up.":"You are relaxing in the VIP lounge. Press INTERACT or E to stand up.";}function standUp(){if(!seated)return;seated=false;if(seatReturn){camera.position.set(seatReturn.x,1.68,seatReturn.z);seatReturn=null;}if(status)status.textContent="You are back on your feet. Enjoy the night!";}function toggleSecretRoom(){const s=scene&&scene.userData.secretRoom;if(!s)return;if(!s.inside){s.inside=true;camera.position.set(-13.9,1.68,-5.5);yaw=-Math.PI/2;if(status)status.textContent="Welcome to The Hidden Sanctuary. Press INTERACT or E at the glowing doorway to return to the main club.";}else{s.inside=false;camera.position.set(-8.1,1.68,-5.5);yaw=Math.PI/2;if(status)status.textContent="Back in VIP After Dark. Your secret suite is waiting whenever you return.";}}\nfunction interact(){if(scene&&scene.userData.secretRoom&&Math.hypot(camera.position.x+9.1,camera.position.z+5.5)<3.4){toggleSecretRoom();return}if(guestPanel){guestPanel.remove();guestPanel=null;return}if(photoPanel){photoPanel.remove();photoPanel=null;return}if(loungePanel){loungePanel.remove();loungePanel=null;return}if(djPanel){djPanel.remove();djPanel=null;return}if(menu&&menu.classList.contains("open")){menu.classList.remove("open");return}if(seated){if(seatedArea==="bar"){showBar();if(status)status.textContent="You're seated at the Velvet Bar. Choose a virtual drink, or use STAND UP when you're ready.";}else{standUp();}return}const x=camera.position.x,z=camera.position.z;if(heldDrink){setDownDrink();return}const nearestSeat=[...seats.map(s=>({...s,area:"bar"})),...loungeSeats.map(s=>({...s,area:"lounge"}))].map(s=>({...s,d:Math.hypot(x-s.x,z-s.z)})).sort((a,b)=>a.d-b.d)[0];if(nearestSeat&&nearestSeat.d<1.8){sitDown(nearestSeat,nearestSeat.area);return}if(Math.hypot(x+10,z-10.65)<5.2){showBar();if(status)status.textContent="You're at the Velvet Bar. Choose a virtual drink.";return}if(Math.hypot(x-10,z+13)<4){showDJBooth();if(status)status.textContent="Welcome to the DJ booth. Choose the visual atmosphere for the dance floor.";return}if(Math.hypot(x+14,z+11.2)<3.8){showPhotoBooth();if(status)status.textContent="Welcome to the Flash Lounge. Choose a lighting frame.";return}if(Math.hypot(x-14,z+1)<3.8){showGuestSpotlight();if(status)status.textContent="Welcome to the VIP Wall. Step into the guest spotlight.";return}if(Math.hypot(x,z+2)<5.5){const active=!scene.userData.partyMode;scene.userData.partyMode=active;const palette=[0xff4fc8,0x55eaff,0xffd36c,0x9c7bff,0x63ffc8,0xff78a8];scene.userData.partyLasers.forEach((l,i)=>{l.mesh.material.opacity=active?.82:.08;l.mesh.material.color.setHex(palette[i]);});rings.forEach(r=>r.material.opacity=active?1:.72);if(status)status.textContent=active?"✦ PARTY MODE ON — neon lasers are sweeping the dance floor! Press INTERACT again to switch them off.":"Party Mode is off. The dance floor returns to its soft glow.";return}const tableIndex=[-5.1,6.9].findIndex(tz=>Math.hypot(x-10.7,z-tz)<3.4);if(tableIndex>=0){showLoungeTable(tableIndex);if(status)status.textContent="Welcome to your VIP lounge table. Choose its lighting and atmosphere.";return}if(Math.hypot(x-14,z-5)<5){if(status)status.textContent="Welcome to the VIP lounge. Take a seat or explore a table.";return}if(status)status.textContent="Explore the room. The huge pink VELVET BAR sign is ahead and to your left."}
function start(){if(started)return;started=true;if(!renderer){try{build();resize()}catch(e){started=false;if(status)status.textContent="Venue startup error: "+(e&&e.message?e.message:String(e));console.error("VIP After Dark startup error",e);return}}if(!arrivalDone){createArrivalEffect();arrivalDone=true;}if(status)status.textContent="You're inside VIP After Dark. Walk toward the glowing bar on your left.";const animate=()=>{if(!started)return;raf=requestAnimationFrame(animate);const dt=Math.min(.04,clockDelta());updateArrival(dt);const forward=seated?0:(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y;const side=seated?0:(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x;const len=Math.hypot(forward,side)||1;const speed=6.2*dt;const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)/len*speed,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)/len*speed;if(!blocked(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(!blocked(camera.position.x,camera.position.z+dz))camera.position.z+=dz;camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;rings.forEach((r,i)=>{r.rotation.z+=dt*(i%2?-.14:.18)});if(scene.userData.secretRoom){const pulse=.55+.35*Math.sin(performance.now()*.0018);scene.userData.secretRoom.halo.scale.setScalar(1+.045*pulse);scene.userData.secretRoom.doorGlow.intensity=2.2+1.5*pulse;}if(scene.userData.arrivalLights){const pulse=.42+.28*(.5+.5*Math.sin(performance.now()*.0022));scene.userData.arrivalLights.forEach((m,i)=>{m.opacity=pulse+(i*.06)})}if(scene.userData.discoBall)scene.userData.discoBall.rotation.y+=dt*.32;if(scene.userData.partyMode&&scene.userData.partyLasers)scene.userData.partyLasers.forEach((l,i)=>{const t=performance.now()*.00045+l.phase;l.mesh.rotation.x=Math.sin(t)*.62;l.mesh.rotation.z=Math.cos(t*.83)*.7;l.mesh.position.x=l.baseX+Math.sin(t*.7)*1.2;l.mesh.position.z=l.baseZ+Math.cos(t*.8)*1.1;l.mesh.material.opacity=.58+.28*Math.sin(t*2+i)});if(scene.userData.discoSpots)scene.userData.discoSpots.forEach((s,i)=>{const a=s.phase+performance.now()*.00018*s.speed;s.mesh.position.x=Math.cos(a)*s.radius;s.mesh.position.z=-2+Math.sin(a)*s.radius;s.mesh.material.opacity=.55+.3*Math.sin(a*2+i)});renderer.render(scene,camera)};animate()}
let lastTime=0;function clockDelta(){const now=performance.now(),d=lastTime?Math.min(.04,(now-lastTime)/1000):.016;lastTime=now;return d}
window.startVipAfterDark3D=start;window.setVipAfterDarkVibe=vibe;
document.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE"&&!e.repeat)interact();if(e.code==="Escape"){if(menu)menu.classList.remove("open");if(djPanel){djPanel.remove();djPanel=null}if(guestPanel){guestPanel.remove();guestPanel=null}if(loungePanel){loungePanel.remove();loungePanel=null}}});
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