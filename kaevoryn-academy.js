/* Kaevoryn Academy live services: account-synced progress, instructor applications, workshops and classroom chat. */
(() => {
  "use strict";
  const $ = (s, root=document) => root.querySelector(s);
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const lessonIds = ["memory","archive","ai","privacy","story","everyday"];
  const guestKey = "tiknation-kaevoryn-academy-progress-v1";
  const localKey = () => user ? guestKey + ":" + user.id : guestKey;
  let client = null, user = null, activeWorkshop = null, channel = null, authBound = false;
  const root = () => $("#ka-academy-live");
  const say = (message, error=false) => { const el=$("#ka-academy-live-status"); if(el){el.textContent=message;el.classList.toggle("is-error",error);} };
  function getClient(){
    client = client || window.__TIKNATION_SUPABASE_CLIENT || null;
    return client;
  }
  function readLocal(){try{const v=JSON.parse(localStorage.getItem(localKey())||"[]");return Array.isArray(v)?v.filter(x=>lessonIds.includes(x)):[]}catch{return []}}
  function renderProgress(){
    const done=readLocal(),fill=$("#ka-academy-progress-fill"),bar=$("#ka-academy-progress"),copy=$("#ka-academy-progress-text");
    if(fill)fill.style.width=(done.length/lessonIds.length*100)+"%";
    if(bar)bar.setAttribute("aria-valuenow",String(done.length));
    if(copy)copy.textContent=done.length+" / "+lessonIds.length+" lessons completed · "+(user?"Progress is linked to your TikNation account.":"Progress is saved on this device.");
    document.querySelectorAll("[data-ka-lesson]").forEach(button=>{const complete=done.includes(button.dataset.kaLesson);button.classList.toggle("is-complete",complete);button.textContent=complete?"✓ Completed":"Mark complete";button.setAttribute("aria-pressed",String(complete));});
  }
  function writeLocal(v){try{localStorage.setItem(localKey(),JSON.stringify([...new Set(v)]));renderProgress()}catch{}}
  function requireSignIn(){say("Please sign in to TikNation first. Your free account keeps your Academy progress with you.");$("#auth-open")?.click();return false}
  function renderShell(){
    const host=$(".ka-academy-community");
    if(!host || $("#ka-academy-live")) return;
    const section=document.createElement("section");
    section.id="ka-academy-live";
    section.className="ka-academy-live";
    section.innerHTML=`
      <div class="ka-academy-heading"><div><p class="eyebrow">YOUR ACADEMY ACCOUNT</p><h2>Learn <span>together.</span></h2><p>Free learning, saved progress, volunteer teaching and real workshops.</p></div><span>✧</span></div>
      <p class="ka-academy-live-status" id="ka-academy-live-status" role="status" aria-live="polite">Checking your TikNation account…</p><button type="button" id="ka-academy-claim-staff" class="ka-academy-claim hidden">Enable founder review tools · secure sign-in required</button>
      <div class="ka-academy-live-grid">
        <article class="ka-academy-live-card"><span class="ka-live-icon">☁️</span><h3>Progress that follows you</h3><p id="ka-cloud-progress-copy">Sign in to sync your six starter lessons to your TikNation account.</p><button type="button" id="ka-cloud-sync">Sync my lesson progress</button></article>
        <article class="ka-academy-live-card"><span class="ka-live-icon">🧑‍🏫</span><h3>Teach what you know</h3><p>Volunteer instructors are reviewed before they can host workshops.</p><form id="ka-instructor-form" class="ka-academy-form"><label>Your display name<input name="display_name" maxlength="80" required placeholder="Name learners will see"></label><label>Your subject or expertise<input name="expertise" maxlength="160" required placeholder="e.g. Beginner photography"></label><label>Why would you like to teach?<textarea name="teaching_statement" minlength="20" maxlength="1600" required placeholder="Tell us about your experience and how you would help beginners."></textarea></label><label>Portfolio link (optional)<input name="portfolio_url" type="url" maxlength="500" placeholder="https://…"></label><button type="submit">Apply to volunteer ↗</button></form><p id="ka-application-status" class="ka-academy-small-status"></p></article>
        <article class="ka-academy-live-card ka-workshops-card"><span class="ka-live-icon">🎤</span><h3>Workshops & classrooms</h3><p>Browse free scheduled sessions and reserve your place. Each workshop includes participant chat and optional live video when your browser and network support it.</p><div id="ka-workshop-list" class="ka-workshop-list"><p>Loading workshops…</p></div><form id="ka-workshop-form" class="ka-academy-form hidden"><h4>Create a workshop</h4><label>Workshop title<input name="title" maxlength="120" required></label><label>Description<textarea name="description" minlength="20" maxlength="1600" required></textarea></label><label>Date and time<input name="starts_at" type="datetime-local" required></label><label>Length<select name="duration_minutes"><option value="30">30 minutes</option><option value="45" selected>45 minutes</option><option value="60">1 hour</option><option value="90">90 minutes</option></select></label><button type="submit">Publish workshop ↗</button></form></article>
        <article class="ka-academy-live-card ka-instructor-directory"><span class="ka-live-icon">🌟</span><h3>Meet our instructors</h3><p>Community members who have been approved to teach at Kaevoryn Academy.</p><div id="ka-instructor-list"><p>Loading approved instructors…</p></div></article>
        <article class="ka-academy-live-card ka-classroom-card"><span class="ka-live-icon">💬</span><h3>Workshop classroom</h3><p>Join a workshop to access its participant chat. Keep conversations respectful and never share passwords or private information.</p><div id="ka-classroom-empty">Choose a workshop you have joined to open its classroom.</div><div id="ka-classroom" class="hidden"><div id="ka-classroom-messages" class="ka-classroom-messages" aria-live="polite"></div><form id="ka-classroom-form" class="ka-classroom-form"><label class="sr-only" for="ka-classroom-input">Classroom message</label><input id="ka-classroom-input" name="body" maxlength="1200" required placeholder="Write a message…"><button type="submit">Send</button></form></div></article>
      </div>
      <section id="ka-academy-admin" class="ka-academy-admin hidden"><div class="ka-academy-heading"><div><p class="eyebrow">STAFF WORKSPACE</p><h2>Instructor <span>reviews.</span></h2></div></div><div id="ka-academy-applications">Loading applications…</div></section>
      <p class="ka-academy-live-footnote">Kaevoryn Academy is free. Instructor applications are reviewed by authorized Academy staff. Student progress is private to the signed-in account. Classroom chat is available only to enrolled participants, the workshop instructor and authorized staff.</p>`;
    host.prepend(section);
  }
  async function loadInstructors(){
    const host=$("#ka-instructor-list");if(!host)return;
    const {data,error}=await client.from("academy_instructors").select("display_name,expertise,bio").eq("active",true).order("display_name",{ascending:true}).limit(30);
    if(error)throw error;
    host.innerHTML=data?.length?data.map(i=>`<article class="ka-instructor-item"><strong>${escapeHtml(i.display_name)}</strong><span>${escapeHtml(i.expertise)}</span>${i.bio?`<p>${escapeHtml(i.bio)}</p>`:""}</article>`).join(""):"<p>No instructors have been approved yet. You can apply to volunteer above.</p>";
  }
  async function loadProgress(){
    if(!client||!user)return;
    const {data:lessons,error:lerr}=await client.from("academy_lessons").select("id,slug").in("slug",lessonIds);
    if(lerr)throw lerr;
    const ids=(lessons||[]).map(x=>x.id);
    if(!ids.length)return;
    const {data:rows,error}=await client.from("academy_lesson_progress").select("lesson_id").eq("user_id",user.id).in("lesson_id",ids);
    if(error)throw error;
    const completedIds=new Set((rows||[]).map(x=>x.lesson_id));
    const cloud=(lessons||[]).filter(x=>completedIds.has(x.id)).map(x=>x.slug);
    const merged=[...new Set([...readLocal(),...cloud])];
    writeLocal(merged);
    const cloudOnly=(lessons||[]).filter(x=>merged.includes(x.slug));
    if(cloudOnly.length){
      const missing=cloudOnly.filter(x=>!completedIds.has(x.id));
      if(missing.length) await client.from("academy_lesson_progress").upsert(missing.map(x=>({user_id:user.id,lesson_id:x.id})),{onConflict:"user_id,lesson_id"});
    }
    $("#ka-cloud-progress-copy").textContent=merged.length+" of 6 lessons completed. Your progress is linked to your TikNation account.";
    const progressCopy=$("#ka-academy-progress-text");if(progressCopy)progressCopy.textContent=merged.length+" / 6 lessons completed · Synced to your TikNation account.";
    const localNote=$("#ka-academy-status");if(localNote)localNote.textContent="Your progress is linked to your account. Sign in on another device to continue learning.";
  }
  async function syncLesson(id, completed){
    if(!client||!user)return;
    const {data:lesson,error}=await client.from("academy_lessons").select("id").eq("slug",id).maybeSingle();
    if(error)throw error;
    if(!lesson){say("This lesson is not in the online course catalogue yet.",true);return}
    const result=completed
      ? await client.from("academy_lesson_progress").upsert({user_id:user.id,lesson_id:lesson.id},{onConflict:"user_id,lesson_id"})
      : await client.from("academy_lesson_progress").delete().eq("user_id",user.id).eq("lesson_id",lesson.id);
    if(result.error)throw result.error;
    await loadProgress();
    say("Your lesson progress is synced to your TikNation account.");
  }
  async function loadApplication(){
    const {data,error}=await client.from("academy_instructor_applications").select("status,reviewer_note,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
    if(error)throw error;
    $("#ka-application-status").textContent=data?("Your latest application: "+data.status.replace("_"," ")+(data.reviewer_note?" · "+data.reviewer_note:"")):"No instructor application submitted yet.";
    const {data:instructor}=await client.from("academy_instructors").select("user_id").eq("user_id",user.id).maybeSingle();
    if(instructor)$("#ka-workshop-form").classList.remove("hidden");
  }
  function dateLabel(value){return new Date(value).toLocaleString(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}
  async function loadWorkshops(){
    const host=$("#ka-workshop-list");
    const {data:rows,error}=await client.from("academy_workshops").select("id,title,description,starts_at,duration_minutes,instructor_id,status").eq("status","scheduled").order("starts_at",{ascending:true}).limit(20);
    if(error)throw error;
    const {data:mine,error:mineError}=await client.from("academy_enrollments").select("workshop_id").eq("student_id",user.id);
    if(mineError)throw mineError;
    const joined=new Set((mine||[]).map(x=>x.workshop_id));
    host.innerHTML=rows?.length?rows.map(w=>{const enrolled=joined.has(w.id),isInstructor=w.instructor_id===user.id;return `<article class="ka-workshop-item"><div><strong>${escapeHtml(w.title)}</strong><p>${escapeHtml(w.description)}</p><small>${escapeHtml(dateLabel(w.starts_at))} · ${w.duration_minutes} min</small></div><div class="ka-workshop-actions">${enrolled?'<span class="ka-joined">Enrolled ✓</span><button type="button" data-ka-leave="${w.id}">Leave workshop</button>':isInstructor?'<span class="ka-joined">Instructor</span>':'<button type="button" data-ka-enroll="${w.id}">Join free</button>'}${enrolled||isInstructor?`<button type="button" data-ka-room="${w.id}">Open classroom</button>`:""}</div></article>`}).join(""):'<div class="ka-workshop-empty"><strong>No workshops have been published yet.</strong><p>You can still learn all six self-paced lessons. Free live sessions will appear here after an approved volunteer instructor schedules one.</p><button type="button" data-ka-scroll-instructor>Explore volunteering</button></div>';
  }
  async function openClassroom(id){
    const {data:enrollment}=await client.from("academy_enrollments").select("id").eq("workshop_id",id).eq("student_id",user.id).maybeSingle();
    const {data:workshop,error}=await client.from("academy_workshops").select("id,title,instructor_id").eq("id",id).maybeSingle();
    if(error)throw error;
    if(!workshop)throw new Error("That workshop is no longer available.");
    if(!enrollment&&workshop.instructor_id!==user.id)throw new Error("Join this workshop before entering its classroom.");
    activeWorkshop=id;
    window.dispatchEvent(new CustomEvent("ka-academy-room-open",{detail:{workshopId:id}}));
    $("#ka-classroom-empty").classList.add("hidden");$("#ka-classroom").classList.remove("hidden");
    await loadMessages();
    if(channel)await client.removeChannel(channel);
    channel=client.channel("academy-room-"+id).on("postgres_changes",{event:"INSERT",schema:"public",table:"academy_classroom_messages",filter:"workshop_id=eq."+id},payload=>appendMessage(payload.new)).subscribe();
  }
  function appendMessage(row){
    const list=$("#ka-classroom-messages");if(!list||!row)return;
    if(list.querySelector('[data-message-id="'+row.id+'"]'))return;
    const el=document.createElement("p");el.dataset.messageId=row.id;const author=document.createElement("strong");author.textContent=row.user_id===user?.id?"You":"Participant";const body=document.createElement("span");body.textContent=row.body;const time=document.createElement("small");time.textContent=new Date(row.created_at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});el.append(author,body,time);list.appendChild(el);list.scrollTop=list.scrollHeight;
  }
  async function loadMessages(){
    const {data,error}=await client.from("academy_classroom_messages").select("id,body,created_at,user_id").eq("workshop_id",activeWorkshop).order("created_at",{ascending:true}).limit(100);
    if(error)throw error;
    const list=$("#ka-classroom-messages");list.innerHTML="";(data||[]).forEach(appendMessage);
  }
  async function loadAdmin(){
    const {data:staff,error}=await client.from("academy_staff").select("role").eq("user_id",user.id).maybeSingle();
    if(error)throw error;
    $("#ka-academy-claim-staff")?.classList.toggle("hidden",!!staff);
    if(!staff)return;
    $("#ka-academy-admin").classList.remove("hidden");
    const {data:apps,error:appError}=await client.from("academy_instructor_applications").select("id,user_id,display_name,expertise,teaching_statement,portfolio_url,status,created_at").eq("status","pending").order("created_at",{ascending:true});
    if(appError)throw appError;
    $("#ka-academy-applications").innerHTML=apps?.length?apps.map(a=>`<article class="ka-admin-application"><strong>${escapeHtml(a.display_name)} · ${escapeHtml(a.expertise)}</strong><p>${escapeHtml(a.teaching_statement)}</p>${a.portfolio_url?'<a href="'+escapeHtml(a.portfolio_url)+'" target="_blank" rel="noopener">Portfolio ↗</a>':''}<div><button type="button" data-ka-review="${a.id}" data-status="approved">Approve instructor</button><button type="button" data-ka-review="${a.id}" data-status="declined" class="ka-decline">Decline</button></div></article>`).join(""):"<p>No instructor applications are waiting for review.</p>";
  }
  async function syncGuestProgress(){
    if(!client||!user)return;
    let guest=[];try{const v=JSON.parse(localStorage.getItem(guestKey)||"[]");guest=Array.isArray(v)?v.filter(x=>lessonIds.includes(x)):[]}catch{}
    if(!guest.length)return;
    const {data:lessons,error}=await client.from("academy_lessons").select("id,slug").in("slug",guest);if(error)throw error;
    const {error:saveError}=await client.from("academy_lesson_progress").upsert((lessons||[]).map(x=>({user_id:user.id,lesson_id:x.id})),{onConflict:"user_id,lesson_id"});if(saveError)throw saveError;
    localStorage.removeItem(guestKey);await loadProgress();
  }
  async function refresh(){
    renderShell();client=getClient();
    if(!client){say("Account services are still loading. Refresh this page if this message remains.",true);return}
    await loadInstructors();
    const {data,error}=await client.auth.getSession();if(error)throw error;
    user=data.session?.user||null;
    if(!user){$("#ka-academy-claim-staff")?.classList.add("hidden");renderProgress();$("#ka-workshop-list").innerHTML="<p>Sign in to browse free workshops and enroll.</p>";$("#ka-cloud-progress-copy").textContent="Sign in to sync your lessons across devices.";say("Sign in to sync progress, apply to volunteer, join workshops or enter a classroom.");return}
    say("Signed in. Your Academy tools are ready.");
    await Promise.all([loadProgress(),loadApplication(),loadWorkshops(),loadAdmin()]);
  }
  document.addEventListener("click",async event=>{
    const lesson=event.target.closest?.("[data-ka-lesson]");
    if(lesson){const id=lesson.dataset.kaLesson,done=readLocal(),completed=!done.includes(id);writeLocal(completed?[...done,id]:done.filter(x=>x!==id));const status=$("#ka-academy-status");if(status)status.textContent=completed?"Lesson marked complete. Well done!":"Lesson marked incomplete.";if(user)syncLesson(id,completed).catch(e=>say(e.message||"Progress could not sync.",true));else say("Your progress is saved on this device. Sign in to sync it across devices.");return}
    const volunteer=event.target.closest?.("[data-ka-scroll-instructor]");
    if(volunteer){const form=$("#ka-instructor-form");form?.scrollIntoView({behavior:"smooth",block:"center"});form?.querySelector("input[name=display_name]")?.focus({preventScroll:true});say("Volunteer teaching is open to applicants. Approved instructors can publish free workshops.");return}
    const enroll=event.target.closest?.("[data-ka-enroll]");
    if(enroll){if(!user){requireSignIn();return}enroll.disabled=true;try{const {error}=await client.from("academy_enrollments").insert({workshop_id:enroll.dataset.kaEnroll,student_id:user.id});if(error)throw error;await loadWorkshops();say("You're enrolled. Open the classroom when you're ready.");}catch(e){say(e.message||"We couldn't enroll you.",true);enroll.disabled=false}return}
    const leave=event.target.closest?.("[data-ka-leave]");
    if(leave){leave.disabled=true;try{const {error}=await client.from("academy_enrollments").delete().eq("workshop_id",leave.dataset.kaLeave).eq("student_id",user.id);if(error)throw error;await loadWorkshops();say("You have left the workshop.");}catch(e){say(e.message||"Enrollment could not be updated.",true);leave.disabled=false}return}
    const room=event.target.closest?.("[data-ka-room]");
    if(room){if(!user){requireSignIn();return}try{await openClassroom(room.dataset.kaRoom);say("Classroom opened. Be kind and protect your privacy.");}catch(e){say(e.message||"Classroom could not open.",true)}return}
    const review=event.target.closest?.("[data-ka-review]");
    if(review){review.disabled=true;try{const {error}=await client.from("academy_instructor_applications").update({status:review.dataset.status,reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("id",review.dataset.kaReview);if(error)throw error;await loadAdmin();say("Application review saved.");}catch(e){say(e.message||"Review could not be saved.",true);review.disabled=false}}
  });
  document.addEventListener("submit",async event=>{
    if(event.target.id==="ka-instructor-form"){
      event.preventDefault();if(!user){requireSignIn();return}
      const f=event.target,values=Object.fromEntries(new FormData(f));
      try{const {error}=await client.from("academy_instructor_applications").insert({...values,user_id:user.id,portfolio_url:values.portfolio_url||null});if(error)throw error;f.reset();await loadApplication();say("Your volunteer instructor application has been received. It will be reviewed by Academy staff.");}catch(e){say(e.message||"Application could not be submitted.",true)}
    }
    if(event.target.id==="ka-workshop-form"){
      event.preventDefault();const f=event.target,values=Object.fromEntries(new FormData(f));
      try{const {error}=await client.from("academy_workshops").insert({instructor_id:user.id,title:values.title,description:values.description,starts_at:new Date(values.starts_at).toISOString(),duration_minutes:Number(values.duration_minutes),status:"scheduled"});if(error)throw error;f.reset();await loadWorkshops();say("Your free workshop has been published.");}catch(e){say(e.message||"Workshop could not be published. Approved instructor access is required.",true)}
    }
    if(event.target.id==="ka-classroom-form"){
      event.preventDefault();const input=$("#ka-classroom-input"),body=input.value.trim();if(!body||!activeWorkshop)return;
      try{const {error}=await client.from("academy_classroom_messages").insert({workshop_id:activeWorkshop,user_id:user.id,body});if(error)throw error;input.value="";}catch(e){say(e.message||"Message could not be sent.",true)}
    }
  });
  $("#ka-academy-claim-staff")?.addEventListener("click",async()=>{if(!user){requireSignIn();return}const button=$("#ka-academy-claim-staff");button.disabled=true;try{const {error}=await client.from("academy_staff").insert({user_id:user.id,role:"administrator"});if(error)throw error;await loadAdmin();say("Founder review tools are enabled for this account.");}catch(e){say(e.message||"Founder access could not be enabled. The founder security check may require a fresh MFA sign-in.",true)}finally{button.disabled=false}});
  $("#ka-cloud-sync")?.addEventListener("click",async()=>{if(!user){requireSignIn();return}try{await syncGuestProgress();await loadProgress();say("Your lesson progress is synced.");}catch(e){say(e.message||"Sync failed.",true)}});
  const start=()=>{renderShell();renderProgress();refresh().catch(e=>say(e.message||"Academy services could not load.",true));};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
  const wait=setInterval(()=>{if(getClient()){clearInterval(wait);refresh().catch(e=>say(e.message||"Academy services could not load.",true));}},500);
  setTimeout(()=>clearInterval(wait),15000);
  window.__TikNationAcademyRefresh=refresh;
  window.addEventListener("focus",()=>{if(document.body.dataset.currentPage==="kaevoryn-academy")refresh().catch(()=>{})});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&document.body.dataset.currentPage==="kaevoryn-academy")refresh().catch(()=>{})});
})();
