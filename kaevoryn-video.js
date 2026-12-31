/* Kaevoryn Academy live video classroom — WebRTC peer-to-peer, signaled through RLS-protected Supabase rows. */
(() => {
  "use strict";
  const $ = (s, root=document) => root.querySelector(s);
  let client=null, user=null, workshopId=null, peerId=null, stream=null, signalChannel=null, heartbeat=null, active=false;
  const peers=new Map(), queuedIce=new Map();
  const say=(message,error=false)=>{const el=$("#ka-video-status");if(el){el.textContent=message;el.classList.toggle("is-error",error);}};
  function ensurePanel(){
    const classroom=$("#ka-classroom");if(!classroom)return null;
    let panel=$("#ka-video-panel");
    if(!panel){
      panel=document.createElement("section");panel.id="ka-video-panel";panel.className="ka-video-panel";
      panel.innerHTML='<div class="ka-video-heading"><div><strong>Live video room</strong><p>Optional camera and microphone · up to 4 people</p></div><span class="ka-video-live-dot" aria-hidden="true">●</span></div><div id="ka-video-status" class="ka-video-status" role="status" aria-live="polite">Video is off. Join when you are ready.</div><div id="ka-video-tiles" class="ka-video-tiles"></div><div class="ka-video-controls"><button type="button" id="ka-video-start">Join video</button><button type="button" id="ka-video-mute" disabled>Mute mic</button><button type="button" id="ka-video-camera" disabled>Turn camera off</button><button type="button" id="ka-video-leave" disabled>Leave video</button></div><p class="ka-video-note">Your camera and microphone stay off until you join. Video connects directly between browsers; some restrictive networks may not connect. Text chat remains available.</p>';
      const messages=$("#ka-classroom-messages",classroom);
      if(messages)messages.insertAdjacentElement("afterend",panel);else classroom.prepend(panel);
      $("#ka-video-start",panel).addEventListener("click",()=>start().catch(e=>{say(e.message||"Video could not start.",true);$("#ka-video-start").disabled=false;if(stream)leave();}));
      $("#ka-video-leave",panel).addEventListener("click",()=>leave());
      $("#ka-video-mute",panel).addEventListener("click",toggleMute);
      $("#ka-video-camera",panel).addEventListener("click",toggleCamera);
    }
    return panel;
  }
  function tile(id,label,media,local=false){
    const host=$("#ka-video-tiles");if(!host)return;
    let el=host.querySelector('[data-video-peer="'+id+'"]');
    if(!el){el=document.createElement("article");el.className="ka-video-tile";el.dataset.videoPeer=id;const v=document.createElement("video");v.autoplay=true;v.playsInline=true;v.muted=local;const cap=document.createElement("span");cap.textContent=label;el.append(v,cap);host.append(el);}
    const v=el.querySelector("video");if(v.srcObject!==media){v.srcObject=media;v.play().catch(()=>{});}
  }
  function removePeer(id){const pc=peers.get(id);if(pc){pc.ontrack=null;pc.onicecandidate=null;pc.close();peers.delete(id);}queuedIce.delete(id);$('[data-video-peer="'+id+'"]')?.remove();}
  async function signal(type,payload={},target=null){
    if(!client||!user||!workshopId||!peerId)return;
    const {error}=await client.from("academy_video_signals").insert({workshop_id:workshopId,sender_id:user.id,peer_id:peerId,target_peer_id:target,signal_type:type,payload});
    if(error)throw error;
  }
  async function makePeer(id,offer){
    if(peers.has(id))return peers.get(id);
    if(peers.size>=3){await signal("busy",{},id);return null;}
    const pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]});peers.set(id,pc);
    stream.getTracks().forEach(t=>pc.addTrack(t,stream));
    pc.onicecandidate=e=>{if(e.candidate)signal("ice",e.candidate.toJSON(),id).catch(()=>say("A network signal could not be sent.",true));};
    pc.ontrack=e=>{const remote=e.streams?.[0]||new MediaStream([e.track]);tile(id,"Classmate",remote);say("Connected to a classmate.");};
    pc.onconnectionstatechange=()=>{if(pc.connectionState==="failed"||pc.connectionState==="closed")removePeer(id);};
    if(offer){const desc=await pc.createOffer();await pc.setLocalDescription(desc);await signal("offer",pc.localDescription.toJSON(),id);}
    return pc;
  }
  async function receive(row){
    if(!active||!row||row.peer_id===peerId||row.workshop_id!==workshopId)return;
    if(row.target_peer_id&&row.target_peer_id!==peerId)return;
    const id=row.peer_id;
    try{
      if(row.signal_type==="join"){if(peerId<id&&!peers.has(id))await makePeer(id,true);}
      else if(row.signal_type==="offer"){
        const pc=await makePeer(id,false);if(!pc)return;
        await pc.setRemoteDescription(new RTCSessionDescription(row.payload));
        for(const c of queuedIce.get(id)||[])await pc.addIceCandidate(new RTCIceCandidate(c));queuedIce.delete(id);
        const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await signal("answer",pc.localDescription.toJSON(),id);
      }else if(row.signal_type==="answer"){
        const pc=peers.get(id);if(!pc||pc.remoteDescription)return;
        await pc.setRemoteDescription(new RTCSessionDescription(row.payload));
        for(const c of queuedIce.get(id)||[])await pc.addIceCandidate(new RTCIceCandidate(c));queuedIce.delete(id);
      }else if(row.signal_type==="ice"){
        const pc=peers.get(id);if(pc?.remoteDescription)await pc.addIceCandidate(new RTCIceCandidate(row.payload));
        else{const q=queuedIce.get(id)||[];q.push(row.payload);queuedIce.set(id,q);}
      }else if(row.signal_type==="leave"||row.signal_type==="busy"){removePeer(id);if(row.signal_type==="busy")say("The room is full (maximum 4 people).");}
    }catch(e){console.warn("[Academy video]",e);say("A video connection failed. Try leaving and rejoining, or use text chat.",true);}
  }
  async function start(){
    if(active)return;
    client=window.__TIKNATION_SUPABASE_CLIENT||null;if(!client)throw new Error("Academy account services are not ready. Refresh and try again.");
    const {data,error}=await client.auth.getUser();if(error)throw error;user=data.user;if(!user)throw new Error("Sign in to TikNation before joining video.");
    if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw new Error("This browser does not support live video. Classroom text chat is still available.");
    say("Requesting camera and microphone permission…");
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:true});
    peerId=crypto.randomUUID();tile("self","You",stream,true);
    $("#ka-video-start").disabled=true;
    signalChannel=client.channel("academy-video-"+workshopId).on("postgres_changes",{event:"INSERT",schema:"public",table:"academy_video_signals",filter:"workshop_id=eq."+workshopId},e=>receive(e.new));
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error("The video room timed out. Please try again.")),12000);signalChannel.subscribe(status=>{if(status==="SUBSCRIBED"){clearTimeout(timer);resolve();}else if(["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(status)){clearTimeout(timer);reject(new Error("The video room could not connect. Check your network and retry."));}});});
    active=true;$("#ka-video-mute").disabled=false;$("#ka-video-camera").disabled=false;$("#ka-video-leave").disabled=false;
    say("You're in the video room. Waiting for classmates…");
    await signal("join",{});
    const {data:recent,error:queryError}=await client.from("academy_video_signals").select("peer_id,created_at").eq("workshop_id",workshopId).in("signal_type",["join","heartbeat"]).gte("created_at",new Date(Date.now()-30000).toISOString()).neq("peer_id",peerId).order("created_at",{ascending:false}).limit(100);
    if(queryError)throw queryError;
    const seen=new Set();for(const row of recent||[]){if(seen.has(row.peer_id))continue;seen.add(row.peer_id);if(peerId<row.peer_id)await makePeer(row.peer_id,true);}
    let ticks=0;heartbeat=setInterval(()=>{if(!active)return;signal("heartbeat",{}).then(()=>{ticks++;if(ticks%6===0)return client.from("academy_video_signals").delete().eq("workshop_id",workshopId).eq("sender_id",user.id).eq("peer_id",peerId).lt("created_at",new Date(Date.now()-120000).toISOString());}).catch(()=>{});},10000);
  }
  async function leave(){
    if(active){for(const id of peers.keys())signal("leave",{},id).catch(()=>{});}
    active=false;if(heartbeat)clearInterval(heartbeat);heartbeat=null;
    for(const id of [...peers.keys()])removePeer(id);
    stream?.getTracks().forEach(t=>t.stop());stream=null;
    if(signalChannel){await client.removeChannel(signalChannel).catch(()=>{});signalChannel=null;}
    if(peerId&&user&&workshopId)await client.from("academy_video_signals").delete().eq("workshop_id",workshopId).eq("sender_id",user.id).eq("peer_id",peerId);
    peerId=null;$("#ka-video-tiles")?.replaceChildren();
    if($("#ka-video-start"))$("#ka-video-start").disabled=false;
    if($("#ka-video-mute")){$("#ka-video-mute").disabled=true;$("#ka-video-mute").textContent="Mute mic";}
    if($("#ka-video-camera")){$("#ka-video-camera").disabled=true;$("#ka-video-camera").textContent="Turn camera off";}
    if($("#ka-video-leave"))$("#ka-video-leave").disabled=true;
    say("Video is off. Your camera and microphone are stopped.");
  }
  function toggleMute(){const t=stream?.getAudioTracks()[0];if(t){t.enabled=!t.enabled;$("#ka-video-mute").textContent=t.enabled?"Mute mic":"Unmute mic";}}
  function toggleCamera(){const t=stream?.getVideoTracks()[0];if(t){t.enabled=!t.enabled;$("#ka-video-camera").textContent=t.enabled?"Turn camera off":"Turn camera on";}}
  window.addEventListener("ka-academy-room-open",async e=>{
    const next=e.detail?.workshopId;if(!next)return;
    if(workshopId&&workshopId!==next)await leave();
    workshopId=next;ensurePanel();
  });
  window.addEventListener("beforeunload",()=>{stream?.getTracks().forEach(t=>t.stop());for(const pc of peers.values())pc.close();});
})();
