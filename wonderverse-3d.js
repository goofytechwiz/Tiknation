/* Wonderverse 3D walkable venue. Requires the Three.js UMD build loaded before this file. */
(()=> {
 const frame=document.getElementById("wonderverse-frame"),canvas=document.getElementById("wonderverse-canvas");
 if(!frame||!canvas)return;
 const status=document.getElementById("realm-status"),mix=document.getElementById("realm-mix-status"),held=document.getElementById("realm-held-prop");
 if(!window.THREE){status.textContent="3D library did not load — refresh to retry.";mix.textContent="The walkable scene needs a connection to load its 3D engine.";return;}
 const T=window.THREE;let renderer,scene,camera,player,heldMesh=null,selected="guitar",yaw=0,pitch=.16,drag=null,last=performance.now();
 const keys={},touch={forward:false,back:false,left:false,right:false},objects={},decor=[];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const mat=(color,roughness=.55,metalness=.12,emissive=0)=>new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?1.2:0});
 function box(parent,x,y,z,w,h,d,m,name=""){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;o.name=name;parent.add(o);return o;}
 function cyl(parent,x,y,z,r1,r2,h,m,n=24){const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;}
 function light(color,intensity,distance){return new T.PointLight(color,intensity,distance,2);}
 function instrument(id,x,z){
  const g=new T.Group();g.position.set(x,0,z);scene.add(g);objects[id]=g;
  const gold=mat("#f8d58a",.25,.72,"#f8b64a"),violet=mat("#a58bff",.28,.5,"#6d42ff"),cyan=mat("#66e9f5",.28,.48,"#28c9ff"),dark=mat("#171d3c",.34,.55),white=mat("#fff2dc",.35,.2);
  if(id==="guitar"){const body=new T.Mesh(new T.SphereGeometry(.48,24,16),violet);body.scale.set(.72,1,.23);body.position.set(0,.72,0);g.add(body);const neck=box(g,0,1.42,0,.14,1.12,.13,gold);neck.rotation.z=-.12;for(let i=0;i<5;i++){const s=box(g,-.16+i*.08,1.4,.09,.012,1.25,.012,white);s.rotation.z=-.12;}const hole=new T.Mesh(new T.TorusGeometry(.14,.025,8,24),gold);hole.position.set(0,.7,.22);g.add(hole);}
  else if(id==="keys"){box(g,0,.72,0,1.55,.3,.65,dark);for(let i=0;i<14;i++)box(g,-.68+i*.102,.9,.08,.09,.09,.48,white);for(let i=0;i<9;i++)box(g,-.58+i*.153,.97,-.08,.065,.09,.25,dark);box(g,0,.34,0,1.25,.12,.4,gold);}
  else if(id==="drums"){[-.48,.45].forEach((xx,i)=>{const d=cyl(g,xx,.72,0,.4,.4,.42,i?violet:cyan);d.rotation.x=Math.PI/2;});cyl(g,0,.92,-.36,.48,.48,.18,gold);const s1=box(g,-.2,1.35,.12,.055,.8,.055,white);s1.rotation.z=.35;const s2=box(g,.25,1.35,.12,.055,.8,.055,white);s2.rotation.z=-.35;}
  else if(id==="mic"){cyl(g,0,.88,0,.09,.09,.9,gold);const head=new T.Mesh(new T.SphereGeometry(.2,16,12),cyan);head.position.y=1.42;g.add(head);cyl(g,0,.12,0,.38,.38,.12,dark);}
  else{box(g,0,.72,0,1.7,.28,.85,dark);[-.48,.48].forEach(xx=>{const disc=cyl(g,xx,.9,0,.3,.3,.06,violet,32);const ring=new T.Mesh(new T.TorusGeometry(.2,.025,8,32),gold);ring.rotation.x=Math.PI/2;ring.position.set(xx,.94,0);g.add(ring);});box(g,0,1,0,.35,.12,.55,cyan);}
  const aura=new T.Mesh(new T.TorusGeometry(.8,.035,8,48),new T.MeshBasicMaterial({color:({guitar:0xff8fe2,keys:0x7beaff,drums:0xffd37a,mic:0x8dffc8,dj:0xb99aff})[id]}));aura.rotation.x=Math.PI/2;aura.position.y=.08;g.add(aura);
 }
 function build(){
  scene=new T.Scene();scene.background=new T.Color("#080b25");scene.fog=new T.FogExp2("#11133d",.018);
  camera=new T.PerspectiveCamera(62,1,.1,180);renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  scene.add(new T.HemisphereLight(0xb8c8ff,0x211238,2));const moon=new T.DirectionalLight(0xc5b6ff,2.1);moon.position.set(-8,18,8);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);scene.add(moon);
  const floorMat=mat("#191d48",.78,.16),edge=mat("#8c6be8",.28,.65,"#5c38bf"),stage=mat("#30205e",.32,.42),gold=mat("#ffd98a",.25,.7,"#e7a73b");
  const floor=new T.Mesh(new T.PlaneGeometry(90,90),floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=-.08;floor.receiveShadow=true;scene.add(floor);const grid=new T.GridHelper(80,80,0x6b60b6,0x302d68);grid.position.y=-.055;scene.add(grid);
  box(scene,0,.62,-13,22,1.25,9,stage,"main-stage");box(scene,0,.28,-8.45,22,.18,.22,edge);box(scene,0,5.2,-17.2,23,9,.55,mat("#20164c"));box(scene,0,5.4,-16.88,12,4.3,.12,mat("#251e65",.22,.45,"#5535c8"));
  for(let i=0;i<6;i++)box(scene,0,.12+i*.11,-7.35-i*.48,8+i*1.5,.22,.55,gold);
  box(scene,0,10,-15.2,25,.28,.35,mat("#9d9ab8",.25,.85));
  for(let i=0;i<7;i++){const x=-10.5+i*3.5;cyl(scene,x,9.55,-15.1,.22,.28,.42,gold);const l=light(i%2?0x6cecff:0xff80d5,2.8,24);l.position.set(x,9,-14);scene.add(l);const beam=new T.Mesh(new T.ConeGeometry(2.5,10,24,1,true),new T.MeshBasicMaterial({color:i%2?0x5deaff:0xff69c8,transparent:true,opacity:.07,side:T.DoubleSide,depthWrite:false}));beam.position.set(x,4.5,-13);beam.rotation.x=Math.PI;scene.add(beam);decor.push(beam);}
  for(const side of [-1,1]){for(let i=0;i<4;i++){const x=side*(14+i*.9),h=5+i%2*2;box(scene,x,h/2-.1,-12,1.1,h,1.1,mat(i%2?"#433b91":"#3b477f",.28,.55,"#4c42a8"));const cap=cyl(scene,x,h,-12,.8,.15,.8,edge,6);cap.rotation.y=.4;}box(scene,side*18,1,-3,6,2,18,mat("#20264d",.5,.35));box(scene,side*14.8,1.6,-3,.12,2.5,18,edge);}
  box(scene,0,.05,-26,24,.2,10,mat("#131a3b"));box(scene,0,2.2,-31,24,4.4,.4,mat("#211a4d"));
  for(let x=-6;x<=6;x+=2)for(let z=-1;z<=5;z+=2){const tile=box(scene,x,.035,z,1.86,.08,1.86,mat((Math.abs(x/2+z/2)%3===0)?"#4d2e83":"#203d70",.25,.4,(x+z)%4===0?"#4d2eaa":"#143c65"));tile.userData.pulse=Math.random()*6;}
  for(let i=0;i<36;i++){const a=i/36*Math.PI*2,r=24+(i%4)*2,o=new T.Mesh(new T.OctahedronGeometry(.65+(i%3)*.2),mat(i%3===0?"#55dce9":i%3===1?"#a36cff":"#ef7ac4",.2,.45,"#7e49e7"));o.position.set(Math.cos(a)*r,.8+(i%4)*.25,Math.sin(a)*r);scene.add(o);decor.push(o);}
  instrument("guitar",-7,-2);instrument("keys",7,-2);instrument("drums",-10,5);instrument("mic",10,5);instrument("dj",0,7);
  Object.values(objects).forEach(g=>{const p=new T.Mesh(new T.CylinderGeometry(1.25,1.4,.35,40),mat("#34235f",.3,.5,"#542b9d"));p.position.set(g.position.x,.18,g.position.z);scene.add(p);});
  player=new T.Group();scene.add(player);player.position.set(0,0,18);const body=new T.Mesh(new T.CapsuleGeometry(.42,.85,5,10),mat("#e0b5ff",.48,.12));body.position.y=1.15;body.castShadow=true;player.add(body);const head=new T.Mesh(new T.SphereGeometry(.34,20,16),mat("#ffd5bd",.55,.05));head.position.y=2.05;player.add(head);const hat=new T.Mesh(new T.ConeGeometry(.48,.75,8),mat("#5b3a9e",.38,.25,"#4c2c8e"));hat.position.y=2.62;player.add(hat);
  [[-12,7,5,0xff68cb],[12,7,5,0x63dfff],[0,8,-25,0xffd66f]].forEach(([x,y,z,c])=>{const l=light(c,3.5,35);l.position.set(x,y,z);scene.add(l);});
  const count=260,pos=new Float32Array(count*3);for(let i=0;i<count;i++){pos[i*3]=(Math.random()-.5)*65;pos[i*3+1]=Math.random()*12;pos[i*3+2]=(Math.random()-.5)*65;}const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(pos,3));const stars=new T.Points(geo,new T.PointsMaterial({color:0xffe8ff,size:.12,transparent:true,opacity:.8,depthWrite:false}));scene.add(stars);
 }
 function resize(){const r=frame.getBoundingClientRect();if(!renderer||!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
 function distance(id){return player.position.distanceTo(objects[id].position);}
 function updateHeld(){if(heldMesh){player.remove(heldMesh);heldMesh=null;}const t=held?.textContent||"";let id=t.includes("🎸")?"guitar":t.includes("🎤")?"mic":null;if(id){heldMesh=objects[id].clone(true);heldMesh.position.set(.68,1.15,-.12);heldMesh.scale.set(.45,.45,.45);player.add(heldMesh);}}
 function select(id){selected=id;document.querySelectorAll("[data-realm-item]").forEach(b=>b.classList.toggle("is-selected",b.dataset.realmItem===id));}
 document.querySelectorAll("[data-realm-item]").forEach(b=>b.addEventListener("click",()=>select(b.dataset.realmItem)));
 const actions=document.getElementById("realm-actions");actions?.addEventListener("click",e=>{const b=e.target.closest("[data-realm-action]");if(!b)return;const a=b.dataset.realmAction;if(a==="pickup"&&distance(selected)>4.4){e.preventDefault();e.stopImmediatePropagation();mix.textContent="Walk closer to the "+selected+" station before picking it up."; }},true);
 if(held)new MutationObserver(updateHeld).observe(held,{childList:true,characterData:true,subtree:true,attributes:true});
 document.querySelectorAll("[data-move]").forEach(el=>{const dir=el.dataset.move;el.addEventListener("pointerdown",e=>{e.preventDefault();touch[dir]=true;});["pointerup","pointercancel","pointerleave"].forEach(t=>el.addEventListener(t,e=>{e.preventDefault();touch[dir]=false;}));});
 addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){keys[k]=true;e.preventDefault();}});addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);addEventListener("blur",()=>{Object.keys(keys).forEach(k=>keys[k]=false);Object.keys(touch).forEach(k=>touch[k]=false);});
 canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;yaw-=dx*.004;pitch=clamp(pitch+dy*.002,-.12,.65);});["pointerup","pointercancel"].forEach(t=>canvas.addEventListener(t,()=>drag=null));
 let last=performance.now();function loop(now){requestAnimationFrame(loop);const dt=Math.min(.045,(now-last)/1000||.016);last=now;const f=(keys.w||keys.arrowup||touch.forward?1:0)-(keys.s||keys.arrowdown||touch.back?1:0),s=(keys.d||keys.arrowright||touch.right?1:0)-(keys.a||keys.arrowleft||touch.left?1:0);if(f||s){const fw=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),rt=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),v=fw.multiplyScalar(f).add(rt.multiplyScalar(s)).normalize().multiplyScalar(7*dt);const oldX=player.position.x,oldZ=player.position.z;let nx=clamp(oldX+v.x,-29,29),nz=clamp(oldZ+v.z,-34,29);
  // Raised stage has a central stepped entrance; solid wings and rear wall block entry.
  if(Math.abs(nx)<11.2&&nz<-8.2&&nz>-17.7){if(Math.abs(nx)>4.6){nx=oldX;nz=oldZ;}else{player.position.y=clamp(((-nz)-7.2)/3.0,0,.62);}}
  else player.position.y=0;
  if(nz<-16.65&&Math.abs(nx)<11.5){nz=oldZ;}
  player.position.x=nx;player.position.z=nz;player.rotation.y=Math.atan2(-v.x,-v.z);}const target=new T.Vector3(player.position.x+Math.sin(yaw)*10,4.5+pitch*5,player.position.z+Math.cos(yaw)*10);camera.position.lerp(target,1-Math.pow(.001,dt));camera.lookAt(player.position.x,1.25,player.position.z-1.5);Object.entries(objects).forEach(([id,g],i)=>{g.position.y=.08+Math.sin(now*.0018+i)*.07;g.rotation.y=Math.sin(now*.0007+i)*.12;});if(heldMesh)heldMesh.rotation.z=Math.sin(now*.004)*.07;renderer.render(scene,camera);}
 try{build();resize();new ResizeObserver(resize).observe(frame);addEventListener("resize",resize);requestAnimationFrame(loop);status.textContent="3D world ready · walk onto the dance floor";mix.textContent="WASD or arrows to walk. Drag to look around. Come close to an instrument to pick it up.";}catch(err){console.error("[Wonderverse 3D]",err);status.textContent="The 3D venue could not start.";mix.textContent="Refresh the page and try again.";}
})();