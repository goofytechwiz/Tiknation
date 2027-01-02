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
  let move={x:0,y:0},moveCurrent={x:0,y:0},keys={},lookPointer=null,stageAccess=false;
  const colliders=[];
  const destinationZones=[];
  const sweepLights=[];
  const movingWashes=[];
  let ledSurface=null;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function material(color,roughness=.75,metalness=.05,extra={}){return new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});}
  function box(w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
  function addCollider(x,z,w,d){colliders.push({x,z,w,d});}
  function beam(a,b,color,intensity,angle=Math.PI/7){const l=new THREE.SpotLight(color,intensity,48,angle,.55,1.25);l.position.set(...a);l.target.position.set(...b);l.castShadow=false;scene.add(l,l.target);return l;}
  function makeRibbedCurtain(x,z,w,h,side){box(w,h,.38,material(0x17131f,.94),x,h/2+1,z);for(let i=0;i<18;i++){box(.10,h+.03,.18,material(i%2?0x302337:0x211a2b,.92),x-w/2+.12+i*(w-.24)/17,h/2+1,z-.22);}}
  function build(){
    scene=new THREE.Scene();scene.background=new THREE.Color(0x10182b);scene.fog=null;
    camera=new THREE.PerspectiveCamera(72,1,.1,180);camera.position.set(0,1.72,14.5);
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
    renderer.xr.enabled=true;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2.25));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.48;clock=new THREE.Clock();
    scene.add(new THREE.HemisphereLight(0xdceaff,0x51425f,2.1));scene.add(new THREE.AmbientLight(0x9ebaff,.78));
    const key=new THREE.DirectionalLight(0xffe5cf,2);key.position.set(-5,18,-13);scene.add(key);
    const fill=new THREE.DirectionalLight(0x75cfff,1.15);fill.position.set(8,11,9);scene.add(fill);
    box(54,.4,76,material(0x333b55,.32,.22),0,-.24,-9);
    // Replace the editor-like grid with a clean, high-resolution architectural floor finish.
    const wall=material(0x252d43,.78,.18),dark=material(0x101629,.7,.25);
    const gold=material(0xe5c98f,.28,.62,{emissive:0x6b4b20,emissiveIntensity:.25}),chrome=material(0x8499bd,.28,.72);
    const sideGlow=(x,z,color,power=4,range=20)=>{const l=new THREE.PointLight(color,power,range);l.position.set(x,4.2,z);scene.add(l);};
    // Tall hall walls with architectural light ribs.
    box(1,13,76,wall,-27,6.1,-9);box(1,13,76,wall,27,6.1,-9);box(21.5,13,1,wall,-16.25,6.1,29);box(21.5,13,1,wall,16.25,6.1,29);box(11,3.2,1,dark,0,11.5,29);box(54,13,1,dark,0,6.1,-47);
    for(const side of [-1,1]){
      for(let z=-39;z<=21;z+=10){box(.18,9,.24,material(0x7c86b7,.35,.35,{emissive:0x343c86,emissiveIntensity:.55}),side*26.35,4.8,z);sideGlow(side*24.8,z,side<0?0x6d9dff:0xd47bff,2,13);}
      box(7,.32,42,material(0x30364b,.55,.25),side*22,5.2,-9);box(7,.08,42,gold,side*22,5.4,-9);
    }
    // Grand entrance foyer: a clean tiled approach, ceiling coves, sculpted columns and a clear central walking lane.
    const foyerStone=material(0x56617a,.28,.22),foyerLight=material(0x9beeff,.2,.18,{emissive:0x39cfff,emissiveIntensity:1.55});
    const foyerWarm=material(0xffd99b,.22,.25,{emissive:0xffb95b,emissiveIntensity:1.15});
    for(let z=-1;z<=27;z+=4){
      box(18,.035,3.8,material((z/4)%2?0x39445e:0x424d68,.32,.2),0,.015,z);
      box(.06,.045,3.8,foyerLight,-9.05,.035,z);box(.06,.045,3.8,foyerLight,9.05,.035,z);
    }
    box(22,.38,32,material(0x202941,.62,.16),0,13.05,14);
    box(22,.12,32,material(0x37415c,.35,.3),0,12.82,14);
    for(const side of [-1,1]){
      box(.2,.16,31,foyerLight,side*10.45,12.62,14);
      for(const z of [2,12,22]){
        box(1.35,10.8,1.35,foyerStone,side*12.2,5.4,z);
        box(1.62,.24,1.62,foyerWarm,side*12.2,10.95,z);
        box(1.62,.24,1.62,foyerWarm,side*12.2,.25,z);
        const columnGlow=new THREE.PointLight(side<0?0x63dfff:0xffc77a,5,15);
        columnGlow.position.set(side*12.2,7.4,z);scene.add(columnGlow);
      }
      // Recessed wall panels add depth without narrowing the walking route.
      for(const z of [5,15,25]){
        box(.22,5.2,5.4,material(0x303b56,.42,.28),side*25.9,4.8,z);
        box(.1,4.5,.12,side<0?foyerLight:foyerWarm,side*25.72,4.8,z);
      }
    }
    // A suspended arrival marquee faces visitors approaching the EXIT doors.
    box(13.5,1.55,.55,material(0x111b32,.28,.48,{emissive:0x172d55,emissiveIntensity:.7}),0,10.5,17.2);
    box(13.8,.1,.65,foyerWarm,0,11.32,17.2);box(13.8,.1,.65,foyerLight,0,9.68,17.2);
    const foyerTitle=makeText("ENTERTAINMENT WORLD",0xffffff);foyerTitle.scale.set(3.8,.92,1);foyerTitle.position.set(0,10.55,16.88);foyerTitle.rotation.y=Math.PI;scene.add(foyerTitle);
    const foyerSub=makeText("THE SHOW STARTS HERE",0xbaf5ff);foyerSub.scale.set(2.3,.48,1);foyerSub.position.set(0,9.75,16.87);foyerSub.rotation.y=Math.PI;scene.add(foyerSub);
    // Low-profile lounge seating stays outside the central path.
    for(const side of [-1,1]){
      for(const z of [6,19]){
        box(4.6,.5,1.8,material(0x34324c,.72,.08),side*18,.42,z);
        box(4.35,.14,1.55,material(side<0?0x526b8a:0x76506e,.58,.08),side*18,.72,z);
        for(const x of [-1.75,1.75])box(.12,.62,1.7,foyerWarm,side*18+x,.72,z);
        const table=box(1.1,.48,.9,material(0x9baac2,.2,.55),side*18, .28,z+2.0);
      }
    }
    const foyerWash=new THREE.PointLight(0x8adfff,10,34);foyerWash.position.set(0,9,22);scene.add(foyerWash);
    const foyerWarmWash=new THREE.PointLight(0xffc47a,7,28);foyerWarmWash.position.set(0,8,5);scene.add(foyerWarmWash);
    // Wide, deep performance deck and illuminated fascia.
    box(32,1.25,13.5,material(0x34384f,.24,.38),0,.62,-21.4);
    box(32,1.35,.48,material(0x171d31,.32,.4,{emissive:0x222d58,emissiveIntensity:.9}),0,.58,-14.55);
    box(31.5,.11,.16,material(0x9feaff,.2,.25,{emissive:0x54cfff,emissiveIntensity:2.2}),0,1.31,-14.25);
    for(const side of [-1,1]){box(.14,.09,13.1,material(side<0?0x72dfff:0xff8dd2,.2,.1,{emissive:side<0?0x36bfff:0xff4fbd,emissiveIntensity:2.6}),side*15.75,1.3,-21.35);sideGlow(side*15.3,-20,side<0?0x43cfff:0xff62c4,5,24);}
    for(let i=-4;i<=4;i++)box(.035,.025,10.5,material(i%2?0x8feaff:0xffc9ed,.2,.1,{emissive:i%2?0x5dcfff:0xff78c8,emissiveIntensity:1.5}),i*1.65,1.27,-21.3);
    // Broad shallow access ramp from floor to deck.
    const ramp=new THREE.Mesh(new THREE.BoxGeometry(10,.2,5.6),material(0x55536b,.34,.24));ramp.position.set(0,.56,-11.85);ramp.rotation.x=.22;ramp.receiveShadow=true;ramp.castShadow=true;scene.add(ramp);
    box(10,.08,.13,gold,0,1.02,-14.05);
    for(const side of [-1,1]){const edge=new THREE.PointLight(side<0?0x70dfff:0xff8bcf,3.5,15);edge.position.set(side*5,1.4,-11.5);scene.add(edge);}
    // Proscenium portal frames the stage without closing the side passages.
    const portal=material(0x33344d,.3,.55,{emissive:0x29264e,emissiveIntensity:.35});
    box(1.2,11.5,1.5,portal,-17,5.8,-20.3);box(1.2,11.5,1.5,portal,17,5.8,-20.3);box(35,1.25,1.6,portal,0,11.3,-20.3);box(34,.13,.22,gold,0,10.62,-19.42);
    // Deep high-contrast LED wall.
    box(25,9.6,.7,dark,0,6.5,-28.25);
    const ledMat=new THREE.MeshStandardMaterial({color:0x526da9,emissive:0x294eae,emissiveIntensity:1.55,roughness:.2,metalness:.08});
    ledSurface=ledMat;
    box(23.7,8.2,.16,ledMat,0,6.55,-27.82);
    const ledTitle=makeText("THE SHOW",0xffffff);ledTitle.scale.set(4.4,3.5,1);ledTitle.position.set(0,6.9,-27.68);scene.add(ledTitle);
    const ledSubtitle=makeText("MUSIC • MAGIC • PLAY",0xbafff0);ledSubtitle.scale.set(1.6,.9,1);ledSubtitle.position.set(0,4.6,-27.67);scene.add(ledSubtitle);
    box(24.6,.14,.22,gold,0,10.72,-27.65);box(24.6,.14,.22,gold,0,2.36,-27.65);box(.14,8.3,.22,gold,-12.3,6.55,-27.65);box(.14,8.3,.22,gold,12.3,6.55,-27.65);
    for(const [x,c] of [[-11,0x48cfff],[-6,0x9b83ff],[0,0xff82cb],[6,0x7dffe1],[11,0xffc56e]]){const wash=new THREE.PointLight(c,9,32);wash.position.set(x,5.8,-18.5);scene.add(wash);movingWashes.push({light:wash,x,phase:(x+11)*.17});}
    // Three fine overhead trusses, not a heavy ceiling of bars.
    for(const z of [-24,-16,-7]){box(34,.2,.24,chrome,0,12.4,z);for(let x=-15;x<=15;x+=3){box(.12,.12,.55,chrome,x,12.4,z);const fixture=new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,.34,12),material(0x141b2b,.28,.7));fixture.rotation.x=Math.PI/2;fixture.position.set(x,12.08,z);scene.add(fixture);}}
    const hues=[0x75cfff,0xa18aff,0xff83c8,0x9bffe0,0xffd18a,0xffffff];
    for(let i=0;i<9;i++){const x=-15+i*3.75,c=hues[i%hues.length],light=beam([x,11.9,-16],[x*.35,1.2,-21],c,105,.22);sweepLights.push({light,x:x*.35,z:-21,phase:i*.72,range:7.2});}
    for(let i=0;i<6;i++){const x=-13+i*5.2,c=hues[(i+2)%hues.length],light=beam([x,11.7,-7],[x*.42,1.2,-18],c,72,.27);sweepLights.push({light,x:x*.42,z:-18,phase:i*.91,range:6.4});}
    // Backstage corridors physically connect to both sides of the deck. Open portal thresholds and illuminated floor guides make the route legible from the stage.
    const wingMat=material(0x24283c,.42,.24);
    for(const side of [-1,1]){const portalMat=material(0x18263d,.3,.35,{emissive:side<0?0x155b83:0x71335f,emissiveIntensity:.5});box(.22,5.8,.22,portalMat,side*17.58,3.05,-29.1);box(.22,5.8,.22,portalMat,side*17.58,3.05,-25.7);const label=makeText("BACKSTAGE",side<0?0x8cecff:0xffa4dc);label.position.set(side*17.35,5.6,-27.35);label.rotation.y=side<0?Math.PI/2:-Math.PI/2;scene.add(label);for(let z=-34;z<=-20;z+=3.5){const guide=box(5.8,.035,.12,material(0xffffff,.35,.1,{emissive:side<0?0x36bfff:0xff65c3,emissiveIntensity:1.5}),side*21.6,.105,z);guide.castShadow=false;}}
    for(const side of [-1,1]){
      box(8,.2,24,wingMat,side*21.6,-.02,-27);box(.5,8,24,wall,side*25.7,4,-27);box(8,8,.5,wall,side*21.6,4,-39);
      // Seal the corridor from the public foyer; the only walk-in is through its side doorway from the stage deck.
      box(8,8,.5,wall,side*21.6,4,-14.5);addCollider(side*21.6,-14.5,8,.65);
      box(.5,8,5,wall,side*17.55,4,-36.5);box(.5,8,5,wall,side*17.55,4,-16.5);
      for(const z of [-35,-28,-21]){const c=side<0?0x65dfff:0xff80cf;const practical=box(.12,.7,.12,material(0xffffff,.25,.1,{emissive:c,emissiveIntensity:2}),side*24.9,3.8,z);practical.castShadow=false;sideGlow(side*23.8,z,c,2.6,14);}
    }
    for(let z=-7;z<=21;z+=9)for(const side of [-1,1]){const l=new THREE.PointLight(side<0?0x73bfff:0xd18cff,1.7,14);l.position.set(side*23,6.5,z);scene.add(l);}
    const exitMat=material(0x123e39,.32,.18,{emissive:0x1b8a70,emissiveIntensity:1.05});
    // A properly mounted, high-contrast entrance sign: larger lettering and visible brackets prevent the EXIT marker looking like a tiny floating box.
    box(6.8,2.05,.28,exitMat,0,9.35,27.55);
    const exitFrame=material(0x8fffe0,.24,.35,{emissive:0x42d9b8,emissiveIntensity:1.1});
    box(7.05,.12,.34,exitFrame,0,10.43,27.55);box(7.05,.12,.34,exitFrame,0,8.27,27.55);
    for(const x of [-2.85,2.85]){box(.12,.9,.2,chrome,x,10.85,28.05);box(.12,.9,.2,chrome,x,10.85,27.05);}
    const exitTextInside=makeText("EXIT",0xdffff5);exitTextInside.scale.set(2.25,1.45,1);exitTextInside.position.set(0,9.35,27.38);exitTextInside.rotation.y=Math.PI;scene.add(exitTextInside);
    const exitTextOutside=makeText("EXIT",0xdffff5);exitTextOutside.scale.set(2.25,1.45,1);exitTextOutside.position.set(0,9.35,27.72);scene.add(exitTextOutside);
    // The rear doors open into a connected entertainment district with five walk-up venues.
    box(54,.38,88,material(0x252d43,.38,.22),0,-.24,72);
    const plazaGrid=new THREE.GridHelper(54,54,0x6573a9,0x35405f);plazaGrid.position.set(0,-.025,72);plazaGrid.material.transparent=true;plazaGrid.material.opacity=.16;scene.add(plazaGrid);
    box(1,12,88,wall,-27,5.8,72);box(1,12,88,wall,27,5.8,72);box(54,12,1,wall,0,5.8,116);
    // A proper arrival portal immediately beyond the EXIT doors, with a clear central walking lane.
    const arrivalGold=material(0xf2d49a,.22,.55,{emissive:0x9b6b2c,emissiveIntensity:.55});
    const arrivalCyan=material(0x8ff5ff,.2,.35,{emissive:0x32d9ff,emissiveIntensity:1.7});
    const arrivalViolet=material(0xc3a2ff,.22,.35,{emissive:0x8055ff,emissiveIntensity:1.3});
    for(const side of [-1,1]){
      box(.42,8.2,.65,arrivalGold,side*7.1,4.1,36.5);
      box(.13,7.4,.16,arrivalCyan,side*6.78,4.15,36.05);
      box(1.4,.18,1.4,arrivalGold,side*7.1,.1,36.5);
      const sconce=new THREE.PointLight(side<0?0x55dfff:0xd28cff,7,20);sconce.position.set(side*7.1,6.4,37.2);scene.add(sconce);
    }
    box(14.7,.55,.75,arrivalGold,0,8.25,36.5);
    box(13.8,.13,.18,arrivalCyan,0,7.92,36.05);
    const welcome=makeText("WELCOME",0xffffff);welcome.scale.set(3.8,1.12,1);welcome.position.set(0,9.45,36.02);welcome.rotation.y=Math.PI;scene.add(welcome);
    const district=makeText("ENTERTAINMENT DISTRICT",0xc9f8ff);district.scale.set(3.25,.7,1);district.position.set(0,6.95,36.02);district.rotation.y=Math.PI;scene.add(district);
    // Illuminated floor inlay guides visitors from the doorway into the open plaza.
    for(let z=31;z<=47;z+=2.6){
      for(const side of [-1,1]){
        const strip=box(.11,.035,1.35,side<0?arrivalCyan:arrivalViolet,side*3.9,.015,z);
        strip.castShadow=false;
      }
    }
    const arrivalWash=new THREE.PointLight(0x65dfff,12,32);arrivalWash.position.set(0,6.5,40);scene.add(arrivalWash);
    const warmArrival=new THREE.PointLight(0xffc77a,7,24);warmArrival.position.set(0,4,47);scene.add(warmArrival);
    const zoneDefs=[
      {id:"concert",name:"CONCERT ARENA",sub:"LIVE MUSIC • BIG MOMENTS",x:-16,z:48,color:0x53dfff,accent:0x176b9b,type:"concert"},
      {id:"talent",name:"TALENT THEATER",sub:"YOUR MOMENT • YOUR STAGE",x:0,z:91,color:0xff91d6,accent:0x873c85,type:"talent"},
      {id:"dance",name:"DANCE PAVILION",sub:"MOVE WITH THE LIGHT",x:16,z:48,color:0x8dffd7,accent:0x197c69,type:"dance"},
      {id:"games",name:"GAME SHOW STUDIO",sub:"PLAY • CHEER • COMPETE",x:-16,z:79,color:0xffcf7a,accent:0x9b6325,type:"games"},
      {id:"backstage",name:"BACKSTAGE WORLD",sub:"BEHIND EVERY BIG SHOW",x:16,z:79,color:0xc3a8ff,accent:0x59439a,type:"backstage"}
    ];
    function addDestination(def){
      const glow=new THREE.Color(def.color);
      const floorMat=material(def.accent,.38,.3,{emissive:def.accent,emissiveIntensity:.12});
      box(13,.34,11,floorMat,def.x,-.02,def.z);
      // Open-sided portal arch and illuminated sign: visitors can walk straight into each venue.
      const frameMat=material(def.color,.28,.48,{emissive:def.color,emissiveIntensity:.8});
      box(.32,5.8,.38,frameMat,def.x-6.1,2.9,def.z+5.25);
      box(.32,5.8,.38,frameMat,def.x+6.1,2.9,def.z+5.25);
      box(12.5,.34,.42,frameMat,def.x,5.75,def.z+5.25);
      const sign=makeText(def.name,0xffffff);sign.scale.set(3.1,1.0,1);sign.position.set(def.x,6.9,def.z+5.05);scene.add(sign);
      const sub=makeText(def.sub,def.color);sub.scale.set(2.15,.48,1);sub.position.set(def.x,5.95,def.z+5.02);scene.add(sub);
      // A distinct focal point for every space, visible from the shared plaza.
      const deckMat=material(def.accent,.28,.42,{emissive:def.accent,emissiveIntensity:.42});
      box(7,.55,3.2,deckMat,def.x,.42,def.z-2.1);
      box(7,.12,.12,frameMat,def.x,1.0,def.z-.48);
      for(const side of [-1,1]){
        const pillar=box(.28,4.5,.28,frameMat,def.x+side*5.3,2.25,def.z-1.5);
        pillar.castShadow=false;
        const lamp=new THREE.PointLight(def.color,4.5,17);lamp.position.set(def.x+side*4.7,4,def.z-1.5);scene.add(lamp);
      }
      const effects={type:def.type,disc:null,tiles:[],bulbs:[],spotlights:[],consoleLights:[],danceMode:"aurora",concertMode:"opening",concertScreen:null};
      if(def.type==="concert"){
        // Speaker stacks, LED wall and moving show beams.
        for(const side of [-1,1]){box(1.15,3.8,.9,dark,def.x+side*4.1,2.1,def.z-3.1);for(let k=0;k<3;k++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.34,.08,8,24),frameMat);ring.position.set(def.x+side*4.1,1.1+k*1.05,def.z-2.6);scene.add(ring);}}
        const concertScreen=ledMat.clone();effects.concertScreen=concertScreen;box(5.6,2.9,.25,concertScreen,def.x,3.3,def.z-4.7);
        for(const side of [-1,1]){const light=beam([def.x+side*5.2,8,def.z+2],[def.x,1.1,def.z-3],def.color,0,Math.PI/8);effects.spotlights.push(light);}
      }else if(def.type==="talent"){
        for(let i=0;i<5;i++){const seat=box(1.3,.65,.8,material(i%2?0x4b426e:0x6b4269,.65,.1),def.x-4+i*2,0.35,def.z+1.4);seat.rotation.y=0;}
        const mic=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,1.6,12),chrome);mic.position.set(def.x,1.6,def.z-3.2);scene.add(mic);
        const head=new THREE.Mesh(new THREE.SphereGeometry(.16,16,12),gold);head.position.set(def.x,2.45,def.z-3.2);scene.add(head);
        const light=beam([def.x,10,def.z+1],[def.x,0,def.z-3.2],0xfff1c7,0,Math.PI/10);effects.spotlights.push(light);
      }else if(def.type==="dance"){
        effects.disc=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,.55,32),frameMat);effects.disc.position.set(def.x,4.8,def.z-2);scene.add(effects.disc);
        for(let i=0;i<5;i++){const tile=box(1.1,.05,1.1,material([0x49d9ff,0xff71ca,0x9dffbd,0xffd17a,0x9e8bff][i],.3,.2,{emissive:[0x49d9ff,0xff71ca,0x9dffbd,0xffd17a,0x9e8bff][i],emissiveIntensity:.18}),def.x-2+i,0.2,def.z-2);tile.rotation.y=.12*i;effects.tiles.push(tile);}
      }else if(def.type==="games"){
        for(const side of [-1,1]){box(.35,2.5,.35,frameMat,def.x+side*3.5,1.4,def.z-2);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),material(0xffffff,.2,.1,{emissive:def.color,emissiveIntensity:.15}));bulb.position.set(def.x+side*3.5,2.9,def.z-2);scene.add(bulb);effects.bulbs.push(bulb);}
        box(5.5,2.6,.3,ledMat,def.x,3.1,def.z-4.5);
        const podium=box(1.6,1.15,1.1,gold,def.x,0.8,def.z-1);podium.position.y=.78;
      }else{
        // Backstage road cases and an interactive production console.
        for(let i=0;i<3;i++){const c=box(1.5,1.1,1.2,material(0x292d40,.5,.45),def.x-4+i*3.2,.55,def.z-2);box(1.35,.08,1.05,frameMat,def.x-4+i*3.2,1.12,def.z-2);}
        box(4.4,1.15,1.1,dark,def.x,.58,def.z+1.6);
        for(let i=0;i<4;i++){const light=new THREE.PointLight(def.color,.25,8);light.position.set(def.x-1.5+i,2.6,def.z+1.5);scene.add(light);effects.consoleLights.push(light);}
      }
      const wash=new THREE.PointLight(def.color,5.5,24);wash.position.set(def.x,7,def.z-2);scene.add(wash);
      destinationZones.push({name:def.name,type:def.type,x:def.x,z:def.z,radius:9,color:def.color,activatedUntil:0,wash,effects});
    }
    zoneDefs.forEach(addDestination);
    // Directional pylons make the five destinations discoverable without a shortcut menu.
    for(const [x,z,txt,col] of [[-16,45,"CONCERT",0x53dfff],[0,47,"TALENT",0xff91d6],[16,45,"DANCE",0x8dffd7],[-16,65,"GAME SHOW",0xffcf7a],[16,65,"BACKSTAGE",0xc3a8ff]]){
      const p=box(.22,2.8,.22,material(col,.25,.3,{emissive:col,emissiveIntensity:1}),x,1.4,z);
      const label=makeText(txt,0xffffff);label.scale.set(1.8,.45,1);label.position.set(x,3.2,z+.15);scene.add(label);
    }
    // Keep the hall bounded while leaving the ramp and wing routes open.
    addCollider(-27,-9,1,76);addCollider(27,-9,1,76);addCollider(-21.5,29,21.5,1);addCollider(21.5,29,21.5,1);addCollider(0,-47,54,1);addCollider(0,116,54,1);
    addCollider(0,-27.82,24.6,.42);
    // Stage-to-backstage thresholds: block both side walls except for a single rear doorway on each wing.
    for(const side of [-1,1]){addCollider(side*15.9,-20.0,.55,11.0);addCollider(side*15.9,-34.0,.55,10.0);}
    resize();if(status)status.textContent="Grand Stage ready. Walk the ramp and explore the connected stage wings.";
  }
  function makeText(text,color){const c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");ctx.clearRect(0,0,512,128);ctx.font="bold 76px Arial";ctx.textAlign="center";ctx.fillStyle="#"+color.toString(16).padStart(6,"0");ctx.shadowColor="#8fffe0";ctx.shadowBlur=18;ctx.fillText(text,256,88);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide});return new THREE.Mesh(new THREE.PlaneGeometry(4,1),m);}
  function resize(){if(!renderer||!host)return;const w=host.clientWidth||innerWidth,h=host.clientHeight||520;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function collides(x,z){if(Math.abs(x)>25.3||z>114||z< -45.5)return true;
    // Backstage wings remain sealed from the public foyer until the visitor physically reaches the raised main-stage deck.
    if(!stageAccess&&Math.abs(x)>15.9&&Math.abs(x)<26&&z< -14.5&&z> -39.5)return true;
    for(const c of colliders){if(Math.abs(x-c.x)<c.w/2+.32&&Math.abs(z-c.z)<c.d/2+.32)return true;}return false;}
  function update(dt){let xrForward=0,xrSide=0;const session=renderer.xr.getSession();if(session&&renderer.xr.isPresenting){let strongest=0;for(const source of session.inputSources){const axes=source.gamepad&&source.gamepad.axes;if(!axes||axes.length<2)continue;const pairs=[];for(let i=0;i+1<axes.length;i+=2)pairs.push([axes[i],axes[i+1]]);for(const pair of pairs){const magnitude=Math.hypot(pair[0]||0,pair[1]||0);if(magnitude>strongest&&magnitude>.16){strongest=magnitude;xrSide=pair[0]||0;xrForward=-(pair[1]||0);}}}}const speed=keys.Shift?7.2:4.6;let f=experiencePanel?0:(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y+xrForward;let s=experiencePanel?0:(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x+xrSide;const len=Math.hypot(f,s);if(len>1){f/=len;s/=len;}const blend=1-Math.exp(-dt*13);moveCurrent.x+=(s-moveCurrent.x)*blend;moveCurrent.y+=(f-moveCurrent.y)*blend;s=moveCurrent.x;f=moveCurrent.y;const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));if(renderer.xr.isPresenting){renderer.xr.getCamera(camera).getWorldDirection(dir);dir.y=0;if(dir.lengthSq()>.001)dir.normalize();else dir.set(-Math.sin(yaw),0,-Math.cos(yaw));}const side=new THREE.Vector3(dir.z,0,-dir.x);const dx=(dir.x*f+side.x*s)*speed*dt,dz=(dir.z*f+side.z*s)*speed*dt;const moveAxis=(axis,delta)=>{const steps=Math.max(1,Math.ceil(Math.abs(delta)/.22));for(let i=0;i<steps;i++){const amount=delta/steps,nx=axis==="x"?camera.position.x+amount:camera.position.x,nz=axis==="z"?camera.position.z+amount:camera.position.z;if(!collides(nx,nz))camera.position.set(nx,camera.position.y,nz);}};moveAxis("x",dx);moveAxis("z",dz);if(!renderer.xr.isPresenting){const onDeck=Math.abs(camera.position.x)<15.6&&camera.position.z<=-14.5&&camera.position.z>=-28.1;if(onDeck)stageAccess=true;const onRamp=Math.abs(camera.position.x)<5.1&&camera.position.z< -9.0&&camera.position.z> -14.8;const rampHeight=onRamp?clamp((-camera.position.z-9.0)/5.8,0,1.2):0;camera.position.y=1.72+(onDeck?1.2:rampHeight);camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;}}
  function animate(){if(!active)return;const dt=Math.min(clock.getDelta(),.04);update(dt);const t=clock.elapsedTime;scene.fog.density=.0026+Math.sin(t*.23)*.00025;
    for(const item of sweepLights){item.light.target.position.x=item.x+Math.sin(t*.9+item.phase)*item.range;item.light.target.position.z=item.z+Math.cos(t*.67+item.phase)*3.2;item.light.target.updateMatrixWorld();item.light.intensity=92+Math.sin(t*1.8+item.phase)*24;}
    for(const item of movingWashes){item.light.position.x=item.x+Math.sin(t*.72+item.phase)*3.4;item.light.intensity=7.2+Math.sin(t*1.65+item.phase)*2.8;}
    if(ledSurface){const activeVenue=destinationZones.find(zone=>Date.now()<zone.activatedUntil);ledSurface.emissiveIntensity=activeVenue?2.05+Math.sin(t*5)*.42:1.35+Math.sin(t*2.1)*.48;if(activeVenue)ledSurface.emissive.set(activeVenue.color);else ledSurface.emissive.setHSL(.58+Math.sin(t*.22)*.12,.78,.48);}
    const nearby=destinationZones.find(zone=>Math.hypot(camera.position.x-zone.x,camera.position.z-zone.z)<zone.radius);if(nearby)setSelectedDestination(nearby.type==="backstage"?"backstage-world":nearby.type);for(const zone of destinationZones){const activeNow=Date.now()<zone.activatedUntil;zone.wash.intensity=activeNow?10+Math.sin(t*9)*5:5.5+Math.sin(t*1.2)*.7;const fx=zone.effects;if(fx){if(fx.type==="concert"){const palettes={opening:[0x43dfff,0x8d9bff],main:[0x8e67ff,0x42cfff],encore:[0xff5fb8,0xffd16b,0x4fe6ff]};const palette=palettes[fx.concertMode]||palettes.opening;fx.spotlights.forEach((light,i)=>{light.color.setHex(palette[i%palette.length]);light.intensity=activeNow?(fx.concertMode==="encore"?92:fx.concertMode==="main"?76:48)+Math.sin(t*(fx.concertMode==="encore"?12:fx.concertMode==="main"?9:5)+i*Math.PI)*18:0;});if(fx.concertScreen){fx.concertScreen.color.setHex(palette[0]);fx.concertScreen.emissive.setHex(palette[0]);fx.concertScreen.emissiveIntensity=activeNow?1.5+Math.sin(t*7)*.7:.55;}}else{for(const light of fx.spotlights)light.intensity=activeNow?62+Math.sin(t*8)*18:0;}if(fx.disc)fx.disc.rotation.y+=dt*(activeNow?(fx.danceMode==="pulse"?5.2:fx.danceMode==="sunset"?1.65:3.4):.35);for(let i=0;i<fx.tiles.length;i++){const mat=fx.tiles[i].material;const palettes={aurora:[0x49d9ff,0x9e8bff,0x9dffbd,0x49d9ff,0x9e8bff],pulse:[0xff4fbd,0x55dfff,0xffd45f,0xff4fbd,0x55dfff],sunset:[0xff6b4a,0xffb347,0xffdf82,0xff8c69,0xffc16b]};const color=palettes[fx.danceMode]||palettes.aurora;mat.color.setHex(color[i]);mat.emissive.setHex(color[i]);mat.emissiveIntensity=activeNow?.75+Math.sin(t*(fx.danceMode==="pulse"?11:fx.danceMode==="sunset"?3.5:7)+i*1.4)*.55:.18;}for(let i=0;i<fx.bulbs.length;i++)fx.bulbs[i].material.emissiveIntensity=activeNow?1.8+Math.sin(t*9+i*Math.PI)*1.1:.15;for(let i=0;i<fx.consoleLights.length;i++){const palettes={showtime:[0x45dfff,0xb18cff,0xffffff],warmup:[0xffc36b,0xff8d68,0xffe4a8],finale:[0xff4fbd,0x55dfff,0xffd45f]};const palette=palettes[fx.cueMode]||palettes.showtime;fx.consoleLights[i].color.setHex(palette[i%palette.length]);fx.consoleLights[i].intensity=activeNow?3+Math.sin(t*(fx.cueMode==="finale"?11:fx.cueMode==="warmup"?3.5:6)+i)*1.8:.25;}}}if(status){const activated=destinationZones.find(zone=>Date.now()<zone.activatedUntil);const messages={concert:"Concert Arena is live with a lighting and screen moment!",talent:"Talent Theater is ready for your performance!",dance:"Dance Pavilion lights are moving — enjoy the floor!",games:"Game Show Studio is lit and ready for a challenge!",backstage:"Backstage World production area is active!"};status.textContent=activated?(messages[activated.type]||activated.name+" experience activated!"):(nearby?("You are at "+nearby.name+". Press E or tap ENTER to activate this space."):(camera.position.z>29?"Entertainment District • follow the glowing signs to explore each venue.":"Grand Stage • walk through the rear doors to discover five more venues."));}renderer.render(scene,camera);}
  function start(){if(active)return;active=true;clock.start();resize();renderer.setAnimationLoop(animate);}
  function stop(){active=false;renderer.setAnimationLoop(null);if(raf)cancelAnimationFrame(raf);raf=0;}
  function teleport(where){if(where==="entrance"){camera.position.set(0,1.72,14.5);yaw=0;}else if(where==="stage"){camera.position.set(0,2.92,-18);yaw=0;}else if(where==="backstage"){camera.position.set(-20,1.72,-28);yaw=0;}else if(where==="concert"){camera.position.set(-16,1.72,60);yaw=0;}else if(where==="talent"){camera.position.set(0,1.72,103);yaw=0;}else if(where==="dance"){camera.position.set(16,1.72,60);yaw=0;}else if(where==="games"){camera.position.set(-16,1.72,91);yaw=0;}else if(where==="backstage-world"){camera.position.set(16,1.72,91);yaw=0;}pitch=0;camera.rotation.set(pitch,yaw,0,"YXZ");}
  // Offer immersive VR only when this browser and headset report WebXR support.
  const vrButton=document.createElement("button");
  vrButton.type="button";vrButton.className="grand-stage-vr";vrButton.textContent="⌁ ENTER VR";
  vrButton.setAttribute("aria-label","Enter immersive virtual reality");
  vrButton.hidden=true;host.append(vrButton);
  let xrSession=null;
  async function prepareVR(){
    if(!window.isSecureContext||!navigator.xr||typeof navigator.xr.isSessionSupported!=="function")return;
    try{
      const supported=await navigator.xr.isSessionSupported("immersive-vr");
      if(supported){vrButton.hidden=false;if(status)status.textContent="VR headset detected. You can enter immersive mode, or keep exploring on this screen.";}
    }catch(error){console.info("[TikNation VR] WebXR support check unavailable.",error);}
  }
  vrButton.addEventListener("click",async()=>{
    if(!navigator.xr)return;
    vrButton.disabled=true;
    try{
      if(xrSession){await xrSession.end();return;}
      const session=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor","bounded-floor","dom-overlay"],domOverlay:{root:page}});
      xrSession=session;
      session.addEventListener("end",()=>{
        xrSession=null;vrButton.textContent="⌁ ENTER VR";vrButton.disabled=false;
        if(status)status.textContent="VR session ended. You can continue exploring on this screen.";
      },{once:true});
      await renderer.xr.setSession(session);
      vrButton.textContent="EXIT VR";
      if(status)status.textContent="Immersive VR is active. Look around naturally with your headset; use the physical play space safely.";
    }catch(error){
      xrSession=null;vrButton.textContent="⌁ ENTER VR";vrButton.disabled=false;
      if(status)status.textContent=error&&error.name==="NotAllowedError"?"VR access was not granted. Check your headset's browser permissions.":"VR could not start on this device. You can continue exploring on this screen.";
      console.warn("[TikNation VR] Could not start immersive session.",error);
    }
  });
  prepareVR();
  function setupXRControllers(){if(!renderer||!renderer.xr)return;for(let i=0;i<2;i++){const controller=renderer.xr.getController(i);controller.addEventListener("select",activateNearby);scene.add(controller);}}
  const destinationButtons=Array.from(document.querySelectorAll("[data-world-destination]"));
  function setSelectedDestination(target){destinationButtons.forEach(button=>{const selected=button.getAttribute("data-world-destination")===target;button.classList.toggle("is-current",selected);if(selected)button.setAttribute("aria-current","location");else button.removeAttribute("aria-current");});}
  destinationButtons.forEach(button=>button.addEventListener("click",()=>{const target=button.getAttribute("data-world-destination");if(target==="backstage-world"&&!stageAccess){if(status)status.textContent="BACKSTAGE IS CLOSED. Walk up the ramp and onto the main stage first, then use the marked side entrance.";setSelectedDestination("stage");return;}if(target==="backstage-world"){teleport("backstage");setSelectedDestination("backstage-world");if(status)status.textContent="Welcome backstage. You reached the main stage and unlocked the crew entrance.";return;}teleport(target);setSelectedDestination(target);if(status)status.textContent="Moved to "+button.textContent.trim().replace(/^[^A-Z0-9]+/i,"")+". You can keep walking and exploring from here."; }));
  const enterButton=document.getElementById("grand-stage-enter");if(enterButton)enterButton.addEventListener("click",activateNearby);
  // Keyboard and mouse-look.
  let experiencePanel=null;
  let rehearsalTimer=null;
  function closeExperience(){if(rehearsalTimer){clearInterval(rehearsalTimer);rehearsalTimer=null;}if(experiencePanel){experiencePanel.remove();experiencePanel=null;}if(enterButton&&page.classList.contains("active"))enterButton.focus({preventScroll:true});}
  function openExperience(zone){
    closeExperience();
    const content={
      concert:["Concert Arena","Choose a show moment and watch the arena transform. These are local visual cues — no music or live broadcast is started.","CHOOSE A SHOW CUE",""],
      talent:["Talent Theater","Take the spotlight. This is your stage to rehearse a performance.","TAKE THE SPOTLIGHT","Spotlight on! The Talent Theater is ready for your performance."],
      dance:["Dance Pavilion","The floor is glowing. Start a visual dance-floor sequence.","START FLOOR SEQUENCE","Dance floor sequence started — watch the colors ripple across the pavilion."],
      games:["Game Show Studio","A three-question local trivia round. Your score stays on this device and is not saved.","START QUIZ",""],
      backstage:["Backstage World","You're behind the scenes. Trigger a production-ready cue.","CALL SHOWTIME","Showtime cue called — backstage lighting and the production area are active."]
    }[zone.type];
    const panel=document.createElement("section");panel.className="entertainment-experience-panel";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","false");panel.setAttribute("aria-label",content[0]);
    const title=document.createElement("h3");title.textContent=content[0];
    const desc=document.createElement("p");desc.textContent=content[1];
    const close=document.createElement("button");close.type="button";close.className="experience-close";close.textContent="CLOSE";
    close.addEventListener("click",closeExperience);
    panel.append(title,desc);
    if(zone.type==="games"){
      const questions=[
        {q:"Which planet is known as the Red Planet?",a:["Venus","Mars","Jupiter"],correct:1},
        {q:"How many sides does a hexagon have?",a:["Five","Six","Eight"],correct:1},
        {q:"Which ocean is the largest on Earth?",a:["Atlantic","Indian","Pacific"],correct:2}
      ];
      let index=0,score=0,answered=false;
      const progress=document.createElement("div");progress.className="experience-progress";progress.textContent="QUESTION 1 OF 3";
      const question=document.createElement("h4");question.className="experience-question";
      const choices=document.createElement("div");choices.className="experience-choices";
      const feedback=document.createElement("p");feedback.className="experience-feedback";feedback.setAttribute("aria-live","polite");
      const next=document.createElement("button");next.type="button";next.textContent="NEXT QUESTION";next.hidden=true;
      const renderQuestion=()=>{
        answered=false;const item=questions[index];progress.textContent="QUESTION "+(index+1)+" OF "+questions.length+" · SCORE "+score;question.textContent=item.q;feedback.textContent="Choose your answer.";choices.replaceChildren();next.hidden=true;next.textContent=index===questions.length-1?"SEE FINAL SCORE":"NEXT QUESTION";
        item.a.forEach((answer,n)=>{const b=document.createElement("button");b.type="button";b.className="experience-answer";b.textContent=answer;b.addEventListener("click",()=>{if(answered)return;answered=true;const right=n===item.correct;if(right)score++;feedback.textContent=right?"Correct! Great answer.":"Not quite — the correct answer is "+item.a[item.correct]+".";progress.textContent="QUESTION "+(index+1)+" OF "+questions.length+" · SCORE "+score;Array.from(choices.children).forEach((choice,k)=>{choice.disabled=true;if(k===item.correct)choice.classList.add("is-correct");else if(k===n)choice.classList.add("is-incorrect");});next.hidden=false;});choices.append(b);});
      };
      next.addEventListener("click",()=>{if(!answered)return;if(index<questions.length-1){index++;renderQuestion();}else{progress.textContent="ROUND COMPLETE";question.textContent="You scored "+score+" out of "+questions.length+"!";choices.replaceChildren();feedback.textContent=score===3?"Perfect round — you're a Game Show champion!":score>=2?"Great round — thanks for playing!":"Good effort — come back and try again!";next.hidden=true;zone.activatedUntil=Date.now()+9000;}});
      panel.append(progress,question,choices,feedback,next);
      renderQuestion();
    }else if(zone.type==="concert"){
      const cues=[
        {id:"opening",name:"OPENING GLOW",detail:"A cool cyan welcome sweeps across the arena as the stage wakes up."},
        {id:"main",name:"MAIN SET",detail:"Violet and electric blue beams cross the stage in a high-energy visual sequence."},
        {id:"encore",name:"ENCORE FINALE",detail:"Pink, gold and cyan lights burst into a bright finale across the arena."}
      ];
      const selector=document.createElement("div");selector.className="experience-choices";
      const feedback=document.createElement("p");feedback.className="experience-feedback";feedback.setAttribute("aria-live","polite");
      const progress=document.createElement("div");progress.className="experience-progress";progress.textContent="SHOW LIGHTING · STANDBY";
      let selected="opening";
      const action=document.createElement("button");action.type="button";action.textContent="RUN SHOW CUE";
      function selectCue(cue){
        selected=cue.id;zone.effects.concertMode=cue.id;
        Array.from(selector.children).forEach((node,i)=>{const active=cues[i].id===selected;node.classList.toggle("is-correct",active);node.setAttribute("aria-pressed",String(active));});
        feedback.textContent=cue.detail;
      }
      cues.forEach(cue=>{const option=document.createElement("button");option.type="button";option.className="experience-answer";option.textContent=cue.name;option.setAttribute("aria-pressed",String(cue.id===selected));option.addEventListener("click",()=>selectCue(cue));selector.append(option);});
      selectCue(cues[0]);
      action.addEventListener("click",()=>{
        zone.activatedUntil=Date.now()+18000;
        const cue=cues.find(item=>item.id===selected);
        progress.textContent="SHOW CUE RUNNING · "+cue.name;
        feedback.textContent=cue.detail+" The spotlights and LED screen are now running this local visual simulation.";
        action.textContent="REPLAY SHOW CUE";
      });
      panel.append(progress,selector,feedback,action);
    }else if(zone.type==="dance"){
      const modes=[{id:"aurora",name:"AURORA FLOW",note:"Cool aqua and violet waves drift across the floor."},{id:"pulse",name:"NEON PULSE",note:"Fast pink, cyan and gold flashes pulse to an energetic rhythm."},{id:"sunset",name:"SUNSET GLOW",note:"Warm amber and coral light rolls gently across the pavilion."}];
      const selector=document.createElement("div");selector.className="experience-choices";
      const feedback=document.createElement("p");feedback.className="experience-feedback";feedback.setAttribute("aria-live","polite");
      const action=document.createElement("button");action.type="button";action.textContent="START DANCE SEQUENCE";
      let selected="aurora";
      function chooseMode(mode){
        selected=mode.id;zone.effects.danceMode=mode.id;
        Array.from(selector.children).forEach((node,i)=>{const active=modes[i].id===selected;node.classList.toggle("is-correct",active);node.setAttribute("aria-pressed",String(active));});
        feedback.textContent=mode.note;
      }
      modes.forEach(mode=>{const option=document.createElement("button");option.type="button";option.className="experience-answer";option.textContent=mode.name;option.setAttribute("aria-pressed",String(mode.id===selected));option.addEventListener("click",()=>chooseMode(mode));selector.append(option);});
      chooseMode(modes[0]);
      action.addEventListener("click",()=>{zone.activatedUntil=Date.now()+12000;desc.textContent="The dance floor is moving. Switch modes any time to change the atmosphere.";feedback.textContent=modes.find(mode=>mode.id===selected).note+" Sequence active — choose another mode whenever you like.";action.textContent="RESTART SEQUENCE";});
      panel.append(selector,feedback,action);
    }else if(zone.type==="talent"){
      const styles=["Singing","Dance","Comedy","Spoken word"];
      let chosen=styles[0],remaining=30,phase="ready";
      const selector=document.createElement("div");selector.className="experience-choices";
      const timer=document.createElement("div");timer.className="experience-progress";timer.textContent="30-SECOND STAGE REHEARSAL";
      const action=document.createElement("button");action.type="button";action.textContent="START REHEARSAL";
      const styleNote=document.createElement("p");styleNote.className="experience-feedback";styleNote.textContent="Choose your performance style, then take the stage. No camera or microphone is used.";
      styles.forEach(style=>{
        const option=document.createElement("button");option.type="button";option.className="experience-answer"+(style===chosen?" is-correct":"");option.textContent=style;
        option.setAttribute("aria-pressed",String(style===chosen));
        option.addEventListener("click",()=>{
          if(phase!=="ready")return;
          chosen=style;Array.from(selector.children).forEach((node,i)=>{node.classList.toggle("is-correct",styles[i]===chosen);node.setAttribute("aria-pressed",String(styles[i]===chosen));});
          styleNote.textContent=chosen+" selected. When you're ready, start your rehearsal.";
        });
        selector.append(option);
      });
      action.addEventListener("click",()=>{
        if(phase==="ready"){
          phase="countdown";let count=3;action.disabled=true;action.textContent="GET READY";
          styleNote.textContent="Your "+chosen.toLowerCase()+" rehearsal is about to begin.";
          timer.textContent="STARTING IN "+count;
          rehearsalTimer=setInterval(()=>{
            count--;
            if(count>0){timer.textContent="STARTING IN "+count;return;}
            clearInterval(rehearsalTimer);rehearsalTimer=null;phase="running";remaining=30;action.disabled=false;action.textContent="END REHEARSAL";
            timer.textContent="00:30";styleNote.textContent="You're on! Perform your "+chosen.toLowerCase()+" routine. This is a local practice timer.";
            rehearsalTimer=setInterval(()=>{
              remaining--;timer.textContent="00:"+String(remaining).padStart(2,"0");
              if(remaining<=0){clearInterval(rehearsalTimer);rehearsalTimer=null;finishRehearsal();}
            },1000);
          },1000);
        }else if(phase==="running"){if(rehearsalTimer){clearInterval(rehearsalTimer);rehearsalTimer=null;}finishRehearsal();}
        else if(phase==="done"){phase="ready";remaining=30;timer.textContent="30-SECOND STAGE REHEARSAL";action.textContent="START REHEARSAL";styleNote.textContent="Choose your performance style, then take the stage.";action.disabled=false;}
      });
      function finishRehearsal(){phase="done";timer.textContent="✦ REHEARSAL COMPLETE";styleNote.textContent="The spotlight is yours! You completed a "+chosen.toLowerCase()+" rehearsal. Take a bow and try another style.";action.disabled=false;action.textContent="REHEARSE AGAIN";zone.activatedUntil=Date.now()+9000;}
      panel.append(selector,timer,styleNote,action);
    }else if(zone.type==="backstage"){
      const cues=[{id:"warmup",name:"PRE-SHOW WARMUP",detail:"Warm amber work lights come up. The crew is checking the stage and preparing the room."},{id:"showtime",name:"CALL SHOWTIME",detail:"The production console is active. Cyan and violet cue lights illuminate the backstage area."},{id:"finale",name:"GRAND FINALE",detail:"A high-energy finale cue fires with rapid pink, cyan and gold console pulses."}];
      const selector=document.createElement("div");selector.className="experience-choices";
      const feedback=document.createElement("p");feedback.className="experience-feedback";feedback.setAttribute("aria-live","polite");
      const progress=document.createElement("div");progress.className="experience-progress";progress.textContent="PRODUCTION CONSOLE · STANDBY";
      let selected="warmup";
      const action=document.createElement("button");action.type="button";action.textContent="RUN SELECTED CUE";
      function selectCue(cue){
        selected=cue.id;zone.effects.cueMode=cue.id;
        Array.from(selector.children).forEach((node,i)=>{const active=cues[i].id===selected;node.classList.toggle("is-correct",active);node.setAttribute("aria-pressed",String(active));});
        feedback.textContent=cue.detail;
      }
      cues.forEach(cue=>{const option=document.createElement("button");option.type="button";option.className="experience-answer";option.textContent=cue.name;option.setAttribute("aria-pressed",String(cue.id===selected));option.addEventListener("click",()=>selectCue(cue));selector.append(option);});
      selectCue(cues[0]);
      action.addEventListener("click",()=>{zone.activatedUntil=Date.now()+15000;progress.textContent="CUE RUNNING · "+cues.find(cue=>cue.id===selected).name;feedback.textContent=cues.find(cue=>cue.id===selected).detail+" This is a local visual simulation; it does not control real equipment or start a live broadcast.";action.textContent="REPLAY CUE";});
      panel.append(progress,selector,feedback,action);
    }else{
      const action=document.createElement("button");action.type="button";action.textContent=content[2];
      action.addEventListener("click",()=>{desc.textContent=content[3];action.disabled=true;action.textContent="EXPERIENCE ACTIVE";zone.activatedUntil=Date.now()+9000;});
      panel.append(action);
    }
    panel.append(close);host.append(panel);experiencePanel=panel;
    const firstControl=panel.querySelector("button:not(.experience-close)");if(firstControl)firstControl.focus({preventScroll:true});else close.focus({preventScroll:true});
  }
  function activateNearby(){const zone=destinationZones.find(item=>Math.hypot(camera.position.x-item.x,camera.position.z-item.z)<item.radius);if(!zone){if(status)status.textContent="Walk closer to a glowing venue entrance to activate its experience.";return;}zone.activatedUntil=Date.now()+6500;if(status)status.textContent=zone.name+" experience activated!";openExperience(zone);}
  window.addEventListener("keydown",e=>{if(!active)return;if(e.code==="Escape"&&experiencePanel){e.preventDefault();closeExperience();return;}if(experiencePanel){if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","KeyW","KeyA","KeyS","KeyD"].includes(e.code))e.preventDefault();return;}if(e.code==="KeyE")activateNearby();keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();});
  window.addEventListener("keyup",e=>{keys[e.code]=false;});
  canvas.addEventListener("click",()=>{if(!matchMedia("(pointer:coarse)").matches&&canvas.requestPointerLock)canvas.requestPointerLock();});
  document.addEventListener("mousemove",e=>{if(!active||document.pointerLockElement!==canvas)return;yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0018,-1.05,1.05);});
  // Touch drag rotates view; movement pad remains independent.
  canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")return;dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{if(!dragging||e.pointerType==="mouse")return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=clamp(pitch-dy*.003,-1.05,1.05);});
  canvas.addEventListener("pointerup",()=>dragging=false);canvas.addEventListener("pointercancel",()=>dragging=false);
  function ensureMovementPad(){
    if(!host)return;
    host.style.setProperty("position","relative","important");
    let controls=host.querySelector(":scope > .grand-stage-controls");
    if(!controls){controls=document.createElement("div");controls.className="grand-stage-controls";host.appendChild(controls);}
    let wrap=controls.querySelector(".grand-stage-pad-wrap");
    if(!wrap){wrap=document.createElement("div");wrap.className="grand-stage-pad-wrap";controls.appendChild(wrap);}
    let pad=wrap.querySelector("#grand-stage-pad");
    if(!pad){pad=document.createElement("div");pad.id="grand-stage-pad";pad.className="grand-stage-pad";pad.setAttribute("role","application");pad.setAttribute("aria-label","Touch and drag to walk");wrap.appendChild(pad);}
    let knob=pad.querySelector("#grand-stage-knob");
    if(!knob){knob=document.createElement("span");knob.id="grand-stage-knob";pad.appendChild(knob);}
    const important=(el,styles)=>Object.entries(styles).forEach(([k,v])=>el.style.setProperty(k,v,"important"));
    important(controls,{display:"flex",position:"fixed",left:"max(14px, env(safe-area-inset-left))",bottom:"max(14px, env(safe-area-inset-bottom))",right:"auto",top:"auto",width:"auto",height:"auto",zIndex:"2147483647",alignItems:"flex-end",justifyContent:"flex-start",padding:"0",margin:"0",background:"transparent",pointerEvents:"none",visibility:"visible",opacity:"1",transform:"none"});
    important(wrap,{display:"flex",position:"relative",zIndex:"10000",margin:"0",padding:"0",pointerEvents:"auto",visibility:"visible",opacity:"1",flexDirection:"column",alignItems:"center",gap:"3px"});
    important(pad,{display:"grid",placeItems:"center",width:"94px",height:"94px",minWidth:"94px",minHeight:"94px",border:"2px solid #e9e5ff",borderRadius:"50%",background:"radial-gradient(circle at 35% 30%,#52608c,#111a3c 72%)",boxShadow:"0 0 24px #9e8bff99,inset 0 0 18px #ffffff25",touchAction:"none",userSelect:"none",pointerEvents:"auto",visibility:"visible",opacity:"1"});
    important(knob,{display:"block",width:"36px",height:"36px",border:"2px solid #fff",borderRadius:"50%",background:"linear-gradient(135deg,#f1d6ff,#77e7e4)",boxShadow:"0 0 16px #9e8bff",pointerEvents:"none"});
    let caption=wrap.querySelector("small");if(!caption){caption=document.createElement("small");caption.textContent="MOVE";wrap.appendChild(caption);}
    important(caption,{display:"block",color:"#fff",fontSize:"9px",fontWeight:"900",letterSpacing:".14em",textShadow:"0 2px 6px #000"});
    if(!pad.dataset.bound){
      pad.dataset.bound="1";let padId=null;
      pad.addEventListener("pointerdown",e=>{e.preventDefault();padId=e.pointerId;pad.setPointerCapture(padId);padMove(e);});
      pad.addEventListener("pointermove",e=>{if(e.pointerId===padId)padMove(e);});
      const release=e=>{if(e.pointerId!==padId)return;padId=null;move={x:0,y:0};knob.style.transform="translate(0,0)";};
      pad.addEventListener("pointerup",release);pad.addEventListener("pointercancel",release);pad.addEventListener("lostpointercapture",()=>{padId=null;move={x:0,y:0};knob.style.transform="translate(0,0)";});
      function padMove(e){const r=pad.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let x=(e.clientX-cx)/(r.width*.34),y=(e.clientY-cy)/(r.height*.34);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}move={x,y};knob.style.transform="translate("+x*25+"px,"+y*25+"px)";}
    }
  }
  ensureMovementPad();

  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else if(page.classList.contains("active")){ensureMovementPad();start();}});
  const observer=new MutationObserver(()=>{if(page.classList.contains("active")){ensureMovementPad();start();setTimeout(()=>{ensureMovementPad();resize();},80);}else stop();});observer.observe(page,{attributes:true,attributeFilter:["class"]});
  window.addEventListener("resize",resize);
  try{build();setupXRControllers();if(page.classList.contains("active"))start();}catch(err){console.error("[TikNation 3D stage]",err);if(status)status.textContent="The 3D stage hit a problem while starting. Please refresh.";}
})();