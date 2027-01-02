const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
let communityGroups = [];
const communityMemberships = new Set();
const communityStyles = {
 art:{icon:"🎨",color:"#ffe0d4"},
 gaming:{icon:"🎮",color:"#e4ddff"},
 music:{icon:"🎵",color:"#ffedbd"},
 general:{icon:"🌻",color:"#d9f0df"},
 technology:{icon:"💡",color:"#dcecff"},
 ideas:{icon:"✨",color:"#f0e1ff"}
};
let posts = [];
let creatorWorks = [];
let creatorPublishedTotal = 0;
let creatorFollowerTotal = 0;
let creatorFollowingTotal = 0;
let publicCreatorFollowing = false;
let publicCreatorFollowerCount = 0;
let currentPublicCreatorId = null;
let publicCreatorFollowBusy = false;
let creatorLikeTotal = 0;
let creatorAchievementDefinitions = [];
let creatorAchievementAwards = [];
let creatorPortfolioError = "";
let creatorFollowerUnavailable = false;
let creatorFollowingUnavailable = false;
let creatorLikesUnavailable = false;
const escaped = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function postCard(p,i){
 const safety=p.remote&&p.user_id?'<div class="post-safety-actions"><button type="button" data-report-post="'+escaped(p.id)+'" aria-label="Report post by '+escaped(p.name)+'">Report</button><button type="button" data-block-user="'+escaped(p.user_id)+'" data-block-name="'+escaped(p.name)+'">Block creator</button></div>':"";
 let mediaUrl="";
 try{const u=new URL(p.media_url||"",location.href);if(u.protocol==="https:"||u.origin===location.origin)mediaUrl=u.href}catch{}
 const mediaType=String(p.media_type||"").toLowerCase();
 const kind=mediaType.includes("video")?"VIDEO":mediaType.includes("image")?"IMAGE":"POST";
 const kindIcon=kind==="VIDEO"?"▶":kind==="IMAGE"?"✿":"✦";
 const media=mediaUrl&&mediaType.includes("video")?'<video class="post-media" controls playsinline preload="metadata" src="'+escaped(mediaUrl)+'"></video>':mediaUrl&&mediaType.includes("image")?'<img class="post-media" loading="lazy" src="'+escaped(mediaUrl)+'" alt="Creator upload">':'<div class="post-art '+escaped(p.art||"art-b")+'">'+escaped(p.emoji||"✨")+'</div>';
 const date=p.created_at&&Number.isFinite(new Date(p.created_at).getTime())?new Date(p.created_at).toLocaleDateString([], {month:"short",day:"numeric"}):"";
 const category=p.category?'<span class="post-category-tag">'+escaped(String(p.category))+'</span>':"";
 const creator=p.remote&&p.user_id?'<button type="button" class="creator-author-link" data-view-creator="'+escaped(p.user_id)+'" data-creator-username="'+escaped(p.name)+'"><span class="mini-avatar">'+escaped(p.initial)+'</span><span class="post-author-name">'+escaped(p.name)+'</span></button>':'<span class="mini-avatar">'+escaped(p.initial)+'</span><span class="post-author-name">'+escaped(p.name)+'</span>';
 return '<article class="post-card post-card-'+kind.toLowerCase()+'" data-post-id="'+escaped(p.id||"")+'"><div class="post-media-stage">'+media+'<span class="post-kind-badge">'+kindIcon+' '+kind+'</span></div><div class="post-body"><div class="post-card-meta"><div class="post-author">'+creator+'</div><div class="post-meta-trail">'+category+(date?'<time>'+escaped(date)+'</time>':"")+'</div></div><p>'+escaped(p.caption)+'</p><div class="post-actions"><button type="button" class="post-action-button post-like-button" data-post-action="like" aria-pressed="'+(p.liked?"true":"false")+'" '+(!p.id?'aria-label="Like preview post"':'')+'>'+(p.liked?"♥":"♡")+' <span class="post-like-count">'+escaped(p.likes??0)+'</span></button><button type="button" class="post-action-button" data-post-action="comment">◌ Comment <span class="post-comment-count">'+escaped(p.comments??0)+'</span></button><button type="button" class="post-action-button" data-post-action="share">↗ Share</button></div>'+safety+'</div></article>'
}
document.body.dataset.currentPage="home";
let discoverCategory="all",discoverSort="popular",discoverQuery="";
const discoverTopics={art:["art","design","draw","doodle","illustration","painting","photo"],gaming:["game","gaming","pixel","stream","console"],music:["music","song","acoustic","sing","band"],comedy:["comedy","funny","joke","humor","sketch"],film:["film","video","movie","cinema","animation"],learning:["learn","lesson","teach","tutorial","education","how"],lifestyle:["life","travel","food","fashion","fitness","daily"]};
function renderDiscoverFeed(){
 const host=$("#discover-feed");if(!host)return;
 const query=discoverQuery.trim().toLowerCase();
 let found=posts.filter(p=>{
  const hay=[p.name,p.caption,p.category,p.media_type].join(" ").toLowerCase();
  const matchesQuery=!query||hay.includes(query);
  const terms=discoverTopics[discoverCategory]||[];
  return matchesQuery&&(discoverCategory==="all"||terms.some(term=>hay.includes(term)));
 });
 found.sort((a,b)=>discoverSort==="newest"?new Date(b.created_at||0)-new Date(a.created_at||0):Number(b.likes||0)-Number(a.likes||0)||new Date(b.created_at||0)-new Date(a.created_at||0));
 const copy=$("#discover-results-copy");
 if(copy)copy.textContent=query?found.length+" result"+(found.length===1?"":"s")+" for “"+discoverQuery.trim()+"”":found.length+" creation"+(found.length===1?"":"s")+" to explore";
 host.innerHTML=found.length?found.map(postCard).join(""):'<div class="discover-empty"><span>✧</span><strong>No creations found just yet.</strong><p>Try another search or choose a different creative world.</p><button type="button" class="discover-reset" id="discover-reset">Show me everything ↗</button></div>';
}
function renderDiscoverCreators(){
 const host=$("#discover-creators-grid");if(!host)return;
 const unique=new Map();
 posts.filter(post=>post&&post.remote&&post.user_id).forEach(post=>{
  const id=String(post.user_id);if(!unique.has(id))unique.set(id,{id,name:post.name||"TikNation creator",initial:post.initial||"T",count:0,latest:post.created_at||"",category:post.category||"Creator"});
  const creator=unique.get(id);creator.count++;
  if(post.created_at&&(!creator.latest||new Date(post.created_at)>new Date(creator.latest))){creator.latest=post.created_at;creator.category=post.category||"Creator"}
 });
 const creators=Array.from(unique.values()).sort((a,b)=>b.count-a.count||new Date(b.latest||0)-new Date(a.latest||0)).slice(0,8);
 if(!creators.length){
  host.innerHTML='<div class="discover-creators-empty"><span>✧</span><strong>Your next favorite creator is waiting.</strong><p>As creators share public posts, their profiles will appear here. No made-up accounts or activity.</p></div>';
  return;
 }
 host.innerHTML=creators.map((creator,index)=>'<article class="discover-creator-card creator-tone-'+(index%4)+'"><div class="discover-creator-card-top"><span class="discover-creator-avatar">'+escaped(String(creator.initial).slice(0,1).toUpperCase())+'</span><span class="discover-creator-spark" aria-hidden="true">✦</span></div><strong class="discover-creator-name">'+escaped(creator.name)+'</strong><small class="discover-creator-meta">'+escaped(creator.category)+' · '+creator.count+' public '+(creator.count===1?'creation':'creations')+'</small><button type="button" class="discover-creator-open" data-view-creator="'+escaped(creator.id)+'" data-creator-username="'+escaped(creator.name)+'">Meet creator ↗</button></article>').join("");
}
function renderPosts(){
 const feed=$("#home-feed");
 if(feed)feed.innerHTML=posts.length?posts.map(postCard).join(""):'<div class="feed-empty"><span>✦</span><strong>The community is just getting started.</strong><p>Real creator posts will appear here as people share them. No demo posts or made-up activity.</p><button type="button" class="primary-button" id="feed-create-first">Share your first creation ↗</button></div>';
 $("#feed-create-first")?.addEventListener("click",()=>{if(!currentUser){openAuthDialog();setAuthMode("signin");return}$("#new-post")?.click()});
 renderDiscoverCreators();
 renderDiscoverFeed();
}

function renderPublicCreatorProfile(profile,works,verification){
 const name=profile?.display_name||profile?.username||"TikNation creator";
 $("#public-creator-name").textContent=name;
 $("#public-creator-username").textContent="@"+(profile?.username||"creator");
 $("#public-creator-bio").textContent=profile?.bio||"Sharing creations with the TikNation community.";
 applyCreatorAvatar($("#public-creator-avatar"),name,profile?.avatar_url||"");
 const badgeTarget=$("#public-creator-badges");if(badgeTarget){badgeTarget.innerHTML="";if(verification){const key=String(verification.category||"verified_identity").toLowerCase().replace(/[\s-]+/g,"_");const badges={founder:["Founder","✦","founder"],verified_identity:["Verified Identity","🔷","identity"],verified:["Verified Identity","🔷","identity"],celebrity:["Celebrity","🌟","celebrity"],actor_actress:["Actor / Actress","🎭","actor"],public_figure:["Public Figure","⭐","public-figure"],featured_creator:["Featured Creator","🎨","creator"],creator:["Featured Creator","🎨","creator"],business:["Business","🏢","business"],official_organization:["Official Organization","🏛️","official"],community_partner:["Community Partner","🤝","partner"],musician_artist:["Musician / Artist","🎵","musician"],athlete:["Athlete / Sports Figure","🏅","athlete"],author_writer:["Author / Writer","📚","author"],journalist_media:["Journalist / Media","📰","journalist"],educator:["Educator","🎓","educator"],nonprofit_charity:["Nonprofit / Charity","💚","nonprofit"],public_service:["Public Service","🏛️","public-service"]};const badge=badges[key]||["Verified","🔷","identity"];const chip=document.createElement("span");chip.className="profile-verification-badge badge-"+badge[2];chip.textContent=badge[1]+" "+badge[0];chip.title="TikNation "+badge[0]+" badge";badgeTarget.appendChild(chip);}}
 const items=(works||[]).filter(item=>item&&item.status==="published");
 const videos=items.filter(item=>String(item.media_type||"").toLowerCase().includes("video")&&item.media_url);
 $("#public-creator-video-count").textContent=String(items.length);
 const followers=$("#public-creator-followers");if(followers)followers.dataset.total=followers.textContent;
 const grid=$("#public-creator-grid"),empty=$("#public-creator-empty"),spotlight=$("#public-creator-featured");
 if(spotlight){
  const item=items[0];
  if(item){
   let mediaUrl="";try{const parsed=new URL(item.media_url||"",location.href);if(parsed.protocol==="https:"||parsed.origin===location.origin)mediaUrl=parsed.href}catch{}
   const type=String(item.media_type||"").toLowerCase();
   const title=escaped(item.title||(type.includes("video")?"Creator video":"Creator post"));
   const description=escaped(item.description||"A little world of creativity, shared with the Nation.");
   let visual='<div class="public-creator-featured-art" aria-hidden="true"><span>✦</span><b>'+escaped((name.trim()[0]||"T").toUpperCase())+'</b></div>';
   if(mediaUrl&&type.includes("video"))visual='<video controls playsinline preload="metadata" src="'+escaped(mediaUrl)+'"></video>';
   else if(mediaUrl&&type.includes("image"))visual='<img src="'+escaped(mediaUrl)+'" alt="'+title+'" loading="lazy">';
   spotlight.innerHTML='<div class="public-creator-featured-media">'+visual+'</div><div class="public-creator-featured-copy"><span class="public-creator-featured-kicker">✦ FEATURED CREATION · LATEST WORK</span><strong>'+title+'</strong><p>'+description+'</p><small>'+escaped(item.created_at?new Date(item.created_at).toLocaleDateString():"Recently shared")+'</small></div>';
   spotlight.classList.remove("hidden");
  }else{spotlight.innerHTML="";spotlight.classList.add("hidden");}
 }
 empty.classList.toggle("hidden",items.length>0);grid.classList.toggle("hidden",items.length===0);
 grid.innerHTML=items.map(item=>{
  let url="";try{const parsed=new URL(item.media_url||"",location.href);if(parsed.protocol==="https:"||parsed.origin===location.origin)url=parsed.href}catch{}
  const type=String(item.media_type||"").toLowerCase(),title=escaped(item.title||(type.includes("video")?"Creator video":"Creator post"));
  let visual='<div class="public-creator-art"><span>✦</span><b>'+escaped((name.trim()[0]||"T").toUpperCase())+'</b><small>TIKNATION CREATION</small></div>';
  if(url&&type.includes("video"))visual='<video controls playsinline preload="metadata" src="'+escaped(url)+'"></video>';
  else if(url&&type.includes("image"))visual='<img src="'+escaped(url)+'" alt="'+title+'" loading="lazy">';
  const kind=type.includes("video")?"VIDEO":type.includes("image")?"IMAGE":"POST";
  const kindIcon=kind==="VIDEO"?"▶":kind==="IMAGE"?"✿":"✦";
  const cardClass=kind==="VIDEO"?"work-video":kind==="IMAGE"?"work-image":"work-post";
  return '<article class="public-creator-video '+cardClass+'"><div class="public-creator-media">'+visual+'<span class="public-creator-kind">'+kindIcon+' '+kind+'</span></div><div class="public-creator-work-copy"><strong>'+title+'</strong><p>'+escaped(item.description||"")+'</p><small>✧ '+escaped(item.created_at?new Date(item.created_at).toLocaleDateString(): "Recently shared")+'</small></div></article>';
 }).join("");
 $("#public-creator-video-count").parentElement.lastChild.textContent=" CREATIONS";
}
function renderPublicCreatorFollowButton(){
 const button=$("#public-creator-follow");
 if(!button)return;
 const isOwn=!!(currentUser&&currentPublicCreatorId===currentUser.id);
 button.classList.toggle("hidden",isOwn);
 button.disabled=publicCreatorFollowBusy;
 if(!currentUser){button.textContent="Sign in to follow";button.disabled=false;button.classList.add("follow-guest");}
 else{button.textContent=publicCreatorFollowBusy?"Saving…":(publicCreatorFollowing?"Following ✓":"＋ Follow");button.classList.toggle("is-following",publicCreatorFollowing);button.classList.remove("follow-guest");}
 const count=$("#public-creator-followers");
 if(count)count.textContent=String(publicCreatorFollowerCount);
}
async function togglePublicCreatorFollow(){
 if(!currentPublicCreatorId)return;
 if(!currentUser){openAuthDialog();setAuthMode("signin");toast("Sign in to follow creators.");return}
 if(currentPublicCreatorId===currentUser.id)return;
 if(publicCreatorFollowBusy)return;
 publicCreatorFollowBusy=true;renderPublicCreatorFollowButton();
 const result=publicCreatorFollowing
  ?await supabaseClient.from("follows").delete().eq("follower_id",currentUser.id).eq("following_id",currentPublicCreatorId)
  :await supabaseClient.from("follows").insert({follower_id:currentUser.id,following_id:currentPublicCreatorId});
 publicCreatorFollowBusy=false;
 if(result.error){
  renderPublicCreatorFollowButton();
  toast(result.error.code==="23505"?"You're already following this creator.":(result.error.message||"This follow could not be saved."));
  return;
 }
 publicCreatorFollowing=!publicCreatorFollowing;
 publicCreatorFollowerCount=Math.max(0,publicCreatorFollowerCount+(publicCreatorFollowing?1:-1));
 if(publicCreatorFollowing)createInteractionNotification(currentPublicCreatorId,"follow",(currentProfile?.display_name||currentProfile?.username||"Someone")+" started following you.");
 renderPublicCreatorFollowButton();
 toast(publicCreatorFollowing?"You're now following this creator!":"You unfollowed this creator.");
}
async function openPublicCreatorProfile(userId,username){
 if(!supabaseClient||!userId){toast("This creator profile is not available yet.");return}
 const dialog=$("#public-creator-dialog"),status=$("#public-creator-status");
 if(!dialog)return;
 currentPublicCreatorId=userId;publicCreatorFollowing=false;publicCreatorFollowerCount=0;publicCreatorFollowBusy=false;
 $("#public-creator-name").textContent=username||"Creator";
 $("#public-creator-username").textContent="Loading creator profile…";
 $("#public-creator-bio").textContent="";
 $("#public-creator-grid").innerHTML="";
 $("#public-creator-featured").innerHTML="";$("#public-creator-featured").classList.add("hidden");
 $("#public-creator-empty").classList.add("hidden");
 $("#public-creator-video-count").textContent="—";
 $("#public-creator-followers").textContent="—";
 status.textContent="Loading published creations…";
 renderPublicCreatorFollowButton();
 dialog.showModal();
 const requests=[
  supabaseClient.from("profiles").select("id,username,display_name,bio,avatar_url").eq("id",userId).maybeSingle(),
  supabaseClient.from("creator_posts").select("id,created_at,title,description,media_url,media_type,status").eq("user_id",userId).eq("status","published").order("created_at",{ascending:false}).limit(30),
  supabaseClient.from("follows").select("id",{count:"exact",head:true}).eq("following_id",userId),
  supabaseClient.from("public_verified_creators").select("category,verification_type,presence").ilike("username",username||"").maybeSingle()
 ];
 if(currentUser&&currentUser.id!==userId)requests.push(supabaseClient.from("follows").select("id").eq("follower_id",currentUser.id).eq("following_id",userId).maybeSingle());
 const results=await Promise.all(requests);
 const [profileResult,worksResult,followerResult,verificationResult,followingResult]=results;
 if(worksResult.error){status.textContent="This creator’s videos could not be loaded. Please try again later.";return}
 renderPublicCreatorProfile(profileResult.data||{username:username||"creator"},worksResult.data||[],verificationResult?.data||null);
 publicCreatorFollowerCount=followerResult.error?0:(followerResult.count??0);
 publicCreatorFollowing=!!followingResult?.data;
 renderPublicCreatorFollowButton();
 status.textContent=profileResult.error?"Creator details are limited, but published videos are shown below.":(followerResult.error?"Follower count is temporarily unavailable.":"");
}

let achievementFilter="all";
function renderCreatorAchievements(){
 const grid=$("#achievement-grid"),progress=$("#achievement-progress");
 if(!grid||!progress)return;
 const filters=document.querySelectorAll("[data-achievement-filter]");
 filters.forEach(button=>{const active=button.dataset.achievementFilter===achievementFilter;button.classList.toggle("is-active",active);button.setAttribute("aria-pressed",String(active));});
 if(!currentUser){progress.textContent="Sign in to see your milestone progress.";grid.innerHTML="<p class='subcopy'>Your achievements will appear here.</p>";return}
 const earned=new Set(creatorAchievementAwards.map(item=>item.achievement_code));
 const defs=[...creatorAchievementDefinitions].filter(item=>item&&typeof item.code==="string").sort((a,b)=>Number(a.threshold)-Number(b.threshold));
 const featuredKey=currentUser?.id?"tiknation:featured-achievements:"+currentUser.id:"";
 let featuredCodes=[];try{const stored=featuredKey?JSON.parse(localStorage.getItem(featuredKey)||"[]"):[];featuredCodes=Array.isArray(stored)?stored.filter(code=>typeof code==="string"&&earned.has(code)).slice(0,3):[]}catch{}
 const featuredDefs=featuredCodes.map(code=>defs.find(item=>item.code===code)).filter(Boolean);
 const showcase=$("#achievement-showcase");
 if(showcase){
  showcase.innerHTML=featuredDefs.length
   ?"<div class='achievement-showcase-list'>"+featuredDefs.map(item=>"<span class='achievement-showcase-chip'><b>"+escaped(item.icon||"✦")+"</b><span>"+escaped(item.title||"Milestone")+"</span></span>").join("")+"</div><small class='achievement-showcase-note'>Your featured milestones · saved on this device</small>"
   :"<p class='achievement-showcase-empty'>Your profile showcase is waiting for its first milestone. Feature an earned achievement below.</p>";
 }
 const earnedCount=defs.filter(item=>earned.has(item.code)).length;
 const next=defs.find(item=>!earned.has(item.code));
 const published=Math.max(0,Number(creatorPublishedTotal)||0);
 if(next){
  const threshold=Math.max(1,Number(next.threshold)||1),pct=Math.min(100,Math.round(published/threshold*100)),remaining=Math.max(0,threshold-published);
  progress.innerHTML="<div class='achievement-progress-copy'><strong>"+earnedCount+" of "+defs.length+" milestones earned</strong><span>Next up: "+escaped(next.title)+" · "+remaining+" more "+(remaining===1?"creation":"creations")+"</span></div><div class='achievement-track' role='progressbar' aria-label='Progress toward "+escaped(next.title)+"' aria-valuemin='0' aria-valuemax='"+threshold+"' aria-valuenow='"+Math.min(published,threshold)+"'><i style='width:"+pct+"%'></i></div>";
 }else if(defs.length){
  progress.innerHTML="<div class='achievement-progress-copy'><strong>All "+defs.length+" current milestones earned!</strong><span>Your creativity has reached every available publishing milestone.</span></div><div class='achievement-track' role='progressbar' aria-label='All milestones earned' aria-valuemin='0' aria-valuemax='100' aria-valuenow='100'><i style='width:100%'></i></div>";
 }else{
  progress.innerHTML="<div class='achievement-progress-copy'><strong>Milestones are getting ready</strong><span>Achievement definitions are not available right now. Your publishing activity is still safe.</span></div>";
 }
 const visible=defs.filter(item=>achievementFilter==="all"||(achievementFilter==="earned"?earned.has(item.code):!earned.has(item.code)));
 grid.innerHTML=visible.map(item=>{
  const isEarned=earned.has(item.code),threshold=Math.max(1,Number(item.threshold)||1),pct=Math.min(100,Math.round(published/threshold*100));
  const icon=escaped(item.icon||"✦"),title=escaped(item.title||"Creator milestone"),description=escaped(item.description||"Keep creating to reach this milestone.");
  const isFeatured=featuredCodes.includes(item.code),featureButton=isEarned?"<button type='button' class='achievement-feature-button "+(isFeatured?"is-featured":"")+"' data-feature-achievement='"+escaped(item.code)+"' aria-pressed='"+String(isFeatured)+"'>"+(isFeatured?"★ Featured · Remove":"☆ Feature on profile")+"</button>":"";
  return "<article class='achievement-card "+(isEarned?"is-earned":"is-locked")+"'><span class='achievement-icon' aria-hidden='true'>"+icon+"</span><div class='achievement-card-copy'><strong>"+title+"</strong><small>"+description+"</small></div><b class='achievement-status'>"+(isEarned?"✓ EARNED":pct+"%")+"</b>"+featureButton+(!isEarned?"<div class='achievement-mini-track' role='progressbar' aria-label='Progress toward "+title+"' aria-valuemin='0' aria-valuemax='"+threshold+"' aria-valuenow='"+Math.min(published,threshold)+"'><i style='width:"+pct+"%'></i></div>":"")+"</article>";
 }).join("")||(achievementFilter==="earned"?"<p class='subcopy'>Your next achievement is waiting. Keep creating!</p>":"<p class='subcopy'>You've unlocked every milestone currently available. ✨</p>");
}
document.addEventListener("click",event=>{
 const button=event.target.closest("[data-feature-achievement]");
 if(!button||!currentUser)return;
 const code=button.dataset.featureAchievement;
 const key="tiknation:featured-achievements:"+currentUser.id;
 const earned=new Set(creatorAchievementAwards.map(item=>item.achievement_code));
 if(!earned.has(code))return;
 let codes=[];try{const stored=JSON.parse(localStorage.getItem(key)||"[]");codes=Array.isArray(stored)?stored.filter(value=>typeof value==="string"&&earned.has(value)).slice(0,3):[]}catch{}
 const index=codes.indexOf(code);
 if(index>=0)codes.splice(index,1);
 else if(codes.length>=3){toast("Your profile can feature up to three earned milestones.");return}
 else codes.push(code);
 try{localStorage.setItem(key,JSON.stringify(codes));renderCreatorAchievements();toast(index>=0?"Milestone removed from your showcase.":"Milestone featured on your profile!")}catch{toast("TikNation could not save your showcase on this device.")}
});
document.addEventListener("click",event=>{
 const button=event.target.closest("[data-achievement-filter]");
 if(!button)return;
 achievementFilter=["all","earned","locked"].includes(button.dataset.achievementFilter)?button.dataset.achievementFilter:"all";
 renderCreatorAchievements();
});
const MAX_PINNED_CREATIONS=3;
function pinnedCreationStorageKey(){return currentUser?.id?"tiknation:pinned-creations:"+currentUser.id:"";}
function getPinnedCreationIds(){try{const key=pinnedCreationStorageKey(),ids=key?JSON.parse(localStorage.getItem(key)||"[]"):[];return Array.isArray(ids)?ids.filter(id=>typeof id==="string").slice(0,MAX_PINNED_CREATIONS):[]}catch{return []}}
function togglePinnedCreation(id){
 if(!currentUser||!id)return;const key=pinnedCreationStorageKey();if(!key)return;
 const ids=getPinnedCreationIds(),index=ids.indexOf(id);
 if(index>=0)ids.splice(index,1);else if(ids.length>=MAX_PINNED_CREATIONS){toast("You can pin up to three favorite creations.");return}else ids.unshift(id);
 try{localStorage.setItem(key,JSON.stringify(ids));renderCreatorPortfolio();toast(index>=0?"Favorite unpinned.":"Added to your pinned favorites!")}catch{toast("TikNation could not save favorites on this device.")}
}
document.addEventListener("click",event=>{const button=event.target.closest("[data-pin-creation]");if(!button)return;event.preventDefault();event.stopPropagation();togglePinnedCreation(button.dataset.pinCreation)});
function renderCreatorPortfolio(){
  const grid=$("#portfolio-grid"),empty=$("#portfolio-empty"),count=$("#portfolio-count");
  renderCreatorAchievements();
  if(!grid||!empty)return;
  const own=creatorWorks.filter(item=>item&&item.status!=="draft");
  const latestWork=[...own].sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0))[0];
  const pinnedIds=getPinnedCreationIds();
  own.sort((a,b)=>Number(pinnedIds.includes(b.id))-Number(pinnedIds.includes(a.id))||new Date(b.created_at||0)-new Date(a.created_at||0));
  if(count)count.textContent=creatorPublishedTotal+" "+(creatorPublishedTotal===1?"CREATION":"CREATIONS");
  const published=$("#creator-dashboard-published"),recent=$("#creator-dashboard-recent"),mix=$("#creator-dashboard-mix"),latest=$("#creator-dashboard-latest");
  const followers=$("#creator-dashboard-followers"),likes=$("#creator-dashboard-likes"),views=$("#creator-dashboard-views");
  const profileCreations=$("#profile-stat-creations"),profileFollowers=$("#profile-stat-followers"),profileFollowing=$("#profile-stat-following"),profileCoins=$("#profile-stat-coins");
  if(profileCreations)profileCreations.textContent=currentUser?(creatorPortfolioError?"Unavailable":String(creatorPublishedTotal)):"—";
  if(profileFollowers)profileFollowers.textContent=currentUser?(creatorFollowerUnavailable?"Unavailable":String(creatorFollowerTotal)):"—";
  if(profileFollowing)profileFollowing.textContent=currentUser?(creatorFollowingUnavailable?"Unavailable":String(creatorFollowingTotal)):"—";
  if(profileCoins)profileCoins.textContent="Not available";
  if(followers)followers.textContent=currentUser?(creatorFollowerUnavailable?"Unavailable":String(creatorFollowerTotal)):"—";
  if(likes)likes.textContent=currentUser?(creatorLikesUnavailable?"Unavailable":String(creatorLikeTotal)):"—";
  if(views)views.textContent="Not tracked";

  if(published)published.textContent=currentUser?(creatorPortfolioError?"Unavailable":String(creatorPublishedTotal)):"—";
  if(recent)recent.textContent=currentUser?(creatorPortfolioError?"Unavailable":String(own.length)):"—";
  if(mix){const videos=own.filter(x=>String(x.media_type||"").toLowerCase().includes("video")).length;const images=own.filter(x=>String(x.media_type||"").toLowerCase().includes("image")).length;mix.textContent=currentUser?(creatorPortfolioError?"Unavailable":videos+" · "+images+" · "+Math.max(0,own.length-videos-images)):"—";}
  if(latest){const item=latestWork;latest.textContent=!currentUser?"Sign in to view your publishing activity.":creatorPortfolioError|| (item?"Latest: "+(item.title||"Untitled creation")+" · "+(item.created_at?new Date(item.created_at).toLocaleDateString():"Recently published"):"No published creations yet. Your first post will appear here.");}

  const spotlight=$("#featured-creation");
  if(spotlight){
    const item=own.find(work=>pinnedIds.includes(work.id))||own[0];
    if(item&&!creatorPortfolioError){
      const title=escaped(item.title||"Untitled creation");
      const caption=escaped(item.description||item.title||"A new creation from this creator.");
      const type=String(item.media_type||"").toLowerCase();
      let media="";
      try{const u=new URL(item.media_url||"",location.href);if(u.protocol==="https:"||u.origin===location.origin)media=u.href}catch{}
      let visual='<div class="featured-creation-art" aria-hidden="true"><span>✦</span><b>'+escaped((currentProfile?.display_name||currentProfile?.username||"T")[0].toUpperCase())+'</b><small>MADE IN TIKNATION</small></div>';
      if(media&&type.includes("video"))visual='<video class="featured-creation-media" controls playsinline preload="metadata" src="'+escaped(media)+'"></video>';
      else if(media&&type.includes("image"))visual='<img class="featured-creation-media" src="'+escaped(media)+'" alt="'+title+'" loading="lazy">';
      const kind=type.includes("video")?"VIDEO":type.includes("image")?"IMAGE":"POST";
      const isPinned=pinnedIds.includes(item.id);
      spotlight.innerHTML='<div class="featured-creation-visual">'+visual+'</div><div class="featured-creation-copy"><span class="featured-creation-kicker">✦ '+(isPinned?"PINNED FAVORITE":"AUTO-FEATURED · LATEST PUBLISHED WORK")+'</span><span class="featured-creation-type">'+kind+'</span><h4>'+title+'</h4><p>'+caption+'</p><small>'+(isPinned?"One of your profile favorites.":"Your newest published creation is highlighted here automatically.")+'</small><button type="button" class="creation-pin-button '+(isPinned?"is-pinned":"")+'" data-pin-creation="'+escaped(item.id)+'" aria-pressed="'+(isPinned?"true":"false")+'">'+(isPinned?"★ Unpin favorite":"☆ Pin to favorites")+'</button></div>';
      spotlight.classList.remove("hidden");
    }else{spotlight.innerHTML="";spotlight.classList.add("hidden");}
  }
  empty.classList.toggle("hidden",own.length>0||Boolean(creatorPortfolioError));grid.classList.toggle("hidden",own.length===0);
  grid.innerHTML=own.map(item=>{
    const title=escaped(item.title||"Untitled creation"),caption=escaped(item.description||item.title||"Shared a new creation.");
    let media="";try{const u=new URL(item.media_url||"",location.href);if(u.protocol==="https:"||u.origin===location.origin)media=u.href}catch{}
    const video=media&&String(item.media_type||"").toLowerCase().includes("video");
    let visual="<div class=\"portfolio-art\"><span>✦</span><b>"+escaped((currentProfile?.display_name||currentProfile?.username||"T")[0].toUpperCase())+"</b><small>TIKNATION CREATION</small></div>";
    if(media&&video)visual="<video class=\"portfolio-media\" controls playsinline preload=\"metadata\" src=\""+escaped(media)+"\"></video>";
    else if(media)visual="<img class=\"portfolio-media\" src=\""+escaped(media)+"\" alt=\""+title+"\" loading=\"lazy\">";
    const date=item.created_at?new Date(item.created_at).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):"Recently shared";
    const isPinned=pinnedIds.includes(item.id);
    return "<article class=\\\"portfolio-work-card "+(isPinned?"is-pinned-work":"")+"\\\"><div class=\\\"portfolio-work-visual\\\">"+visual+"</div><div class=\\\"portfolio-work-copy\\\"><span class=\\\"portfolio-work-type\\\">"+(video?"VIDEO":media?"IMAGE":"POST")+"</span><h4>"+title+"</h4><p>"+caption+"</p><small>"+escaped(date)+"</small><button type=\\\"button\\\" class=\\\"creation-pin-button "+(isPinned?"is-pinned":"")+"\\\" data-pin-creation=\\\""+escaped(item.id)+"\\\" aria-pressed=\\\""+(isPinned?"true":"false")+"\\\">"+(isPinned?"★ Unpin favorite":"☆ Pin to favorites")+"</button></div></article>";
  }).join("");
}
async function loadCreatorPortfolio(){
  if(!supabaseClient||!currentUser){creatorWorks=[];creatorPublishedTotal=0;creatorFollowerTotal=0;creatorFollowingTotal=0;creatorLikeTotal=0;creatorAchievementDefinitions=[];creatorAchievementAwards=[];creatorPortfolioError="";creatorFollowerUnavailable=creatorFollowingUnavailable=creatorLikesUnavailable=false;renderCreatorPortfolio();return}
  const requestedUserId = currentUser.id;
  const result=await supabaseClient.from("creator_posts").select("id,created_at,user_id,username,title,description,media_url,media_type,status",{count:"exact"}).eq("user_id",requestedUserId).eq("status","published").order("created_at",{ascending:false}).limit(30);
  if(currentUser?.id!==requestedUserId)return;
  if(result.error){creatorWorks=[];creatorPublishedTotal=0;creatorFollowerTotal=0;creatorFollowingTotal=0;creatorLikeTotal=0;creatorPortfolioError="Your publishing activity could not be loaded. Check your connection and try again.";creatorFollowerUnavailable=creatorFollowingUnavailable=creatorLikesUnavailable=true;console.warn("Creator portfolio could not load:",result.error.message);renderCreatorPortfolio();return}
  creatorPortfolioError="";
  creatorWorks=result.data||[];creatorPublishedTotal=result.count??creatorWorks.length;
  const postIds=creatorWorks.map(item=>item.id).filter(Boolean);
  const [followerResult,followingResult,likeResult,definitionsResult,awardsResult]=await Promise.all([
    supabaseClient.from("follows").select("id",{count:"exact",head:true}).eq("following_id",requestedUserId),
    supabaseClient.from("follows").select("id",{count:"exact",head:true}).eq("follower_id",requestedUserId),
    postIds.length?supabaseClient.from("post_likes").select("id",{count:"exact",head:true}).in("post_id",postIds):Promise.resolve({count:0,error:null}),
    supabaseClient.from("creator_achievement_definitions").select("code,title,description,icon,threshold").order("threshold",{ascending:true}),
    supabaseClient.from("creator_achievement_awards").select("achievement_code").eq("user_id",requestedUserId)
  ]);
  if(currentUser?.id!==requestedUserId)return;
  creatorFollowerUnavailable=Boolean(followerResult.error);
  creatorFollowingUnavailable=Boolean(followingResult.error);
  creatorLikesUnavailable=Boolean(likeResult.error);
  creatorFollowerTotal=followerResult.error?0:(followerResult.count??0);
  creatorFollowingTotal=followingResult.error?0:(followingResult.count??0);
  creatorLikeTotal=likeResult.error?0:(likeResult.count??0);
  creatorAchievementDefinitions=definitionsResult.error?[]:(definitionsResult.data||[]);
  creatorAchievementAwards=awardsResult.error?[]:(awardsResult.data||[]);
  renderCreatorPortfolio();
}

function renderLive(){
 const home=$("#home-live"),grid=$("#live-grid");
 const homeEmpty='<div class="feed-empty" style="width:100%;min-width:100%;min-height:140px"><span>◉</span><strong>No live broadcasts right now.</strong><p>We’ll show real creator broadcasts here when streaming is ready.</p></div>';
 const pageEmpty='<div class="feed-empty"><span>◉</span><strong>Live Worlds are getting ready.</strong><p>There are no active broadcasts. We’re finishing the real streaming experience before listing live rooms or viewer counts.</p></div>';
 if(home)home.innerHTML=homeEmpty;
 if(grid)grid.innerHTML=pageEmpty;
}
function renderCommunities(){
 const list=$("#community-list");
 if(!list)return;
 const visibleGroups=communityGroups.filter(group=>group.visibility==="public"||communityMemberships.has(group.id));
 if(!visibleGroups.length){list.innerHTML='<p class="subcopy">No public communities are available right now. Please check back soon.</p>';return}
 list.innerHTML=visibleGroups.map(group=>{
  const style=communityStyles[group.category]||communityStyles.general;
  const joined=communityMemberships.has(group.id);
  const privateGroup=group.visibility!=="public";
  const label=privateGroup?"Invite only":(joined?"Joined ✓":"Join +");
  return `<article class="community-item"><div class="community-icon" style="background:${style.color}">${style.icon}</div><div class="community-info"><strong>${escaped(group.name)}</strong><p>${escaped(group.description||"A place to connect and create together.")}</p><small>${privateGroup?"Private community":"Public community"}</small></div><button class="join-button" data-community-action="${joined?"leave":"join"}" data-group-id="${escaped(group.id)}" ${privateGroup?"disabled":""}>${label}</button></article>`;
 }).join("");
}
async function loadCommunities(){
 if(!supabaseClient)return;
 const groupsResult=await supabaseClient.from("tiknation_community_groups").select("id,name,description,category,visibility,status").eq("status","active").order("name");
 if(groupsResult.error){console.warn("Communities could not load:",groupsResult.error.message);$("#community-list").innerHTML='<p class="subcopy">Communities could not load. Please refresh and try again.</p>';return}
 communityGroups=groupsResult.data||[];
 communityMemberships.clear();
 if(currentUser){
  const membersResult=await supabaseClient.from("tiknation_group_members").select("group_id,status").eq("user_id",currentUser.id).eq("status","active");
  if(membersResult.error)console.warn("Your community memberships could not load:",membersResult.error.message);
  else (membersResult.data||[]).forEach(row=>communityMemberships.add(row.group_id));
 }
 renderCommunities();
}
function toast(message){const t=$("#toast");t.textContent=message;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),2400)}
async function loadVerificationPanel(){
  const status=$("#verification-application-status"),form=$("#verification-application-form"),submit=$("#verification-submit");if(!status||!form)return;
  if(!currentUser||!supabaseClient){status.textContent="Sign in to apply and check your application.";form.classList.add("verification-disabled");submit.disabled=true;return}
  form.classList.remove("verification-disabled");submit.disabled=false;status.textContent="Checking your latest application…";
  const result=await supabaseClient.from("verification_applications").select("id,status,category,reviewer_note,created_at").eq("user_id",currentUser.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(result.error){status.textContent="Your application status could not be loaded. Please try again later.";return}
  const row=result.data;if(!row){status.textContent="No application yet. Choose a badge below when you're ready.";return}
  const names={pending:"Under review",verified:"Approved",approved:"Approved",rejected:"Not approved"};
  status.innerHTML="<strong>Latest application: "+(names[row.status]||"Received")+"</strong><span>"+String(row.category||"").replaceAll("_"," ")+"</span>"+(row.reviewer_note?"<p>"+escaped(row.reviewer_note)+"</p>":"")+(row.status==="rejected"?"<small>You may reapply after addressing the review feedback.</small>":"");
  if(row.status==="pending"){submit.disabled=true;submit.textContent="Application under review"}else{submit.disabled=false;submit.textContent="Submit a new application ↗"}
}

/* TikNation Safety Academy — defensive learning and device-local lesson progress. */
const academyLessons=["hacker-types","passwords","mfa","phishing","updates","privacy","backups","recovery"];
const academyStorageKey="tiknation:safety-academy:completed:v1";
function getAcademyCompleted(){try{const value=JSON.parse(localStorage.getItem(academyStorageKey)||"[]");return Array.isArray(value)?value.filter(id=>academyLessons.includes(id)):[]}catch{return []}}
function renderSafetyAcademyProgress(){
 const completed=getAcademyCompleted(),count=$("#academy-progress-count"),bar=$("#academy-progress-bar"),fill=$("#academy-progress-fill"),note=$("#academy-progress-note");
 if(count)count.textContent=completed.length+" / "+academyLessons.length+" lessons";
 if(bar)bar.setAttribute("aria-valuenow",String(completed.length));
 if(fill)fill.style.width=(completed.length/academyLessons.length*100)+"%";
 if(note)note.textContent=completed.length===academyLessons.length?"You completed this learning path! Your progress is saved only in this browser.":"Your lesson progress is saved only in this browser on this device.";
 renderSafetyCertificate();
}
const academyChallengeStorageKey="tiknation:safety-academy:challenge:v1";
function getAcademyChallengeRecord(){
 try{const value=JSON.parse(localStorage.getItem(academyChallengeStorageKey)||"null");return value&&value.passed===true&&Number(value.score)>=4?value:null}catch{return null}
}
function renderSafetyCertificate(){
 const panel=$("#academy-certificate"),locked=$("#academy-certificate-lock"),earned=$("#academy-certificate-earned");
 if(!panel||!locked||!earned)return;
 const completed=getAcademyCompleted(),record=getAcademyChallengeRecord(),eligible=completed.length===academyLessons.length&&!!record;
 const lessonStatus=$("#academy-certificate-lessons"),challengeStatus=$("#academy-certificate-challenge");
 if(lessonStatus)lessonStatus.textContent=(completed.length===academyLessons.length?"✓ ":"○ ")+completed.length+" / "+academyLessons.length+" lessons complete";
 if(challengeStatus)challengeStatus.textContent=(record?"✓ ":"○ ")+"Challenge pass: "+(record?record.score+" / 5":"4 / 5 needed");
 locked.classList.toggle("hidden",eligible);earned.classList.toggle("hidden",!eligible);
 if(eligible){
  const date=$("#academy-certificate-date"),stamp=Number(record.completedAt);
  if(date)date.textContent=Number.isFinite(stamp)&&stamp>0?new Date(stamp).toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"}):"Date unavailable";
 }
}
function saveAcademyChallengePass(score,total){
 if(score<4||total!==5)return;
 const existing=getAcademyChallengeRecord();
 if(existing&&Number(existing.score)>=score)return;
 try{localStorage.setItem(academyChallengeStorageKey,JSON.stringify({passed:true,score,total,completedAt:Date.now()}));}
 catch{toast("Your challenge result could not be saved on this device.");}
}
function markAcademyLesson(id){if(!academyLessons.includes(id))return;const done=getAcademyCompleted();if(done.includes(id))return;try{localStorage.setItem(academyStorageKey,JSON.stringify([...done,id]));renderSafetyAcademyProgress()}catch{toast("Progress could not be saved on this device.")}}
const safetyQuiz=[
 {q:"A message says your account will be deleted unless you sign in using its link. What should you do?",a:["Click quickly so you do not lose access.","Do not use the link. Open the official app or website yourself to check.","Reply with your password and ask if it is real."],correct:1,why:"Unexpected urgency is a common phishing trick. Go to the service independently using its official app, bookmark, or typed address."},
 {q:"Which password habit is safest?",a:["Reuse one strong password everywhere.","Use a unique, long password for every account.","Use your birthday with an exclamation mark."],correct:1,why:"A unique password limits the damage if one service is breached. A password manager can help create and store strong passwords."},
 {q:"What does multifactor authentication (MFA) add?",a:["Another proof of identity beyond your password.","A public profile badge.","A guarantee that scams cannot happen."],correct:0,why:"MFA adds another verification step. It improves protection, but you should still reject unexpected sign-in prompts and never share codes."},
 {q:"A stranger asks you to read them a one-time sign-in code. What do you do?",a:["Share it if they know your username.","Send a screenshot instead.","Never share it; end the conversation and report suspicious contact."],correct:2,why:"One-time codes can let someone take over your account. Real support staff should not ask you to tell them your sign-in code."},
 {q:"A pop-up says your device is infected and gives a phone number. What is safest?",a:["Call the number immediately.","Close the pop-up and use trusted security tools or official support.","Install the app it recommends."],correct:1,why:"Scareware pop-ups can impersonate support. Do not call numbers or install tools shown in unexpected warnings."},
 {q:"You discover an account you use may have been accessed by someone else. What is a good first step?",a:["Use the official service recovery page from a trusted device and secure the account.","Post your password publicly so friends can help.","Delete all your evidence immediately."],correct:0,why:"Use the real service—not a link from a message. Change exposed passwords, review sessions and recovery details, and enable MFA."}
];
let safetyQuizIndex=0,safetyQuizScore=0,safetyQuizAnswered=false;
function resetSafetyQuiz(){safetyQuizIndex=0;safetyQuizScore=0;safetyQuizAnswered=false;$("#academy-quiz")?.classList.remove("hidden");$("#academy-quiz-result")?.classList.add("hidden");renderSafetyQuizQuestion()}
function renderSafetyQuizQuestion(){
 const item=safetyQuiz[safetyQuizIndex];if(!item)return;
 $("#academy-quiz-count").textContent="QUESTION "+(safetyQuizIndex+1)+" OF "+safetyQuiz.length;
 $("#academy-question").textContent=item.q;$("#academy-feedback").textContent="";$("#academy-feedback").className="academy-feedback";
 $("#academy-next").classList.add("hidden");safetyQuizAnswered=false;
 $("#academy-answers").innerHTML=item.a.map((answer,index)=>"<button type='button' data-academy-answer='"+index+"'>"+escaped(answer)+"</button>").join("");
}
function answerSafetyQuiz(index){
 if(safetyQuizAnswered)return;const item=safetyQuiz[safetyQuizIndex];if(!item||index<0||index>=item.a.length)return;
 safetyQuizAnswered=true;const correct=index===item.correct;if(correct)safetyQuizScore++;
 $$("#academy-answers [data-academy-answer]").forEach((button,i)=>{button.disabled=true;if(i===item.correct)button.classList.add("is-correct");else if(i===index)button.classList.add("is-wrong")});
 const feedback=$("#academy-feedback");feedback.textContent=(correct?"✓ Correct! ":"Not quite. ")+item.why;feedback.classList.add(correct?"feedback-correct":"feedback-wrong");
 const next=$("#academy-next");next.textContent=safetyQuizIndex===safetyQuiz.length-1?"See my results ↗":"Next question ↗";next.classList.remove("hidden");
}
function finishSafetyQuiz(){
 $("#academy-quiz").classList.add("hidden");const result=$("#academy-quiz-result");result.classList.remove("hidden");
 const percent=Math.round(safetyQuizScore/safetyQuiz.length*100);
 result.innerHTML="<span class='academy-result-star'>"+(percent>=80?"🌟":"✦")+"</span><h3>You scored "+safetyQuizScore+" out of "+safetyQuiz.length+"</h3><p>"+(percent===100?"Brilliant work! You spotted every safe choice.":percent>=67?"Nice work. Review any explanations you want to strengthen.":"Good start. Read the explanations, then give it another try.")+"</p><button type='button' id='academy-quiz-retry'>Try again ↻</button>";
}

/* Fictional, defensive-only scam recognition simulator. */
const safetyChallenges=[
 {type:"DELIVERY MESSAGE",sender:"Parcel Update",detail:"Text message · fictional example",copy:"Your delivery is on hold. Pay a $1.75 redelivery fee in the next 30 minutes using this link.",answers:["Pay the small fee so the parcel arrives.","Open the carrier’s official app or type its known website address to check tracking.","Reply with your full name and address to confirm."],correct:1,flags:["Unexpected fee request and a payment link.","Artificial urgency: a 30-minute deadline.","No independently verified tracking details."],explain:"Do not use the message link. Check tracking through the carrier’s official app or a website address you already trust. Unexpected small fees can be used to steal payment details."},
 {type:"GIVEAWAY ALERT",sender:"Creator Prize Desk",detail:"Direct message · fictional example",copy:"CONGRATS!!! You won a new phone. Send the one-time code we just texted you to verify your prize.",answers:["Send the code; the prize sounds exciting.","Ask for the prize to be shipped to your home.","Never share the code. Check any promotion through the creator’s verified official account."],correct:2,flags:["You did not enter or verify a real contest.","A one-time sign-in code is being requested.","Excitement and urgency pressure you to act."],explain:"A one-time code is for your account sign-in—not for claiming a prize. Never share it. Verify giveaways from the creator’s genuine, independently located account."},
 {type:"FAKE SUPPORT",sender:"TikNation Help Team",detail:"Direct message · fictional example",copy:"We detected suspicious activity. Send your password and login code here so our agent can secure your profile.",answers:["Send the details because it says support.","Stop replying. Never share passwords or codes; contact support using the app’s official help route.","Send only the code, not the password."],correct:1,flags:["Support is asking for a password and sign-in code.","The message pushes you to handle account security in a DM.","The sender’s identity is not independently verified."],explain:"Legitimate support should not ask you to reveal your password or one-time sign-in code. Stop the conversation and open support from inside the official app or website."},
 {type:"JOB OFFER",sender:"Remote Hiring Team",detail:"Email · fictional example",copy:"You are hired today! Buy a starter kit with gift cards and send us the codes. No interview needed.",answers:["Buy the gift cards so you do not lose the job.","Send your ID first to reserve the position.","Do not pay. Verify the company and job using independently found official contact details."],correct:2,flags:["Upfront payment demanded in gift cards.","No interview or normal hiring process.","Pressure to act before verifying the employer."],explain:"Gift-card payments are a major scam warning sign. Real employers do not require you to pay them in gift cards to get hired. Verify the company independently and do not send money or sensitive documents."},
 {type:"ACCOUNT SECURITY",sender:"Account Notice",detail:"Browser pop-up · fictional example",copy:"Your account will be permanently locked. Scan this QR code on your phone and sign in immediately to keep access.",answers:["Scan it and sign in before the timer ends.","Close the pop-up. Open the service’s official app or type its known address yourself to check account alerts.","Share the QR code with a friend to see if it works."],correct:1,flags:["Unexpected QR code leading to an unknown destination.","Threat of account loss and a countdown.","The alert appears in a pop-up, not a verified account channel."],explain:"QR codes can hide the destination just like shortened links. Do not scan unexpected sign-in codes. Check account alerts directly in the official app or website."}
];
let challengeIndex=0,challengeScore=0,challengeAnswered=false;
function renderSafetyChallenge(){
 const item=safetyChallenges[challengeIndex];if(!item)return;
 $("#academy-challenge-type").textContent=item.type;$("#academy-challenge-progress").textContent="SCENARIO "+(challengeIndex+1)+" OF "+safetyChallenges.length;
 $("#academy-sim-sender").textContent=item.sender;$("#academy-sim-detail").textContent=item.detail;$("#academy-sim-copy").textContent=item.copy;
 $("#academy-challenge-prompt").textContent="What is the safest response?";
 $("#academy-challenge-answers").innerHTML=item.answers.map((answer,index)=>"<button type='button' data-challenge-answer='"+index+"'>"+escaped(answer)+"</button>").join("");
 $("#academy-red-flags").classList.add("hidden");$("#academy-red-flag-list").innerHTML="";
 $("#academy-challenge-feedback").textContent="";$("#academy-challenge-feedback").className="academy-challenge-feedback";
 $("#academy-challenge-next").classList.add("hidden");challengeAnswered=false;
}
function answerSafetyChallenge(index){
 if(challengeAnswered)return;const item=safetyChallenges[challengeIndex];if(!item||index<0||index>=item.answers.length)return;
 challengeAnswered=true;const correct=index===item.correct;if(correct)challengeScore++;
 $$("#academy-challenge-answers [data-challenge-answer]").forEach((button,i)=>{button.disabled=true;if(i===item.correct)button.classList.add("is-correct");else if(i===index)button.classList.add("is-wrong")});
 $("#academy-red-flag-list").innerHTML=item.flags.map(flag=>"<li>"+escaped(flag)+"</li>").join("");$("#academy-red-flags").classList.remove("hidden");
 const feedback=$("#academy-challenge-feedback");feedback.textContent=(correct?"✓ Great catch! ":"Good learning moment. ")+item.explain;feedback.classList.add(correct?"feedback-correct":"feedback-wrong");
 const next=$("#academy-challenge-next");next.textContent=challengeIndex===safetyChallenges.length-1?"See challenge results ↗":"Next scenario ↗";next.classList.remove("hidden");
}
function finishSafetyChallenge(){
 $("#academy-challenge-card").classList.add("hidden");const result=$("#academy-challenge-result");result.classList.remove("hidden");
 const percent=Math.round(challengeScore/safetyChallenges.length*100);
 saveAcademyChallengePass(challengeScore,safetyChallenges.length);
 result.innerHTML="<span class='academy-result-star'>"+(percent>=80?"🏆":"🛡️")+"</span><h3>"+challengeScore+" / "+safetyChallenges.length+" scenarios spotted</h3><p>"+(percent===100?"Perfect detection! You noticed every warning sign.":percent>=80?"You passed! You spotted enough warning signs to unlock the learning award once all lessons are complete.":percent>=60?"Nice work. Keep pausing, checking, and verifying.":"Every scenario is practice. Review the clues and try again—you are building good instincts.")+"</p><button type='button' id='academy-challenge-retry'>Play again ↻</button>";
 renderSafetyCertificate();
}
function resetSafetyChallenge(){challengeIndex=0;challengeScore=0;challengeAnswered=false;$("#academy-challenge-card")?.classList.remove("hidden");$("#academy-challenge-result")?.classList.add("hidden");renderSafetyChallenge()}

function initSafetyAcademy(){
 renderSafetyAcademyProgress();resetSafetyQuiz();resetSafetyChallenge();
 document.addEventListener("click",event=>{
  const challengeAnswer=event.target.closest("[data-challenge-answer]");if(challengeAnswer){answerSafetyChallenge(Number(challengeAnswer.dataset.challengeAnswer));return}
  if(event.target.closest("#academy-challenge-next")){if(challengeIndex===safetyChallenges.length-1)finishSafetyChallenge();else{challengeIndex++;renderSafetyChallenge()}return}
  if(event.target.closest("#academy-challenge-retry")){resetSafetyChallenge();return}
  if(event.target.closest("#academy-certificate-print")){
   document.body.classList.add("safety-certificate-print");
   window.addEventListener("afterprint",()=>document.body.classList.remove("safety-certificate-print"),{once:true});
   window.print();return;
  }
  const answer=event.target.closest("[data-academy-answer]");if(answer){answerSafetyQuiz(Number(answer.dataset.academyAnswer));return}
  if(event.target.closest("#academy-next")){if(safetyQuizIndex===safetyQuiz.length-1)finishSafetyQuiz();else{safetyQuizIndex++;renderSafetyQuizQuestion()}return}
  if(event.target.closest("#academy-quiz-retry")){resetSafetyQuiz();return}
  const lesson=event.target.closest("[data-academy-lesson]");if(lesson){markAcademyLesson(lesson.dataset.academyLesson)}
 });
}

initSafetyAcademy();



function go(page){const target=document.getElementById(`page-${page}`);if(!target)return;document.body.dataset.currentPage=page;$$(".page").forEach(p=>p.classList.toggle("active",p===target));$$("[data-page]").forEach(button=>{const active=button.dataset.page===page;button.classList.toggle("active",active);if(active)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current")});$("#main-content")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});if(page==="safety-academy"){renderSafetyAcademyProgress();resetSafetyQuiz();resetSafetyChallenge()}if(page==="dreamboard"){loadDreamboard()}if(page==="profile"){loadCreatorPortfolio()}if(page==="discover"){recordAdventureEvent("discover") }if(page==="creator-network"){loadCreatorNetwork()}if(page==="settings"){loadVerificationPanel();window.TikNationVerificationAcademyRefresh?.();window.TikNationFounderLockRoomRefresh?.()}}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
document.addEventListener("click",event=>{
 const enter=event.target.closest?.("#after-dark-enter");
 if(enter){window.tikNationAfterDarkEnter?.();return}
 const vibe=event.target.closest?.("[data-vip-vibe]");
 if(vibe){const room=document.querySelector("#after-dark-room");if(room){room.dataset.vibe=vibe.dataset.vipVibe;if(typeof window.setVipAfterDarkVibe==="function")window.setVipAfterDarkVibe(vibe.dataset.vipVibe);const labels={velvet:"Velvet atmosphere selected — warm rose and violet club lighting.",neon:"Neon atmosphere selected — electric cyan, blue and magenta lighting.",starlight:"Starlight atmosphere selected — cool blue and lavender lighting."};const status=document.querySelector("#after-dark-status");if(status)status.textContent=labels[vibe.dataset.vipVibe]||"Atmosphere selected.";document.querySelectorAll("[data-vip-vibe]").forEach(button=>button.setAttribute("aria-pressed",String(button===vibe)));}return}
});

document.addEventListener("click",event=>{
 const view=event.target.closest("[data-venue-view]");
 if(view){
  const backstage=view.dataset.venueView==="backstage";
  document.querySelector("#venue-stage-detail")?.classList.toggle("hidden",backstage);
  document.querySelector("#venue-backstage-detail")?.classList.toggle("hidden",!backstage);
  document.querySelectorAll("[data-venue-view]").forEach(button=>{const active=button===view;button.classList.toggle("is-active",active);button.setAttribute("aria-pressed",String(active))});
  return;
 }
 const show=event.target.closest("[data-show-type]");
 if(show){
  const labels={concert:"Concert selected — plan a featured artist, guest performers and audience.",talent:"Talent show selected — plan contestants, judges and audience voting.",dance:"Dance party selected — plan a DJ, dance floor and group sessions.",game:"Game show selected — plan hosts, teams, rounds and audience play."};
  const status=document.querySelector("#show-selection-status");if(status)status.textContent=labels[show.dataset.showType]||"Show format selected.";
  document.querySelectorAll("[data-show-type]").forEach(button=>button.classList.toggle("selected",button===show));
 }
});

document.addEventListener("click",event=>{const trigger=event.target.closest?.("[data-go]");if(!trigger)return;event.preventDefault();go(trigger.dataset.go)});
document.addEventListener("click",event=>{const portal=event.target.closest?.("[data-enter-world]");if(!portal)return;const target=document.querySelector(`[data-discover-category="${portal.dataset.enterWorld}"]`);if(!target)return;go("discover");target.click();$("#discover-query").value="";discoverQuery="";renderDiscoverFeed();});
$("#profile-open").addEventListener("click",()=>go("profile"));
$("#creator-dashboard-refresh")?.addEventListener("click",()=>loadCreatorPortfolio());
$("#search-toggle").addEventListener("click",()=>{$("#search-panel").classList.toggle("hidden");$("#search-input").focus()});
$("#search-close").addEventListener("click",()=>$("#search-panel").classList.add("hidden"));
$("#search-input").addEventListener("input",e=>{discoverQuery=e.target.value;$("#discover-query").value=discoverQuery;renderDiscoverFeed();go("discover")});
$("#discover-query").addEventListener("input",e=>{discoverQuery=e.target.value;renderDiscoverFeed()});
$$(".discover-categories [data-discover-category]").forEach(button=>button.addEventListener("click",()=>{discoverCategory=button.dataset.discoverCategory;$$(".discover-categories [data-discover-category]").forEach(item=>{const active=item===button;item.classList.toggle("selected",active);item.setAttribute("aria-pressed",String(active))});renderDiscoverFeed()}));
$("#discover-surprise")?.addEventListener("click",()=>{
 const choices=[...$$(".discover-categories [data-discover-category]")];
 const alternatives=choices.filter(item=>item.dataset.discoverCategory!==discoverCategory);
 const next=alternatives[Math.floor(Math.random()*alternatives.length)];
 if(!next)return;
 discoverCategory=next.dataset.discoverCategory;
 choices.forEach(item=>{const active=item===next;item.classList.toggle("selected",active);item.setAttribute("aria-pressed",String(active))});
 renderDiscoverFeed();
 next.focus({preventScroll:true});
});
$$("[data-discover-sort]").forEach(button=>button.addEventListener("click",()=>{discoverSort=button.dataset.discoverSort;$$("[data-discover-sort]").forEach(item=>{const active=item===button;item.classList.toggle("is-active",active);item.setAttribute("aria-pressed",String(active))});renderDiscoverFeed()}));
$("#discover-feed").addEventListener("click",event=>{if(event.target.closest("#discover-reset")){discoverCategory="all";discoverQuery="";$("#discover-query").value="";$$(".discover-categories [data-discover-category]").forEach(item=>{const active=item.dataset.discoverCategory==="all";item.classList.toggle("selected",active);item.setAttribute("aria-pressed",String(active))});renderDiscoverFeed()}});
const POST_DRAFT_KEY="tiknation-post-draft-v1";
function updatePostComposerPreview(){
 const value=$("#post-text").value;
 $("#char-count").textContent=value.length+" / 500";
 const preview=$("#post-preview-copy");
 if(preview)preview.textContent=value.trim()||"Your words will appear here as you write…";
 $("#post-preview")?.classList.toggle("has-content",Boolean(value.trim()));
}
function readPostDraft(){
 try{const raw=localStorage.getItem(POST_DRAFT_KEY);if(!raw)return null;const draft=JSON.parse(raw);return draft&&typeof draft.text==="string"?draft:null}catch(error){return null}
}
function savePostDraft(){
 const text=$("#post-text").value,category=$("#post-category").value||"general",status=$("#post-draft-status");
 try{
  if(!text.trim()){localStorage.removeItem(POST_DRAFT_KEY);if(status)status.textContent="Drafts stay on this device until you publish or clear them.";return}
  localStorage.setItem(POST_DRAFT_KEY,JSON.stringify({text,category,updatedAt:Date.now()}));
  if(status)status.textContent="Draft saved on this device · "+new Date().toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
 }catch(error){if(status)status.textContent="Couldn't save this draft on this device. Keep this window open."}
}
function clearPostDraft(showMessage=true){
 try{localStorage.removeItem(POST_DRAFT_KEY)}catch(error){}
 $("#post-text").value="";
 $("#post-category").value="general";
 updatePostComposerPreview();
 const status=$("#post-draft-status");
 if(status)status.textContent=showMessage?"Draft cleared from this device.":"Drafts stay on this device until you publish or clear them.";
}

/* TikNation Creator Adventure — real actions, local progress, and cosmetic rewards. */
const TIKNATION_CREATOR_ADVENTURE_V1="tiknation:creator-adventure:v1";
const ADVENTURE_DAILY=[{id:"discover",label:"Wander somewhere new"},{id:"idea",label:"Catch a bright idea"},{id:"post",label:"Share a little creation"}];
const ADVENTURE_REWARDS=["Stardust Starter","Wonder Wanderer","Creative Comet","Nation Dreamer"];
function readAdventure(){
 try{const value=JSON.parse(localStorage.getItem(TIKNATION_CREATOR_ADVENTURE_V1)||"{}");return value&&Array.isArray(value.events)?value:{events:[],claimed:[]}}catch{return {events:[],claimed:[]}}
}
function adventureSave(state){try{localStorage.setItem(TIKNATION_CREATOR_ADVENTURE_V1,JSON.stringify(state));return true}catch{return false}}
function adventureDay(stamp=Date.now()){const d=new Date(stamp);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function adventureWeekStart(stamp=Date.now()){const d=new Date(stamp);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return adventureDay(d.getTime())}
function recordAdventureEvent(type){
 if(!["discover","idea","post"].includes(type))return;
 const state=readAdventure(),now=Date.now(),day=adventureDay(now),week=adventureWeekStart(now);
 const duplicateToday=state.events.some(item=>item.type===type&&item.day===day);
 if(type==="discover"&&duplicateToday)return;
 if(type!=="discover"&&duplicateToday)return;
 state.events=state.events.filter(item=>Number(item.at)>now-8*86400000);
 state.events.push({type,day,week,at:now});
 if(adventureSave(state))renderCreatorAdventure();
}
function renderCreatorAdventure(){
 const root=$("#creator-adventure");if(!root)return;
 const state=readAdventure(),today=adventureDay(),week=adventureWeekStart();
 const todayEvents=new Set(state.events.filter(item=>item.day===today).map(item=>item.type));
 const weekly=state.events.filter(item=>item.week===week);
 const counts={idea:weekly.filter(item=>item.type==="idea").length,post:weekly.filter(item=>item.type==="post").length,discover:weekly.filter(item=>item.type==="discover").length};
 const completed=ADVENTURE_DAILY.filter(item=>todayEvents.has(item.id)).length;
 const points=state.events.reduce((sum,item)=>sum+(item.type==="discover"||item.type==="idea"||item.type==="post"?10:0),0)+Math.floor(weekly.length/3)*5;
 $("#adventure-points").textContent=String(points);
 $("#adventure-daily-count").textContent=completed+" / 3 complete";
 ADVENTURE_DAILY.forEach(item=>{const card=root.querySelector('[data-adventure-quest="'+item.id+'"]');if(!card)return;const done=todayEvents.has(item.id);card.classList.toggle("is-complete",done);const button=card.querySelector("button");if(button){button.disabled=done;button.textContent=done?"Completed ✓":({discover:"Explore",idea:"Open Studio",post:"Create"}[item.id]);}});
 const goals=[["ideas",counts.idea,3],["posts",counts.post,2],["visits",counts.discover,5]];
 goals.forEach(([id,value,target])=>{const label=$("#adventure-week-"+id),bar=$("#adventure-week-"+id+"-bar");if(label)label.textContent=Math.min(value,target)+" / "+target;if(bar)bar.style.width=Math.min(100,value/target*100)+"%";});
 const chest=$("#adventure-reward-claim"),title=$("#adventure-reward-title"),copy=$("#adventure-reward-copy");
 const claimKey="chest-"+today,claimed=state.claimed.includes(claimKey),unlocked=completed===3;
 if(title)title.textContent=claimed?"Surprise unlocked!":"The Spark Chest";
 if(copy)copy.textContent=claimed?"Your daily surprise title: "+ADVENTURE_REWARDS[(new Date().getDate()+new Date().getMonth())%ADVENTURE_REWARDS.length]+".":unlocked?"You did it! Claim today's surprise profile title.":"Complete all three daily quests to reveal a surprise profile title.";
 if(chest){chest.disabled=!unlocked||claimed;chest.textContent=claimed?"Claimed ✓":unlocked?"Reveal surprise ✨":"Locked ✧";}
}
$("#creator-adventure")?.addEventListener("click",event=>{const button=event.target.closest("[data-adventure-action]");if(!button)return;const action=button.dataset.adventureAction;if(action==="discover")go("discover");else if(action==="idea"||action==="post")go("create");});
$("#adventure-reward-claim")?.addEventListener("click",()=>{const state=readAdventure(),today=adventureDay(),done=new Set(state.events.filter(item=>item.day===today).map(item=>item.type));if(ADVENTURE_DAILY.some(item=>!done.has(item.id)))return;const key="chest-"+today;if(state.claimed.includes(key))return;state.claimed.push(key);if(!adventureSave(state)){$("#adventure-status").textContent="Your reward couldn't be saved on this device. Please try again.";return;}const reward=ADVENTURE_REWARDS[(new Date().getDate()+new Date().getMonth())%ADVENTURE_REWARDS.length];$("#adventure-status").textContent="Surprise unlocked: "+reward+"! Your reward is saved on this device.";renderCreatorAdventure();});
renderCreatorAdventure();

const IDEA_VAULT_KEY="tiknation-idea-vault-v1";
const IDEA_CATEGORIES=["general","art","gaming","music","comedy","film","learning","lifestyle"];
function readIdeaVault(){
 try{const rows=JSON.parse(localStorage.getItem(IDEA_VAULT_KEY)||"[]");return Array.isArray(rows)?rows.filter(row=>row&&typeof row.id==="string"&&typeof row.text==="string").slice(0,20):[]}catch{return []}
}
function renderIdeaVault(){
 const list=$("#idea-vault-list"),count=$("#idea-vault-count"),empty=$("#idea-vault-empty");
 if(!list)return;
 const rows=readIdeaVault().sort((a,b)=>(Number(b.updatedAt)||0)-(Number(a.updatedAt)||0));
 if(count)count.textContent=rows.length+" / 20 SAVED";
 if(empty)empty.classList.toggle("hidden",rows.length>0);
 list.innerHTML=rows.map(row=>{
  const stamp=Number(row.updatedAt),date=Number.isFinite(stamp)&&stamp>0?new Date(stamp).toLocaleDateString([],{month:"short",day:"numeric"}):"Saved idea";
  const category=IDEA_CATEGORIES.includes(row.category)?row.category:"general";
  const preview=escaped(row.text.slice(0,150))+(row.text.length>150?"…":"");
  return "<article class='idea-vault-card'><div class='idea-vault-card-copy'><span>"+escaped(category)+" · "+escaped(date)+"</span><p>"+preview+"</p></div><div class='idea-vault-actions'><button type='button' data-open-idea='"+escaped(row.id)+"'>Open idea</button><button type='button' class='idea-vault-delete' data-delete-idea='"+escaped(row.id)+"' aria-label='Delete saved idea'>Delete</button></div></article>";
 }).join("");
}
function saveCurrentIdea(){
 const text=$("#post-text")?.value.trim()||"",category=$("#post-category")?.value||"general";
 if(!text){toast("Add a few words before saving an idea.");return}
 const rows=readIdeaVault(),existing=rows.find(row=>row.text===text&&row.category===category);
 if(existing){existing.updatedAt=Date.now();try{localStorage.setItem(IDEA_VAULT_KEY,JSON.stringify(rows));renderIdeaVault();toast("That idea is already saved. Its place in your vault is refreshed.");}catch{toast("TikNation could not save to your Idea Vault on this device.");}return}
 if(rows.length>=20){toast("Your Idea Vault is full. Delete an old idea to make room.");return}
 rows.unshift({id:(globalThis.crypto?.randomUUID?.()||("idea-"+Date.now()+"-"+Math.random().toString(36).slice(2))),text:text.slice(0,500),category:IDEA_CATEGORIES.includes(category)?category:"general",updatedAt:Date.now()});
 try{localStorage.setItem(IDEA_VAULT_KEY,JSON.stringify(rows));renderIdeaVault();recordAdventureEvent("idea");toast("Saved to your Idea Vault ✨");}
 catch{toast("TikNation could not save to your Idea Vault on this device.");}
}
$("#save-idea-to-vault")?.addEventListener("click",saveCurrentIdea);
$("#idea-vault-list")?.addEventListener("click",event=>{
 const open=event.target.closest("[data-open-idea]"),remove=event.target.closest("[data-delete-idea]");
 if(open){const row=readIdeaVault().find(item=>item.id===open.dataset.openIdea);if(!row)return;$("#post-text").value=row.text.slice(0,500);$("#post-category").value=IDEA_CATEGORIES.includes(row.category)?row.category:"general";updatePostComposerPreview();savePostDraft();$("#post-dialog").showModal();return}
 if(remove){const rows=readIdeaVault().filter(item=>item.id!==remove.dataset.deleteIdea);try{localStorage.setItem(IDEA_VAULT_KEY,JSON.stringify(rows));renderIdeaVault();toast("Idea removed from your vault.");}catch{toast("TikNation could not update your Idea Vault.");}}
});
renderIdeaVault();
$("#new-post").addEventListener("click",()=>{
 const draft=readPostDraft();
 if(draft){
  $("#post-text").value=draft.text.slice(0,500);
  $("#post-category").value=["general","art","gaming","music","comedy","film","learning","lifestyle"].includes(draft.category)?draft.category:"general";
  updatePostComposerPreview();
  const status=$("#post-draft-status");
  if(status)status.textContent="Your saved draft is back. It stays on this device.";
 }else{updatePostComposerPreview()}
 $("#post-dialog").showModal();
});
$("#clear-post-draft").addEventListener("click",()=>clearPostDraft(true));

let activeCommentPostId=null;
let activeMessageUserId=null;
let activeMessageUserName="Creator";
let notificationRows=[];
let notificationLoadBusy=false;
async function createInteractionNotification(recipientId,type,message){
 if(!currentUser||!recipientId||recipientId===currentUser.id||!supabaseClient)return;
 const allowed={follow:"follows",like:"likes",comment:"comments"};
 if(!allowed[type])return;
 const result=await supabaseClient.from("notifications").insert({recipient_id:recipientId,actor_id:currentUser.id,type,message:message.slice(0,300)});
 if(result.error)console.warn("TikNation activity notification was not saved:",result.error.message);
}
function notificationIcon(type){return ({follow:"♡",like:"♥",comment:"◌",message:"✉",appeal:"✦"})[type]||"✧"}
function renderNotificationBadge(count){
 const badge=$("#notification-count");if(!badge)return;
 const n=Math.max(0,Number(count)||0);badge.textContent=n>99?"99+":String(n);badge.classList.toggle("hidden",n===0);badge.setAttribute("aria-label",n+" unread notifications");
}
async function loadNotifications(){
 const list=$("#notifications-list"),label=$("#notification-unread-label");
 if(!currentUser||!supabaseClient){list.innerHTML='<p class="subcopy">Sign in to see your notifications.</p>';renderNotificationBadge(0);return}
 if(notificationLoadBusy)return;notificationLoadBusy=true;
 list.innerHTML='<p class="subcopy">Gathering your latest activity…</p>';
 const uid=currentUser.id;
 const [noticeResult,messageResult,preferenceResult]=await Promise.all([
  supabaseClient.from("notifications").select("id,recipient_id,actor_id,type,message,created_at,read_at").eq("recipient_id",uid).order("created_at",{ascending:false}).limit(60),
  supabaseClient.from("direct_messages").select("id,sender_id,body,created_at,read_at").eq("recipient_id",uid).is("read_at",null).order("created_at",{ascending:false}).limit(60),
  supabaseClient.from("notification_preferences").select("*").eq("user_id",uid).maybeSingle()
 ]);
 notificationLoadBusy=false;
 if(currentUser?.id!==uid)return;
 if(noticeResult.error){list.innerHTML='<p class="subcopy">Notifications could not load. Please refresh and try again.</p>';renderNotificationBadge(0);return}
 const prefs=preferenceResult.error?{}:(preferenceResult.data||{});notificationPreferences={...NOTIFICATION_DEFAULTS,...prefs};
 const messagesBySender=new Map();(messageResult.data||[]).forEach(row=>{if(!messagesBySender.has(row.sender_id))messagesBySender.set(row.sender_id,row)});
 const messageRows=[...messagesBySender.values()].map(row=>({id:"message:"+row.sender_id,actor_id:row.sender_id,type:"message",message:row.body||"Sent you a message.",created_at:row.created_at,read_at:null,message_sender_id:row.sender_id}));
 const preferenceKey={follow:"follows",like:"likes",comment:"comments",message:"messages",appeal_update:"appeal_updates",creator_update:"creator_updates",event_reminder:"event_reminders"};
 notificationRows=[...(noticeResult.data||[]),...messageRows].filter(row=>{const key=preferenceKey[row.type];return !key||notificationPreferences[key]!==false}).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
 const unread=notificationRows.filter(row=>!row.read_at).length;renderNotificationBadge(unread);
 if(label)label.textContent=unread?unread+" unread update"+(unread===1?"":"s"):"You're all caught up.";
 if(!notificationRows.length){list.innerHTML='<div class="notifications-empty"><span>✧</span><strong>All quiet in your corner.</strong><p>When someone follows, likes, comments, or messages you, you’ll find it here.</p></div>';return}
 const actorIds=[...new Set(notificationRows.map(row=>row.actor_id).filter(Boolean))];
 const profileResult=actorIds.length?await supabaseClient.from("profiles").select("id,username,display_name").in("id",actorIds):{data:[],error:null};
 const byId=new Map((profileResult.data||[]).map(row=>[row.id,row]));
 list.innerHTML=notificationRows.map(row=>{
  const profile=byId.get(row.actor_id)||{},name=profile.display_name||profile.username||"A TikNation creator";
  const kind=row.type==="follow"?"started following you":row.type==="like"?"liked your creation":row.type==="comment"?"commented on your creation":row.type==="message"?"sent you a message":row.message||"shared an update";
  const copy=row.type==="message"?row.message:kind;
  return '<button type="button" class="notification-row '+(row.read_at?"is-read":"is-unread")+'" data-notification-id="'+escaped(row.id)+'" data-notification-type="'+escaped(row.type)+'" data-notification-actor="'+escaped(row.actor_id||"")+'" data-notification-name="'+escaped(name)+'"><span class="notification-icon notification-'+escaped(row.type)+'">'+notificationIcon(row.type)+'</span><span class="notification-copy"><strong>'+escaped(name)+'</strong><span>'+escaped(copy)+'</span><small>'+escaped(new Date(row.created_at).toLocaleString())+'</small></span>'+(row.read_at?"":'<i class="notification-unread-dot" aria-label="Unread"></i>')+'</button>';
 }).join("");
}
async function markAllNotificationsRead(){
 if(!currentUser||!supabaseClient)return;
 const button=$("#notifications-mark-all");button.disabled=true;
 const now=new Date().toISOString();
 const [noticeResult,messageResult]=await Promise.all([
  supabaseClient.from("notifications").update({read_at:now}).eq("recipient_id",currentUser.id).is("read_at",null),
  supabaseClient.from("direct_messages").update({read_at:now}).eq("recipient_id",currentUser.id).is("read_at",null)
 ]);
 button.disabled=false;
 if(noticeResult.error||messageResult.error){toast("Some notifications could not be marked read. Please try again.");return}
 await loadNotifications();toast("You're all caught up!");
}
$("#notifications-open").addEventListener("click",()=>{if(!currentUser){openAuthDialog();toast("Sign in to see your notifications.");return}$("#notifications-dialog").showModal();loadNotifications()});
$("#notifications-close").addEventListener("click",()=>$("#notifications-dialog").close());
$("#notifications-mark-all").addEventListener("click",markAllNotificationsRead);
$("#notifications-list").addEventListener("click",async event=>{
 const row=event.target.closest("[data-notification-id]");if(!row||!currentUser)return;
 const type=row.dataset.notificationType,actor=row.dataset.notificationActor,name=row.dataset.notificationName;
 if(type==="message"){
  await supabaseClient.from("direct_messages").update({read_at:new Date().toISOString()}).eq("recipient_id",currentUser.id).eq("sender_id",actor).is("read_at",null);
  $("#notifications-dialog").close();openMessageThread(actor,name);loadNotifications();return;
 }
 const id=row.dataset.notificationId;
 const result=await supabaseClient.from("notifications").update({read_at:new Date().toISOString()}).eq("id",id).eq("recipient_id",currentUser.id);
 if(result.error){toast("This notification could not be updated.");return}
 const item=notificationRows.find(x=>x.id===id);if(item)item.read_at=new Date().toISOString();
 row.classList.remove("is-unread");row.classList.add("is-read");row.querySelector(".notification-unread-dot")?.remove();
 renderNotificationBadge(notificationRows.filter(x=>!x.read_at).length);
 const label=$("#notification-unread-label");if(label)label.textContent=notificationRows.some(x=>!x.read_at)?notificationRows.filter(x=>!x.read_at).length+" unread updates":"You're all caught up.";
 if(actor){$("#notifications-dialog").close();openPublicCreatorProfile(actor,name)}
});
function openCommentDialog(postId){
 if(!postId){toast("Comments are available on published posts.");return}
 activeCommentPostId=postId;$("#comment-post-list").innerHTML='<p class="subcopy">Loading comments…</p>';$("#comment-dialog").showModal();loadPostComments(postId);
}
async function loadPostComments(postId){
 const list=$("#comment-post-list");if(!supabaseClient){list.innerHTML='<p class="subcopy">Comments are temporarily unavailable.</p>';return}
 const result=await supabaseClient.from("post_comments").select("id,created_at,user_id,username,comment").eq("post_id",postId).order("created_at",{ascending:true}).limit(60);
 if(result.error){list.innerHTML='<p class="subcopy">Comments could not load. Please try again.</p>';return}
 const rows=result.data||[];
 list.innerHTML=rows.length?rows.map(row=>'<article class="comment-row"><div class="comment-avatar">'+escaped((row.username||"T").slice(0,1).toUpperCase())+'</div><div class="comment-copy"><strong>'+escaped(row.username||"TikNation member")+'</strong><p>'+escaped(row.comment||"")+'</p><small>'+escaped(new Date(row.created_at).toLocaleString())+'</small></div>'+(currentUser&&row.user_id===currentUser.id?'<button type="button" class="comment-delete" data-delete-comment="'+escaped(row.id)+'">Delete</button>':"")+'</article>').join(""):'<p class="subcopy">No comments yet. Start the conversation!</p>';
}
$("#comment-form").addEventListener("submit",async event=>{
 event.preventDefault();const field=$("#comment-input"),button=$("#comment-submit"),body=field.value.trim();
 if(!currentUser||!currentProfile){openAuthDialog();toast("Sign in to comment.");return}
 if(!activeCommentPostId||!body)return;button.disabled=true;
 const result=await supabaseClient.from("post_comments").insert({post_id:activeCommentPostId,user_id:currentUser.id,username:currentProfile.username||"TikNation member",comment:body});
 button.disabled=false;
 if(result.error){toast("Your comment could not be posted. Creator settings or safety filters may restrict it.");return}
 field.value="";const commentedPost=posts.find(post=>String(post.id)===String(activeCommentPostId));if(commentedPost){commentedPost.comments=Number(commentedPost.comments||0)+1;document.querySelectorAll("[data-post-id]").forEach(card=>{if(card.dataset.postId===String(activeCommentPostId)){const count=card.querySelector(".post-comment-count");if(count)count.textContent=String(commentedPost.comments)}})}await loadPostComments(activeCommentPostId);let recipientId=commentedPost?.user_id;if(!recipientId){const ownerResult=await supabaseClient.from("creator_posts").select("user_id").eq("id",activeCommentPostId).maybeSingle();recipientId=ownerResult.data?.user_id}createInteractionNotification(recipientId,"comment",(currentProfile?.display_name||currentProfile?.username||"Someone")+" commented on your creation.");toast("Comment posted!");
});
$("#comment-post-list").addEventListener("click",async event=>{
 const button=event.target.closest("[data-delete-comment]");if(!button||!currentUser)return;button.disabled=true;
 const result=await supabaseClient.from("post_comments").delete().eq("id",button.dataset.deleteComment).eq("user_id",currentUser.id);
 if(result.error){button.disabled=false;toast("Your comment could not be deleted.");return}
 await loadPostComments(activeCommentPostId);toast("Comment deleted.");
});
$("#comment-close").addEventListener("click",()=>$("#comment-dialog").close());
function openMessageThread(userId,userName){
 if(!userId||!currentUser){openAuthDialog();toast("Sign in to message creators.");return}
 if(userId===currentUser.id){toast("This is your own profile.");return}
 activeMessageUserId=userId;activeMessageUserName=userName||"Creator";$("#message-thread-title").textContent=activeMessageUserName;$("#message-thread-status").textContent="Loading conversation…";$("#message-thread-list").innerHTML="";$("#message-thread-dialog").showModal();loadMessageThread();
}
async function loadMessageThread(){
 if(!activeMessageUserId||!currentUser)return;
 const result=await supabaseClient.from("direct_messages").select("id,sender_id,recipient_id,body,created_at,read_at").or("and(sender_id.eq."+currentUser.id+",recipient_id.eq."+activeMessageUserId+"),and(sender_id.eq."+activeMessageUserId+",recipient_id.eq."+currentUser.id+")").order("created_at",{ascending:true}).limit(100);
 const list=$("#message-thread-list");if(result.error){$("#message-thread-status").textContent="Messages could not load. Please try again.";return}
 const rows=result.data||[];
 list.innerHTML=rows.length?rows.map(row=>'<article class="message-bubble '+(row.sender_id===currentUser.id?"mine":"theirs")+'"><p>'+escaped(row.body)+'</p><small>'+escaped(new Date(row.created_at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}))+'</small></article>').join(""):'<p class="subcopy">This is the beginning of your conversation. Say hello!</p>';
 $("#message-thread-status").textContent="Private conversation with "+activeMessageUserName;list.scrollTop=list.scrollHeight;
 const unread=rows.filter(row=>row.recipient_id===currentUser.id&&!row.read_at).map(row=>row.id);
 if(unread.length)await supabaseClient.from("direct_messages").update({read_at:new Date().toISOString()}).in("id",unread).eq("recipient_id",currentUser.id);
}
$("#message-form").addEventListener("submit",async event=>{
 event.preventDefault();const field=$("#message-input"),button=$("#message-send"),body=field.value.trim();
 if(!currentUser||!activeMessageUserId||!body)return;button.disabled=true;
 const result=await supabaseClient.from("direct_messages").insert({sender_id:currentUser.id,recipient_id:activeMessageUserId,body});
 button.disabled=false;if(result.error){toast("This creator may not accept messages, or messaging is restricted by their settings.");return}
 field.value="";await loadMessageThread();toast("Message sent.");
});
$("#message-thread-close").addEventListener("click",()=>$("#message-thread-dialog").close());
async function loadInbox(){
 const list=$("#inbox-list");if(!currentUser){list.innerHTML='<p class="subcopy">Sign in to see your conversations.</p>';return}
 list.innerHTML='<p class="subcopy">Loading conversations…</p>';
 const result=await supabaseClient.from("direct_messages").select("id,sender_id,recipient_id,body,created_at,read_at").or("sender_id.eq."+currentUser.id+",recipient_id.eq."+currentUser.id).order("created_at",{ascending:false}).limit(100);
 if(result.error){list.innerHTML='<p class="subcopy">Your inbox could not load. Please try again.</p>';return}
 const latest=new Map();(result.data||[]).forEach(row=>{const other=row.sender_id===currentUser.id?row.recipient_id:row.sender_id;if(!latest.has(other))latest.set(other,row)});
 const ids=[...latest.keys()];if(!ids.length){list.innerHTML='<p class="subcopy">No conversations yet. Visit a creator profile and choose Message to say hello.</p>';return}
 const profiles=await supabaseClient.from("profiles").select("id,username,display_name").in("id",ids);const byId=new Map((profiles.data||[]).map(p=>[p.id,p]));
 list.innerHTML=ids.map(id=>{const row=latest.get(id),profile=byId.get(id)||{},name=profile.display_name||profile.username||"TikNation creator",unread=row.recipient_id===currentUser.id&&!row.read_at;return '<button type="button" class="inbox-row" data-open-thread="'+escaped(id)+'" data-thread-name="'+escaped(name)+'"><span class="comment-avatar">'+escaped(name.slice(0,1).toUpperCase())+'</span><span class="inbox-row-copy"><strong>'+escaped(name)+'</strong><small>'+escaped(row.body)+'</small></span><time>'+escaped(new Date(row.created_at).toLocaleDateString())+'</time>'+(unread?'<i aria-label="Unread"></i>':"")+'</button>'}).join("");
}
$("#inbox-list").addEventListener("click",event=>{const row=event.target.closest("[data-open-thread]");if(!row)return;$("#inbox-dialog").close();openMessageThread(row.dataset.openThread,row.dataset.threadName)});
$("#messages-open").addEventListener("click",()=>{if(!currentUser){openAuthDialog();toast("Sign in to open your messages.");return}$("#inbox-dialog").showModal();loadInbox()});
$("#inbox-close").addEventListener("click",()=>$("#inbox-dialog").close());
$("#public-creator-message").addEventListener("click",()=>{if(currentPublicCreatorId)openMessageThread(currentPublicCreatorId,$("#public-creator-name").textContent)});

async function handleFeedAction(event){const button=event.target.closest("[data-post-action]");if(!button)return;const card=button.closest("[data-post-id]");const postId=card?.dataset.postId;const action=button.dataset.postAction;if(action==="comment"){openCommentDialog(postId);return}if(action==="share"){const url=location.origin+location.pathname+(postId?"#post-"+encodeURIComponent(postId):"");const title="TikNation creation";try{if(navigator.share){await navigator.share({title,text:"Check out this creation on TikNation.",url});}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);toast("Post link copied. Share it anywhere!");}else{toast("Sharing is not supported by this browser yet.");}}catch(error){if(error?.name!=="AbortError")toast("This post could not be shared right now.");}return}if(action==="like"){if(!postId){toast("Sign in and publish a post to save likes.");return}if(!currentUser){openAuthDialog();setAuthMode("signin");toast("Sign in to like creations.");return}if(button.disabled)return;button.disabled=true;const existing=await supabaseClient.from("post_likes").select("id").eq("post_id",postId).eq("user_id",currentUser.id).maybeSingle();if(existing.error){button.disabled=false;toast("Your like could not be checked. Please try again.");return}const result=existing.data?await supabaseClient.from("post_likes").delete().eq("post_id",postId).eq("user_id",currentUser.id):await supabaseClient.from("post_likes").insert({post_id:postId,user_id:currentUser.id});button.disabled=false;if(result.error){toast(result.error.code==="23505"?"You already liked this post.":"Your like could not be saved.");return}const liked=!existing.data;const localPost=posts.find(item=>String(item.id)===String(postId));if(liked&&localPost?.user_id)createInteractionNotification(localPost.user_id,"like",(currentProfile?.display_name||currentProfile?.username||"Someone")+" liked your creation.");const count=button.querySelector(".post-like-count");const value=Math.max(0,Number(count?.textContent||0)+(liked?1:-1));button.setAttribute("aria-pressed",String(liked));button.firstChild.textContent=liked?"♥ ":"♡ ";if(count)count.textContent=String(value);const local=posts.find(item=>String(item.id)===String(postId));if(local){local.liked=liked;local.likes=value}toast(liked?"Added to your likes.":"Like removed.");}}
$("#home-feed").addEventListener("click",async e=>{await handleFeedAction(e);const trigger=e.target.closest("[data-view-creator]");if(trigger)openPublicCreatorProfile(trigger.dataset.viewCreator,trigger.dataset.creatorUsername)});
$("#discover-feed").addEventListener("click",async e=>{await handleFeedAction(e);const trigger=e.target.closest("[data-view-creator]");if(trigger)openPublicCreatorProfile(trigger.dataset.viewCreator,trigger.dataset.creatorUsername)});
$("#discover-creators-grid").addEventListener("click",e=>{const trigger=e.target.closest("[data-view-creator]");if(trigger)openPublicCreatorProfile(trigger.dataset.viewCreator,trigger.dataset.creatorUsername)});
$("#public-creator-close").addEventListener("click",()=>$("#public-creator-dialog").close());
$("#public-creator-follow").addEventListener("click",togglePublicCreatorFollow);
$$("[data-feed-mode]").forEach(button=>button.addEventListener("click",()=>setHomeFeedMode(button.dataset.feedMode)));

$("#new-video").addEventListener("click",()=>{
 if(!currentUser||!currentProfile){openAuthDialog();toast("Sign in before uploading a video.");return}
 $("#video-dialog").showModal();
});
let videoPreviewUrl="";
const VIDEO_MAX_BYTES=50*1024*1024;
const VIDEO_TYPES=["video/mp4","video/quicktime","video/webm","video/x-m4v"];
const VIDEO_EXTENSIONS=[".mp4",".mov",".webm",".m4v"];
function formatVideoDuration(seconds){
 if(!Number.isFinite(seconds)||seconds<0)return "Duration unavailable";
 const total=Math.floor(seconds),hours=Math.floor(total/3600),minutes=Math.floor((total%3600)/60),secs=total%60;
 return hours?[hours,minutes,secs].map((v,i)=>i?String(v).padStart(2,"0"):String(v)).join(":"):[minutes,secs].map(v=>String(v).padStart(2,"0")).join(":");
}
function resetVideoPreview(){
 const player=$("#video-preview-player"),empty=$("#video-preview-empty"),label=$("#video-file-name"),meta=$("#video-preview-meta");
 if(videoPreviewUrl){URL.revokeObjectURL(videoPreviewUrl);videoPreviewUrl=""}
 if(player){player.pause();player.removeAttribute("src");player.load();player.hidden=true}
 if(empty)empty.hidden=false;
 if(label){label.textContent="No video selected";label.classList.remove("has-file")}
 if(meta){meta.hidden=true;meta.textContent=""}
}
function validateVideoFile(file){
 if(!file)return "Choose a video from your device first.";
 const extension=VIDEO_EXTENSIONS.find(ext=>String(file.name||"").toLowerCase().endsWith(ext))||"";
 if(!VIDEO_TYPES.includes(file.type)&&!extension)return "That format isn't supported. Choose an MP4, MOV, or WebM video.";
 if(file.size>VIDEO_MAX_BYTES)return "This video is larger than TikNation's 50 MB upload limit.";
 return "";
}
$("#video-file").addEventListener("change",e=>{
 const file=e.target.files?.[0],label=$("#video-file-name"),message=$("#video-upload-message");
 const player=$("#video-preview-player"),empty=$("#video-preview-empty"),meta=$("#video-preview-meta");
 resetVideoPreview();
 if(!file){if(message)message.textContent="";return}
 const problem=validateVideoFile(file);
 if(problem){if(message)message.textContent=problem;e.target.value="";return}
 if(label){label.textContent=file.name+" · "+(file.size/1048576).toFixed(1)+" MB";label.classList.add("has-file")}
 if(message)message.textContent="Preparing your private preview…";
 videoPreviewUrl=URL.createObjectURL(file);
 if(player){
  player.src=videoPreviewUrl;player.hidden=false;
  player.onloadedmetadata=()=>{
   if(!meta)return;
   const dimensions=player.videoWidth&&player.videoHeight?player.videoWidth+" × "+player.videoHeight:"Video";
   meta.textContent=dimensions+" · "+formatVideoDuration(player.duration);
   meta.hidden=false;
   if(message)message.textContent="Preview ready. Your video has not been published.";
  };
  player.onerror=()=>{if(message)message.textContent="This video could not be previewed. Try another MP4, MOV, or WebM file.";};
  player.load();
 }
 if(empty)empty.hidden=true;
});
$("#video-dialog").addEventListener("close",()=>{resetVideoPreview();$("#video-file").value="";});

$("#video-caption").addEventListener("input",e=>{const count=$("#video-caption-count");if(count)count.textContent=e.target.value.length+" / 500"});
$("#video-form").addEventListener("submit",async e=>{
 e.preventDefault();
 const file=$("#video-file").files?.[0],caption=$("#video-caption").value.trim();
 const publish=$("#publish-video"),message=$("#video-upload-message");
 if(!currentUser||!currentProfile){$("#video-dialog").close();openAuthDialog();toast("Sign in before uploading a video.");return}
 const fileProblem=validateVideoFile(file);
 if(fileProblem){message.textContent=fileProblem;return}
 if(!supabaseClient){message.textContent="The upload service is reconnecting. Please try again.";return}
 publish.disabled=true;publish.textContent="Uploading…";message.textContent="Uploading your video. Keep TikNation open until publishing finishes.";
 let uploadedPath="";
 try{
  const safeName=(file.name||"video").replace(/[^a-zA-Z0-9._-]+/g,"-").slice(-90);
  uploadedPath=currentUser.id+"/"+crypto.randomUUID()+"-"+safeName;
  const upload=await supabaseClient.storage.from("creator-published-media").upload(uploadedPath,file,{cacheControl:"3600",upsert:false,contentType:file.type});
  if(upload.error)throw upload.error;
  const publicUrl=supabaseClient.storage.from("creator-published-media").getPublicUrl(uploadedPath).data.publicUrl;
  const description=caption||"Shared a new video.";
  const result=await supabaseClient.from("creator_posts").insert({
   user_id:currentUser.id,username:currentProfile.username,title:description.slice(0,60),description,
   media_url:publicUrl,media_path:uploadedPath,media_type:"video",status:"published",
   content_category:$("#video-category").value||"general",creative_realm:"general"
  }).select("id,created_at,user_id,username,title,description,media_url,media_type,status").single();
  if(result.error)throw result.error;
  posts.unshift(mapRemotePost(result.data));renderPosts();
  creatorWorks.unshift(result.data);creatorPublishedTotal+=1;renderCreatorPortfolio();
  $("#video-dialog").close();$("#video-form").reset();resetVideoPreview();$("#video-caption-count").textContent="0 / 500";message.textContent="";
  go("home");toast("Your video has been published to TikNation!");
 }catch(error){
  if(uploadedPath){try{await supabaseClient.storage.from("creator-published-media").remove([uploadedPath])}catch(cleanupError){console.warn("Uploaded video cleanup failed:",cleanupError?.message||cleanupError)}}
  message.textContent=error?.message||"Your video could not be published. Please try again.";
 }finally{
  publish.disabled=false;publish.textContent="Publish video ↗";
 }
});
function showLiveEligibility(result,errorMessage=""){
 let dialog=$("#live-eligibility-dialog");
 if(!dialog){
  dialog=document.createElement("dialog");dialog.id="live-eligibility-dialog";
  dialog.style.cssText="max-width:min(92vw,520px);width:520px;border:1px solid #d9d1ee;border-radius:22px;padding:24px;color:#27213b;background:#fff;box-shadow:0 24px 80px #17102b55";
  dialog.innerHTML='<div style="display:flex;justify-content:space-between;gap:16px;align-items:center"><p style="margin:0;font-size:12px;letter-spacing:.14em;font-weight:800;color:#75659c">TIKNATION LIVE</p><button type="button" id="live-eligibility-close" aria-label="Close" style="border:0;background:#f1eef8;border-radius:50%;width:36px;height:36px;font-size:20px">×</button></div><h2 style="margin:16px 0 8px;font-size:25px">Check your LIVE access</h2><p id="live-eligibility-summary" style="line-height:1.55;color:#514b61"></p><ul id="live-eligibility-list" style="padding-left:22px;line-height:1.7"></ul><p id="live-eligibility-note" style="font-size:13px;line-height:1.5;color:#756d82"></p><button type="button" id="live-eligibility-done" style="width:100%;padding:13px;border:0;border-radius:14px;background:#7255c7;color:white;font-weight:750">Close</button>';
  document.body.append(dialog);
  const close=()=>dialog.close();
  $("#live-eligibility-close",dialog).addEventListener("click",close);
  $("#live-eligibility-done",dialog).addEventListener("click",close);
 }
 const summary=$("#live-eligibility-summary",dialog),list=$("#live-eligibility-list",dialog),note=$("#live-eligibility-note",dialog);
 list.replaceChildren();
 if(errorMessage){
  summary.textContent=errorMessage;
  note.textContent="No broadcast has been started. Try again later; this check does not change your account.";
 }else{
  const requirements=Array.isArray(result?.requirements)?result.requirements:[];
  summary.textContent=result?.eligible?"Your account currently meets the LIVE creator eligibility checks.":"Your account is not yet eligible to broadcast.";
  if(requirements.length){for(const item of requirements){const li=document.createElement("li");li.textContent=String(item);list.append(li)}}else{
   const li=document.createElement("li");li.textContent="No outstanding eligibility requirements were returned.";list.append(li);
  }
  note.textContent=result?.eligible?"Your eligibility is confirmed, but broadcast controls are still being connected to the website. No broadcast has been started.":"LIVE broadcasts remain invite-only and restricted to eligible adults. No broadcast has been started.";
 }
 if(!dialog.open)dialog.showModal();
}
$("#start-live").addEventListener("click",async()=>{
 if(!currentUser){openAuthDialog();setAuthMode("signin");toast("Sign in to check LIVE creator access.");return}
 const button=$("#start-live");button.disabled=true;
 try{
  const {data,error}=await supabaseClient.functions.invoke("tiknation-live",{body:{action:"creator_eligibility"}});
  if(error){
   let message=error.message||"LIVE eligibility could not be checked.";
   try{const body=await error.context?.json();if(body?.error)message=body.error}catch{}
   showLiveEligibility(null,message);return;
  }
  if(data?.error){showLiveEligibility(null,data.error);return}
  showLiveEligibility(data);
 }catch(error){showLiveEligibility(null,error?.message||"LIVE eligibility could not be checked.")}
 finally{button.disabled=false}
});
$("#live-safety-open")?.addEventListener("click",()=>{$("#safety-dialog").showModal();loadMyReportStatus();loadSafetyVolunteerStatus()});
$("#edit-profile").addEventListener("click",openProfileEditor);
$("#post-text").addEventListener("input",()=>{updatePostComposerPreview();savePostDraft()});$("#post-category").addEventListener("change",savePostDraft);
$("#post-form").addEventListener("submit",async e=>{if(e.submitter?.value!=="publish")return;e.preventDefault();const caption=$("#post-text").value.trim();if(!caption){toast("Write something before sharing.");return}if(!currentUser||!currentProfile){$("#post-dialog").close();openAuthDialog();setAuthMode("signin");toast("Sign in before publishing a post.");return}const publish=$("#publish-post");publish.disabled=true;publish.textContent="Publishing…";const result=await supabaseClient.from("creator_posts").insert({user_id:currentUser.id,username:currentProfile.username,title:caption.slice(0,60),description:caption,status:"published",content_category:$("#post-category").value||"general",creative_realm:"general"}).select("id,created_at,user_id,username,title,description,media_url,media_type").single();publish.disabled=false;publish.textContent="Share with the Nation ↗";if(result.error){toast(result.error.message||"Your post could not be published.");return}posts.unshift(mapRemotePost(result.data));renderPosts();creatorWorks.unshift(result.data);renderCreatorPortfolio();recordAdventureEvent("post");clearPostDraft(false);$("#post-dialog").close();go("home");toast("Your post is live on TikNation!")});
$("#community-list").addEventListener("click",async e=>{
 const b=e.target.closest("[data-community-action]");if(!b||b.disabled)return;
 if(!currentUser){openAuthDialog();setAuthMode("signin");toast("Sign in to join and save your communities.");return}
 const groupId=b.dataset.groupId,action=b.dataset.communityAction;
 b.disabled=true;
 const result=action==="join"
  ?await supabaseClient.from("tiknation_group_members").insert({group_id:groupId,user_id:currentUser.id,role:"member",status:"active"})
  :await supabaseClient.from("tiknation_group_members").delete().eq("group_id",groupId).eq("user_id",currentUser.id);
 b.disabled=false;
 if(result.error){toast(result.error.code==="23505"?"You're already a member of this community.":(result.error.message||"That community action could not be saved."));await loadCommunities();return}
 await loadCommunities();
 toast(action==="join"?"You joined the community!":"You left the community.");
});
renderPosts();renderLive();renderCommunities();setHomeFeedMode("for-you");

/* Native-feeling install flow for supported mobile browsers. */
let tikNationInstallPrompt = null;
(function initTikNationInstall(){
  const button = document.querySelector("#install-app");
  if (!button) return;
  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isAppleMobile = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const hide = () => button.classList.add("hidden");
  const show = () => button.classList.remove("hidden");
  if (isStandalone()) { hide(); return; }
  if (isAppleMobile) {
    show();
    button.addEventListener("click", () => toast("To install TikNation: tap Share in Safari, then choose Add to Home Screen."));
  }
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    tikNationInstallPrompt = event;
    show();
  });
  window.addEventListener("appinstalled", () => {
    tikNationInstallPrompt = null;
    hide();
    toast("TikNation has been added to your home screen!");
  });
  button.addEventListener("click", async () => {
    if (isStandalone()) { hide(); return; }
    if (!tikNationInstallPrompt) {
      if (!isAppleMobile) toast("To install TikNation, open your browser menu and choose Install app or Add to Home screen when available.");
      return;
    }
    button.disabled = true;
    try {
      await tikNationInstallPrompt.prompt();
      const choice = await tikNationInstallPrompt.userChoice;
      if (choice?.outcome === "accepted") toast("TikNation is being installed!");
    } catch (error) {
      toast("TikNation couldn't start installation. Please try again from your browser menu.");
    } finally {
      tikNationInstallPrompt = null;
      button.disabled = false;
      if (isStandalone()) hide();
    }
  });
})();

/* Keep people informed when their device loses or regains network access. */
(function initTikNationNetworkStatus(){
  const status = document.querySelector("#connection-status");
  if (!status) return;
  let onlineMessageTimer = null;
  const show = (message, state) => {
    status.textContent = message;
    status.classList.remove("hidden", "is-offline", "is-online");
    status.classList.add(state);
  };
  const hide = () => {
    status.classList.add("hidden");
    status.classList.remove("is-offline", "is-online");
  };
  const update = () => {
    if (!navigator.onLine) {
      clearTimeout(onlineMessageTimer);
      show("You're offline. Your connection is unavailable; some TikNation features may not work until you're back online.", "is-offline");
      return;
    }
    if (status.classList.contains("is-offline")) {
      show("Connection restored. You're back online.", "is-online");
      clearTimeout(onlineMessageTimer);
      onlineMessageTimer = setTimeout(hide, 4200);
    }
  };
  window.addEventListener("offline", update);
  window.addEventListener("online", update);
  if (!navigator.onLine) update();
})();

/* Offer controlled app-shell updates; never reload while someone is using TikNation. */
(function initTikNationUpdates(){
  if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) return;
  const banner = document.querySelector("#app-update-status");
  const updateButton = document.querySelector("#app-update-button");
  let refreshing = false;
  const hadControllerAtStart = Boolean(navigator.serviceWorker.controller);
  let waitingWorker = null;
  const showUpdate = worker => {
    if (!banner || !updateButton || !worker) return;
    waitingWorker = worker;
    banner.classList.remove("hidden");
  };
  if (updateButton) updateButton.addEventListener("click", () => {
    if (!waitingWorker) return;
    updateButton.disabled = true;
    updateButton.textContent = "Updating…";
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadControllerAtStart || refreshing) return;
    refreshing = true;
    window.location.reload();
  });
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("./sw.js");
      if (registration.waiting && navigator.serviceWorker.controller) showUpdate(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            showUpdate(registration.waiting || installing);
          }
        });
      });
    } catch (error) {
      console.warn("[TikNation] App update checks are temporarily unavailable.", error);
    }
  });
})();

/* TikNation account and database connection */
let supabaseClient = null;
let accountSdkFailure = "";
function initializeSupabase() {
  if (supabaseClient) return true;
  if (!window.TIKNATION_SUPABASE_URL || !window.TIKNATION_SUPABASE_PUBLISHABLE_KEY) {
    accountSdkFailure = "TikNation's account configuration did not load. Please refresh and try again.";
    console.error("TikNation: account configuration is missing.");
    return false;
  }
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    accountSdkFailure = "TikNation loaded the page, but its account library did not initialize.";
    console.error("TikNation: Supabase browser library did not expose createClient.");
    return false;
  }
  try {
    supabaseClient = window.supabase.createClient(window.TIKNATION_SUPABASE_URL, window.TIKNATION_SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: "sb-mekzfezaefcimxncklfj-auth-token"
      }
    });
    window.__TIKNATION_SUPABASE_CLIENT = supabaseClient;
    supabaseClient.auth.onAuthStateChange((event, session) => {
      authStateRevision += 1;
      if (session?.user) {
        if (currentUser?.id !== session.user.id) currentProfile = null;
        currentUser = session.user;
      } else if (event === "SIGNED_OUT") {
        currentUser = null;
        currentProfile = null;
        creatorWorks = [];
        creatorPublishedTotal = creatorFollowerTotal = creatorFollowingTotal = creatorLikeTotal = 0;
        creatorPortfolioError = "";
      }
      updateAccountUI();
      window.refreshTikNationVipAgeGate?.();
      if (document.body.dataset.currentPage === "creator-network") Promise.resolve().then(loadCreatorNetwork);
      if (session?.user) {
        Promise.resolve().then(async () => {
          if (!currentProfile || currentProfile.id !== session.user.id) {
            try { await loadOrCreateProfile(session.user); }
            catch (error) { console.error("TikNation profile could not load:", error); }
          }
          await Promise.all([loadNotifications(), loadCreatorPortfolio()]);
        });
      } else if (event === "SIGNED_OUT") {
        renderNotificationBadge(0);
        Promise.resolve().then(loadCreatorPortfolio);
      }
      if (event === "PASSWORD_RECOVERY") {
        const dialog = $("#password-reset-dialog");
        if (dialog && !dialog.open) dialog.showModal();
      }
      Promise.resolve().then(loadCommunities);
      if (document.body.dataset.currentPage === "settings") syncTikNationSettings();
    });
    refreshSession();
    accountSdkFailure = "";
    return true;
  } catch (error) {
    accountSdkFailure = "TikNation found its account library, but could not initialize the account client (" + (error?.name || "initialization error") + ").";
    console.error("TikNation account service could not initialize:", error);
    toast("Account features are temporarily unavailable. You can still explore TikNation.");
    return false;
  }
}
let currentUser = null;
let currentProfile = null;
let authStateRevision = 0;
let authMode = "signin";
let accountSdkReady = Promise.resolve(false);

function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === "signup";
  $("#auth-title").textContent = signup ? "Create your account" : "Welcome back";
  $("#auth-intro").textContent = signup ? "Join TikNation is invite-only during beta. Enter your invitation code and date of birth to create an account (13+)." : "Sign in to share creations and make your profile yours.";
  $("#signup-fields").classList.toggle("hidden", !signup);
  $("#auth-submit").textContent = signup ? "Create account ↗" : "Sign in ↗";
  $("#auth-switch-copy").textContent = signup ? "Already part of TikNation?" : "New to TikNation?";
  $("#auth-switch").textContent = signup ? "Sign in" : "Create an account";
  $("#auth-password").autocomplete = signup ? "new-password" : "current-password";
  $("#auth-password").minLength = signup ? 8 : 0;
  $("#auth-message").textContent = "";
  $("#auth-message").classList.remove("error");
}
function openAuthDialog() { setAuthMode("signin"); $("#auth-dialog").showModal(); }
function applyCreatorAvatar(element, name, imageUrl) {
  if (!element) return;
  const initial = (name.trim()[0] || "T").toUpperCase();
  element.textContent = initial;
  element.style.backgroundImage = "";
  element.classList.remove("has-profile-photo");
  if (!imageUrl) return;
  try {
    const url = new URL(imageUrl);
    if (url.protocol !== "https:") return;
    element.textContent = "";
    element.style.backgroundImage = `url("${url.href.replaceAll('"', "%22")}")`;
    element.classList.add("has-profile-photo");
  } catch {}
}
async function loadProfileVerificationBadge(){
  const target=$("#profile-verification-badges");if(!target)return;target.innerHTML="";
  if(!supabaseClient||!currentProfile?.username)return;
  const result=await supabaseClient.from("public_verified_creators").select("category,verification_type,presence").ilike("username",currentProfile.username).maybeSingle();
  if(result.error||!result.data)return;
  const key=String(result.data.category||"verified_identity").toLowerCase().replace(/[\s-]+/g,"_");
  const badges={founder:{label:"Founder",icon:"✦",cls:"founder"},verified_identity:{label:"Verified Identity",icon:"🔷",cls:"identity"},verified:{label:"Verified Identity",icon:"🔷",cls:"identity"},celebrity:{label:"Celebrity",icon:"🌟",cls:"celebrity"},actor_actress:{label:"Actor / Actress",icon:"🎭",cls:"actor"},public_figure:{label:"Public Figure",icon:"⭐",cls:"public-figure"},featured_creator:{label:"Featured Creator",icon:"🎨",cls:"creator"},creator:{label:"Featured Creator",icon:"🎨",cls:"creator"},business:{label:"Business",icon:"🏢",cls:"business"},official_organization:{label:"Official Organization",icon:"🏛️",cls:"official"},community_partner:{label:"Community Partner",icon:"🤝",cls:"partner"},musician_artist:{label:"Musician / Artist",icon:"🎵",cls:"musician"},athlete:{label:"Athlete / Sports Figure",icon:"🏅",cls:"athlete"},author_writer:{label:"Author / Writer",icon:"📚",cls:"author"},journalist_media:{label:"Journalist / Media",icon:"📰",cls:"journalist"},educator:{label:"Educator",icon:"🎓",cls:"educator"},nonprofit_charity:{label:"Nonprofit / Charity",icon:"💚",cls:"nonprofit"},public_service:{label:"Public Service",icon:"🏛️",cls:"public-service"}};
  const badge=badges[key]||{label:"Verified",icon:"🔷",cls:"identity"};const chip=document.createElement("span");chip.className="profile-verification-badge badge-"+badge.cls;chip.textContent=badge.icon+" "+badge.label;chip.title="TikNation "+badge.label+" badge";target.appendChild(chip);
}
function updateAccountUI() {
  const authButton = $("#auth-open");
  if (authButton) {
    authButton.classList.remove("hidden");
    authButton.textContent = currentUser ? "Sign out" : "Sign in";
  }
  $("#sign-out")?.classList.toggle("hidden", !currentUser);
  $("#edit-profile")?.classList.toggle("hidden", !currentUser || !currentProfile || currentProfile.id !== currentUser.id);

  const badgeTarget = $("#profile-verification-badges");
  if (badgeTarget) badgeTarget.innerHTML = "";

  if (currentUser && currentProfile && currentProfile.id === currentUser.id) {
    const name = currentProfile.display_name || currentProfile.username || "Creator";
    $("#profile-display-name").textContent = name;
    $("#profile-username").textContent = "@" + currentProfile.username + " · Creator";
    $("#profile-bio").textContent = currentProfile.bio || "Making things, meeting people, and creating the impossible. ✨";
    const aboutBio = $("#profile-about-bio");
    const aboutUsername = $("#profile-about-username");
    const aboutAccount = $("#profile-about-account");
    if (aboutBio) aboutBio.textContent = currentProfile.bio || "This creator is finding new ways to make, share, and connect.";
    if (aboutUsername) aboutUsername.textContent = "@" + currentProfile.username;
    if (aboutAccount) aboutAccount.textContent = "TikNation member";
    applyCreatorAvatar($("#profile-avatar"), name, currentProfile.avatar_url);
    applyCreatorAvatar($("#profile-open"), name, currentProfile.avatar_url);
    loadProfileVerificationBadge();
  } else if (currentUser) {
    const metadata = currentUser.user_metadata || {};
    const fallback = metadata.display_name || metadata.username || currentUser.email?.split("@")[0] || "TikNation member";
    const username = String(metadata.username || currentUser.email?.split("@")[0] || "member").replace(/[^a-zA-Z0-9_.]/g, "").slice(0, 24) || "member";
    $("#profile-display-name").textContent = fallback;
    $("#profile-username").textContent = "@" + username + " · Profile unavailable";
    $("#profile-bio").textContent = "Your account is signed in, but your creator profile has not loaded yet.";
    const aboutBio = $("#profile-about-bio");
    const aboutUsername = $("#profile-about-username");
    const aboutAccount = $("#profile-about-account");
    if (aboutBio) aboutBio.textContent = "Your account is signed in. Profile details are temporarily unavailable.";
    if (aboutUsername) aboutUsername.textContent = "@" + username;
    if (aboutAccount) aboutAccount.textContent = "Signed-in account · profile unavailable";
    applyCreatorAvatar($("#profile-avatar"), fallback, "");
    applyCreatorAvatar($("#profile-open"), fallback, "");
  } else {
    $("#profile-display-name").textContent = "MattOnLive";
    $("#profile-username").textContent = "@MattOnLive · Preview profile";
    $("#profile-bio").textContent = "Making things, meeting people, and creating the impossible. ✨";
    const aboutBio = $("#profile-about-bio");
    const aboutUsername = $("#profile-about-username");
    const aboutAccount = $("#profile-about-account");
    if (aboutBio) aboutBio.textContent = "Making things, meeting people, and creating the impossible. ✨";
    if (aboutUsername) aboutUsername.textContent = "@MattOnLive";
    if (aboutAccount) aboutAccount.textContent = "Preview profile";
    applyCreatorAvatar($("#profile-avatar"), "MattOnLive", "");
    applyCreatorAvatar($("#profile-open"), "MattOnLive", "");
  }
  if (document.body.dataset.currentPage === "settings") loadVerificationPanel();
}
async function loadOrCreateProfile(user, preferredUsername) {
  const read = await supabaseClient.from("profiles").select("id,username,display_name,bio,avatar_url,security_state").eq("id", user.id).maybeSingle();
  if (read.error) throw read.error;
  if (read.data) { if(read.data.security_state && read.data.security_state!=="active"){await supabaseClient.auth.signOut();currentUser=null;currentProfile=null;updateAccountUI();toast("This TikNation account is currently restricted. Contact TikNation Support.");return null;} currentProfile = read.data; updateAccountUI(); return read.data; }
  const raw = preferredUsername || user.user_metadata?.username || user.email?.split("@")[0] || "creator";
  const username = raw.toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 24) || "creator";
  const display_name = user.user_metadata?.display_name || raw;
  const created = await supabaseClient.from("profiles").insert({ id: user.id, username, display_name, bio: "" }).select("id,username,display_name,bio,avatar_url,security_state").single();
  if (created.error) throw created.error;
  currentProfile = created.data; updateAccountUI(); return created.data;
}
function mapRemotePost(p) {
  return { id:p.id, user_id:p.user_id, created_at:p.created_at||null, name:p.username || "TikNation creator", initial:(p.username || "T")[0].toUpperCase(), caption:p.description || p.title || "Shared a new creation.", media_url:p.media_url||"", media_type:p.media_type||"", emoji:"✨", art:"art-b", likes:0, category:p.content_category||p.creative_realm||"general", liked:false, remote:true };
}
let homeFeedMode="for-you";
async function setHomeFeedMode(mode){
  homeFeedMode=mode==="following"?"following":"for-you";
  document.querySelectorAll("[data-feed-mode]").forEach(button=>{
    const active=button.dataset.feedMode===homeFeedMode;
    button.classList.toggle("is-active",active);
    button.setAttribute("aria-pressed",String(active));
  });
  if(homeFeedMode==="for-you"){
    $("#feed-mode-status").textContent="Discover fresh creations from across TikNation.";
    $("#home-feed").innerHTML=posts.map(postCard).join("");
  }else await loadFollowingFeed();
}
async function loadFollowingFeed(){
  const feed=$("#home-feed"),status=$("#feed-mode-status");
  if(!currentUser){
    status.textContent="Sign in to see posts from creators you follow.";
    feed.innerHTML='<div class="feed-empty"><span>♡</span><strong>Your Following feed starts here.</strong><p>Sign in, follow creators you love, and their published posts will appear here.</p><button type="button" class="primary-button" id="feed-signin">Sign in to continue</button></div>';
    $("#feed-signin")?.addEventListener("click",()=>{openAuthDialog();setAuthMode("signin")});
    return;
  }
  const userId=currentUser.id;
  status.textContent="Finding the creators you follow…";
  feed.innerHTML='<p class="feed-loading">Loading your Following feed…</p>';
  const follows=await supabaseClient.from("follows").select("following_id").eq("follower_id",userId);
  if(currentUser?.id!==userId||homeFeedMode!=="following")return;
  if(follows.error){status.textContent="Your Following feed could not be loaded.";feed.innerHTML='<p class="feed-loading">Please refresh and try again.</p>';return;}
  const ids=(follows.data||[]).map(row=>row.following_id).filter(Boolean);
  if(!ids.length){
    status.textContent="Your feed is ready when you are.";
    feed.innerHTML='<div class="feed-empty"><span>✦</span><strong>You haven’t followed anyone yet.</strong><p>Visit Discover, open a creator’s profile, and tap Follow. Their new posts will show up here.</p><button type="button" class="primary-button" id="feed-discover">Discover creators ↗</button></div>';
    $("#feed-discover")?.addEventListener("click",()=>go("discover"));
    return;
  }
  const result=await supabaseClient.from("creator_posts").select("id,created_at,user_id,username,title,description,media_url,media_type").eq("status","published").in("user_id",ids).order("created_at",{ascending:false}).limit(30);
  if(currentUser?.id!==userId||homeFeedMode!=="following")return;
  if(result.error){status.textContent="Posts from followed creators could not be loaded.";feed.innerHTML='<p class="feed-loading">Please refresh and try again.</p>';return;}
  const rows=(result.data||[]).map(mapRemotePost);
  status.textContent=rows.length?"The latest posts from creators you follow.":"The creators you follow haven’t published anything yet.";
  feed.innerHTML=rows.length?rows.map(postCard).join(""):'<div class="feed-empty"><span>🌱</span><strong>Your feed is all caught up.</strong><p>When creators you follow publish new posts, they’ll appear here.</p><button type="button" class="outline-button" id="feed-discover">Discover more creators</button></div>';
  $("#feed-discover")?.addEventListener("click",()=>go("discover"));
}
async function loadRemotePosts() {
  if (!supabaseClient) {
    posts=[];
    if(homeFeedMode==="for-you")renderPosts();
    return;
  }
  try {
    const result = await supabaseClient.from("creator_posts").select("id,created_at,user_id,username,title,description,media_url,media_type,content_category,creative_realm").eq("status", "published").order("created_at", { ascending:false }).limit(30);
    if (result.error) throw result.error;
    posts=(result.data||[]).map(mapRemotePost);
    const ids=posts.filter(p=>p.remote&&p.id).map(p=>p.id);
    if(ids.length){
      const [likes,comments]=await Promise.all([
        supabaseClient.from("post_likes").select("post_id,user_id").in("post_id",ids),
        supabaseClient.from("post_comments").select("post_id").in("post_id",ids)
      ]);
      const likeCounts=new Map(),mine=new Set(),commentCounts=new Map();
      if(!likes.error)(likes.data||[]).forEach(row=>{likeCounts.set(row.post_id,(likeCounts.get(row.post_id)||0)+1);if(currentUser&&row.user_id===currentUser.id)mine.add(row.post_id)});
      if(!comments.error)(comments.data||[]).forEach(row=>commentCounts.set(row.post_id,(commentCounts.get(row.post_id)||0)+1));
      posts.forEach(p=>{if(p.remote&&p.id){if(!likes.error){p.likes=likeCounts.get(p.id)||0;p.liked=mine.has(p.id)}if(!comments.error)p.comments=commentCounts.get(p.id)||0}});
    }
    if(homeFeedMode==="for-you")renderPosts();
    else renderDiscoverFeed();
  } catch(error) {
    console.warn("TikNation community feed could not load:",error?.message||error);
    posts=[];
    const message='<div class="feed-empty"><span>☁</span><strong>The community feed could not load.</strong><p>Check your connection and try again. Your account and saved posts have not been changed.</p><button type="button" class="outline-button" id="feed-retry">Try again ↻</button></div>';
    if(homeFeedMode==="for-you")$("#home-feed").innerHTML=message;
    $("#discover-feed").innerHTML=message;
    $("#feed-retry")?.addEventListener("click",loadRemotePosts);
  }
}
async function logFounderSessionEnd() {
  if (!supabaseClient || !currentUser || String(currentUser.email || "").toLowerCase() !== "tiknationstudio@gmail.com") return;
  try {
    await supabaseClient.functions.invoke("tiknation-command-center", { body: { action: "record_session_end" } });
  } catch (error) {
    console.warn("Founder session end could not be recorded:", error?.message || "unknown");
  }
}
async function refreshSession() {
  if (!supabaseClient) { $("#auth-open").disabled = false; $("#auth-open").textContent = "Sign in"; return; }
  const revisionAtStart = authStateRevision;
  const result = await supabaseClient.auth.getSession();
  if (result.error) { console.warn(result.error.message); return; }
  const sessionUser = result.data.session?.user || null;
  // Do not let an older startup lookup resurrect an account after a newer
  // SIGNED_OUT event, or replace a more recent account switch.
  if (revisionAtStart !== authStateRevision && (!sessionUser || currentUser?.id !== sessionUser.id)) return;
  if (sessionUser) {
    if (currentUser?.id !== sessionUser.id) currentProfile = null;
    currentUser = sessionUser;
  }
  if (currentUser) {
    try { await loadOrCreateProfile(currentUser); }
    catch (error) { console.error(error); toast("Signed in, but your profile could not load. Your account remains signed in."); }
  }
  updateAccountUI();
  if(currentUser)loadNotifications();else renderNotificationBadge(0);
  await loadRemotePosts();
  await loadCreatorPortfolio();
  await loadCommunities();
}
async function openProfileEditor() {
  if (!currentUser || !currentProfile) { openAuthDialog(); return; }
  $("#edit-display-name").value = currentProfile.display_name || "";
  $("#edit-bio").value = currentProfile.bio || "";
  $("#edit-avatar-url").value = currentProfile.avatar_url || "";
  $("#profile-message").textContent = "";
  $("#profile-dialog").showModal();
}
$("#auth-open").addEventListener("click", async () => {
  if (!currentUser) { openAuthDialog(); return; }
  if (!supabaseClient) { toast("The account service is reconnecting. Please try again."); return; }
  const button = $("#auth-open");
  button.disabled = true;
  try {
    await logFounderSessionEnd();
    const result = await supabaseClient.auth.signOut();
    if (result.error) throw result.error;
    currentUser = null;
    currentProfile = null;
    creatorWorks=[];renderCreatorPortfolio();
    updateAccountUI();
    toast("You've signed out.");
  } catch (error) {
    toast(error.message || "Sign out failed. Please try again.");
  } finally {
    button.disabled = false;
  }
});
$("#auth-open").dataset.tiknationAuthBound = "true";
$("#auth-close").addEventListener("click", () => $("#auth-dialog").close());
$("#auth-switch").addEventListener("click", () => setAuthMode(authMode === "signin" ? "signup" : "signin"));
$("#auth-form").dataset.tiknationSubmitBound = "true";
$("#auth-form").addEventListener("submit", async event => {
  event.__tiknationAuthHandled = true;
  event.preventDefault();
  const button = $("#auth-submit");
  const message = $("#auth-message");
  const submitLabel = authMode === "signup" ? "Create account ↗" : "Sign in ↗";
  if (button.disabled) return;
  button.disabled = true;
  button.textContent = "Connecting…";
  message.textContent = "Connecting securely to TikNation…";
  message.classList.remove("error");
  try {
    if (!supabaseClient) {
      const ready = await Promise.race([
        accountSdkReady,
        new Promise(resolve => setTimeout(() => resolve(false), 15000))
      ]);
      if (!ready || !supabaseClient) {
        throw new Error(accountSdkFailure || "The account service is taking too long to respond. Please refresh and try again.");
      }
    }
    const email = $("#auth-email").value.trim();
    const password = $("#auth-password").value;
    button.textContent = "Please wait…";
    message.textContent = authMode === "signup" ? "Creating your account…" : "Signing you in…";
    if (authMode === "signup") {
      const username = $("#auth-username").value.trim();
      const display_name = $("#auth-display-name").value.trim() || username;
      if (!/^[A-Za-z0-9_.]{3,24}$/.test(username)) throw new Error("Choose a username with 3–24 letters, numbers, dots, or underscores.");
      const date_of_birth = $("#auth-date-of-birth").value;
      const beta_invite_code = $("#auth-beta-invite").value.trim();
      if (!date_of_birth) throw new Error("Enter your date of birth to confirm age eligibility.");
      const birthDate = new Date(date_of_birth + "T00:00:00");
      const minimumBirthDate = new Date();
      minimumBirthDate.setHours(0, 0, 0, 0);
      minimumBirthDate.setFullYear(minimumBirthDate.getFullYear() - 13);
      if (!Number.isFinite(birthDate.getTime()) || birthDate > minimumBirthDate) throw new Error("TikNation accounts are available from age 13.");
      const normalizedInvite = beta_invite_code.replace(/[^A-Za-z0-9]/g, "");
      if (normalizedInvite.length < 24 || normalizedInvite.length > 64) throw new Error("Enter the valid beta invitation code you received.");
      const result = await supabaseClient.auth.signUp({ email, password, options:{ data:{ username, display_name, date_of_birth, beta_invite_code } } });
      if (result.error) throw result.error;
      if (result.data.session && result.data.user) {
        currentUser = result.data.user;
        const profile = await loadOrCreateProfile(result.data.user, username);
        if (!profile) throw new Error("Your account was created, but your creator profile could not load. Please try signing in again.");
        updateAccountUI();
        $("#auth-dialog").close();
        toast("Welcome to TikNation!");
      } else {
        message.textContent = "Check your email for the confirmation link. After confirming, come back and sign in.";
      }
    } else {
      const result = await supabaseClient.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (!result.data?.user || !result.data?.session) {
        throw new Error("TikNation did not receive a complete sign-in session. Please try again.");
      }
      // Confirm the session was actually saved before dismissing the sign-in
      // dialog. This catches storage/session failures instead of silently
      // returning the person to Home as a signed-out guest.
      const persisted = await supabaseClient.auth.getSession();
      if (persisted.error) throw persisted.error;
      if (!persisted.data?.session?.user || persisted.data.session.user.id !== result.data.user.id) {
        throw new Error("Your password was accepted, but TikNation couldn't keep your sign-in session. Please try again.");
      }
      currentUser = persisted.data.session.user;
      updateAccountUI();
      const profile = await loadOrCreateProfile(currentUser);
      if (!profile || !currentUser) {
        message.textContent = "This account could not be signed in. If you believe this is a mistake, please contact TikNation Support.";
        message.classList.add("error");
        return;
      }
      $("#auth-dialog").close();
      toast("You're signed in. Welcome back!");
    }
    await loadRemotePosts();
    await loadCreatorPortfolio();
  } catch (error) {
    message.textContent = error?.message || "We couldn't complete that request. Please try again.";
    message.classList.add("error");
  } finally {
    button.disabled = false;
    button.textContent = submitLabel;
  }
});
$("#profile-close").addEventListener("click", () => $("#profile-dialog").close());
$("#profile-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser || !supabaseClient) {
    $("#profile-message").textContent = "Sign in again before saving your profile.";
    $("#profile-message").classList.add("error");
    return;
  }
  const display_name = $("#edit-display-name").value.trim();
  const bio = $("#edit-bio").value.trim();
  const rawAvatar = $("#edit-avatar-url").value.trim();
  const message = $("#profile-message");
  const submit = $("#profile-form").querySelector('button[type="submit"]');
  if (!display_name) {
    message.textContent = "Please add a display name before saving.";
    message.classList.add("error");
    $("#edit-display-name").focus();
    return;
  }
  let avatar_url = null;
  if (rawAvatar) {
    try {
      const parsed = new URL(rawAvatar);
      if (parsed.protocol !== "https:") throw new Error();
      avatar_url = parsed.href;
    } catch {
      message.textContent = "Please enter a valid HTTPS image link, or leave the field blank.";
      message.classList.add("error");
      $("#edit-avatar-url").focus();
      return;
    }
  }
  if (submit) { submit.disabled = true; submit.textContent = "Saving…"; }
  message.textContent = "Saving your profile…";
  message.classList.remove("error");
  try {
    const result = await supabaseClient.from("profiles")
      .update({ display_name, bio, avatar_url })
      .eq("id", currentUser.id)
      .select("id,username,display_name,bio,avatar_url")
      .single();
    if (result.error) throw result.error;
    currentProfile = result.data;
    updateAccountUI();
    $("#profile-dialog").close();
    toast("Your profile has been updated.");
  } catch (error) {
    message.textContent = error?.message || "Your profile could not be saved. Check your connection and try again.";
    message.classList.add("error");
  } finally {
    if (submit) { submit.disabled = false; submit.textContent = "Save profile ↗"; }
  }
});
$("#sign-out").addEventListener("click", async () => {
  if (!supabaseClient) return;
  await logFounderSessionEnd();
  const result = await supabaseClient.auth.signOut();
  if (result.error) { toast(result.error.message); return; }
  currentUser = null; currentProfile = null; creatorWorks=[];renderCreatorPortfolio(); updateAccountUI(); toast("You've signed out.");
});
function loadTikNationAccountSdk(index = 0) {
  if (window.supabase && window.supabase.createClient) {
    initializeSupabase();
    return Promise.resolve(!!supabaseClient);
  }
  // Prefer the version-pinned, same-origin browser bundle. CDNs remain fallback only.
  const sources = [
    "./vendor/supabase.js",
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js",
    "https://unpkg.com/@supabase/supabase-js@2.120.0/dist/umd/supabase.js"
  ];
  if (index >= sources.length) {
    const message = $("#auth-message");
    if (message) message.textContent = "The account library could not load. Check your connection and refresh TikNation.";
    accountSdkFailure = "TikNation could not load its account library from the local copy or either backup CDN. The page itself loaded, but the account library did not.";
    console.error("TikNation: local and backup account-library sources failed.");
    return Promise.resolve(false);
  }
  return new Promise(resolve => {
    const script = document.createElement("script");
    script.src = sources[index];
    script.async = true;
    script.onload = () => {
      if (window.supabase && typeof window.supabase.createClient === "function") {
        const initialized = initializeSupabase();
        resolve(!!initialized && !!supabaseClient);
      } else {
        accountSdkFailure = "The account library downloaded, but did not expose the expected browser client. Trying the backup source…";
        script.remove();
        resolve(loadTikNationAccountSdk(index + 1));
      }
    };
    script.onerror = () => {
      accountSdkFailure = "TikNation could not download its account library. Trying the backup source…";
      script.remove();
      resolve(loadTikNationAccountSdk(index + 1));
    };
    document.head.appendChild(script);
  });
}
accountSdkReady = loadTikNationAccountSdk();

/* Local display preferences and settings screen */
function syncTikNationSettings(){
  const reduced=localStorage.getItem("tiknation-reduced-motion")==="true";
  const contrast=localStorage.getItem("tiknation-extra-contrast")==="true";
  document.body.classList.toggle("reduce-motion",reduced);
  document.body.classList.toggle("extra-contrast",contrast);
  const motion=$("#setting-reduced-motion"),contrastInput=$("#setting-contrast");
  if(motion)motion.checked=reduced;
  if(contrastInput)contrastInput.checked=contrast;
  const status=$("#settings-account-status"),pill=$("#settings-status-pill"),email=$("#settings-account-email");
  if(status)status.textContent=currentUser?"You're signed in. Your account is connected.":"You're browsing TikNation as a guest.";
  if(email)email.textContent=currentUser?(currentUser.email||"Email address unavailable"):"Sign in to view your account email.";
  if(pill){pill.textContent=currentUser?"Connected":"Guest";pill.style.background=currentUser?"#e5f8ed":"#fff0dc";pill.style.color=currentUser?"#42886b":"#a36b39"}
  const reset=$("#settings-reset-password");
  if(reset){reset.disabled=!currentUser;reset.title=currentUser?"Send a password reset link to your account email":"Sign in to manage your password"}
  const deleteButton=$("#settings-delete-account"),managementStatus=$("#settings-management-status");
  if(deleteButton){deleteButton.disabled=true;deleteButton.title="Secure account deletion is not available yet"}
  if(managementStatus)managementStatus.textContent=currentUser?"Secure account deletion is still being built and is not available yet. Your account remains active.":"Sign in to manage your account.";
  if(document.body.dataset.currentPage==="settings"){loadBlockedAccounts();loadAccountPreferences();}
}

/* Account-owned privacy and notification preferences */
const PRIVACY_DEFAULTS={private_account:false,spam_filter_level:"standard",who_can_message:"everyone",searchable:true,activity_visible:true,allow_mentions:true,show_mature_content_when_available:false,preferred_topics:[],hide_sensitive_content:true,reduce_repeated_topics:false,autoplay_videos:false,captions_enabled:true,preferred_language:"en",show_followers:true,show_following:true,who_can_comment:"everyone",who_can_tag:"everyone",require_tag_approval:false,allow_content_downloads:false,allow_reposts:true,allow_content_remix:false};
const NOTIFICATION_DEFAULTS={likes:true,comments:true,follows:true,messages:true,appeal_updates:true,creator_updates:true,sounds:true,event_reminders:true};
let privacyPreferences={...PRIVACY_DEFAULTS},notificationPreferences={...NOTIFICATION_DEFAULTS},preferenceLoadUserId="",preferenceSaveQueue=Promise.resolve();
function renderAccountPreferences(){
  document.querySelectorAll("[data-privacy-setting]").forEach(control=>{const key=control.dataset.privacySetting;control.disabled=!currentUser;if(control.type==="checkbox")control.checked=!!privacyPreferences[key];else control.value=privacyPreferences[key]||"everyone"});
  document.querySelectorAll("[data-notification-setting]").forEach(control=>{control.disabled=!currentUser;control.checked=!!notificationPreferences[control.dataset.notificationSetting]});
  const p=$("#privacy-save-status"),n=$("#notification-save-status");
  if(p)p.textContent=currentUser?"Privacy settings are connected to your account. Changes save automatically.":"Sign in to manage account privacy.";
  if(n)n.textContent=currentUser?"Notification preferences are connected to your account. Changes save automatically.":"Sign in to manage notification preferences.";
}
async function loadAccountPreferences(){
  if(!currentUser||!supabaseClient){preferenceLoadUserId="";privacyPreferences={...PRIVACY_DEFAULTS};notificationPreferences={...NOTIFICATION_DEFAULTS};renderAccountPreferences();return}
  if(preferenceLoadUserId===currentUser.id)return;
  const uid=currentUser.id;preferenceLoadUserId=uid;
  const [privacyResult,notificationResult]=await Promise.all([
    supabaseClient.from("tiknation_privacy_settings").select("*").eq("user_id",uid).maybeSingle(),
    supabaseClient.from("notification_preferences").select("*").eq("user_id",uid).maybeSingle()
  ]);
  if(!currentUser||currentUser.id!==uid)return;
  if(privacyResult.error){$("#privacy-save-status").textContent="Could not load privacy settings. Please refresh.";console.warn(privacyResult.error.message)}
  else privacyPreferences={...PRIVACY_DEFAULTS,...(privacyResult.data||{})};
  if(notificationResult.error){$("#notification-save-status").textContent="Could not load notification preferences. Please refresh.";console.warn(notificationResult.error.message)}
  else notificationPreferences={...NOTIFICATION_DEFAULTS,...(notificationResult.data||{})};
  renderAccountPreferences();
}
function saveAccountPreference(table,payload,status){
  if(!currentUser||!supabaseClient){toast("Sign in to save this setting.");return}
  const uid=currentUser.id;
  const snapshot={...payload,user_id:uid,updated_at:new Date().toISOString()};
  const message=$(status);if(message)message.textContent="Saving…";
  preferenceSaveQueue=preferenceSaveQueue.then(async()=>{
    if(!currentUser||currentUser.id!==uid)throw new Error("Your account changed before this setting could be saved.");
    const result=await supabaseClient.from(table).upsert(snapshot,{onConflict:"user_id"});
    if(result.error)throw result.error;
    if(message&&currentUser?.id===uid)message.textContent="Saved to your account.";
  }).catch(error=>{
    if(message&&currentUser?.id===uid)message.textContent="Couldn't save this change. Please try again.";
    toast(error.message||"Your setting could not be saved.");
    loadAccountPreferences();
  });
}
document.querySelectorAll("[data-privacy-setting]").forEach(control=>control.addEventListener("change",()=>{
  const key=control.dataset.privacySetting;privacyPreferences[key]=control.type==="checkbox"?control.checked:control.value;
  saveAccountPreference("tiknation_privacy_settings",privacyPreferences,"#privacy-save-status");
}));
document.querySelectorAll("[data-notification-setting]").forEach(control=>control.addEventListener("change",()=>{
  const key=control.dataset.notificationSetting;notificationPreferences[key]=control.checked;
  saveAccountPreference("notification_preferences",notificationPreferences,"#notification-save-status");
}));

$("#settings-reset-preferences").addEventListener("click",()=>{
  if(!window.confirm("Reset display and profile appearance preferences on this device?"))return;
  ["tiknation-reduced-motion","tiknation-extra-contrast","tiknation-profile-theme","tiknation-profile-banner-style","tiknation-profile-avatar-frame"].forEach(key=>localStorage.removeItem(key));
  applyProfileTheme("sunrise");
  syncTikNationSettings();
  $("#settings-preferences-message").textContent="Your device preferences have been reset.";
  toast("Display and appearance preferences reset.");
});
$("#setting-reduced-motion").addEventListener("change",e=>{localStorage.setItem("tiknation-reduced-motion",String(e.target.checked));syncTikNationSettings();toast(e.target.checked?"Reduced motion enabled.":"Animations restored.")});
$("#setting-contrast").addEventListener("change",e=>{localStorage.setItem("tiknation-extra-contrast",String(e.target.checked));syncTikNationSettings();toast(e.target.checked?"Extra contrast enabled.":"Standard contrast restored.")});
$("#settings-profile").addEventListener("click",()=>{go("profile");openProfileEditor()});
$("#settings-signout").addEventListener("click",()=>{if(currentUser)$("#sign-out").click();else{openAuthDialog();setAuthMode("signin")}});
$("#settings-safety").addEventListener("click",()=>{$("#safety-dialog").showModal();loadMyReportStatus();loadSafetyVolunteerStatus()});
$("#safety-close").addEventListener("click",()=>$("#safety-dialog").close());
$("#safety-dialog").addEventListener("click",event=>{
  const choice=event.target.closest("[data-quiz-answer]");
  if(!choice)return;
  const question=choice.closest(".safety-quiz-question");
  if(!question)return;
  const correct=choice.dataset.quizAnswer===question.dataset.correct;
  const feedback=question.querySelector(".safety-quiz-feedback");
  question.querySelectorAll("[data-quiz-answer]").forEach(button=>{
    button.disabled=true;
    button.classList.toggle("quiz-correct",button.dataset.quizAnswer===question.dataset.correct);
    button.classList.toggle("quiz-incorrect",button===choice&&!correct);
  });
  feedback.textContent=(correct?"✓ Correct. ":"Not quite. ")+question.dataset.explanation;
  feedback.classList.toggle("is-correct",correct);
  feedback.classList.toggle("is-incorrect",!correct);
});

async function loadSafetyVolunteerStatus(){
  const status=$("#safety-volunteer-status"),form=$("#safety-volunteer-form"),submit=$("#safety-volunteer-submit"),withdraw=$("#safety-volunteer-withdraw");
  if(!status||!form)return;
  if(!currentUser||!supabaseClient){status.textContent="Sign in to submit a private volunteer application.";form.querySelectorAll("input,select,button").forEach(el=>{el.disabled=true});return}
  form.querySelectorAll("input,select,button").forEach(el=>{el.disabled=false});
  status.textContent="Checking your private application…";withdraw.classList.add("hidden");
  const result=await supabaseClient.from("safety_media_volunteer_applications").select("id,status,created_at,media_consent,media_types").eq("user_id",currentUser.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(result.error){status.textContent="Your application status is unavailable. Please try again later.";submit.disabled=true;return}
  const row=result.data;
  if(row&&["pending","approved"].includes(row.status)){
    status.textContent="Application received · "+(row.status==="approved"?"Approved for further review":"Awaiting review")+". No media has been authorised for use.";
    form.dataset.applicationId=row.id;submit.disabled=true;withdraw.classList.remove("hidden");
    form.querySelectorAll("input,select").forEach(el=>el.disabled=true);
    if(row.status==="approved")await loadSafetyVolunteerNextSteps(row);
    else {$("#safety-age-verification-card")?.classList.add("hidden");$("#safety-media-release-card")?.classList.add("hidden");}
    return;
  }
  delete form.dataset.applicationId;
  status.textContent=row?.status==="withdrawn"?"Your previous application was withdrawn. Pending age checks are cancelled. Any previously recorded media release is queued for a stop-use review; this does not automatically remove material already published. You may submit a new application if you wish.":row?.status==="rejected"?"Your previous application was not approved. You may contact TikNation support if you believe this was an error.":"No application yet. You can apply privately below.";
  submit.disabled=false;
  form.querySelectorAll("input,select").forEach(el=>el.disabled=false);
  withdraw.classList.add("hidden");
  await loadSafetyVolunteerNextSteps(row);
}
async function loadSafetyVolunteerNextSteps(application){
  const ageCard=$("#safety-age-verification-card"),releaseCard=$("#safety-media-release-card");
  const ageStatus=$("#safety-age-verification-status"),releaseStatus=$("#safety-media-release-status");
  if(!ageCard||!releaseCard)return;
  ageCard.classList.add("hidden");releaseCard.classList.add("hidden");
  if(!currentUser||!application||application.status!=="approved")return;
  ageCard.classList.remove("hidden");
  const age=await supabaseClient.from("safety_volunteer_age_verifications").select("id,status,requested_at,verification_method").eq("application_id",application.id).maybeSingle();
  const ageForm=$("#safety-age-verification-form");
  if(age.error){ageStatus.textContent="Age verification status is unavailable. Refresh and try again.";ageForm.querySelector("button").disabled=true;return}
  if(!age.data){
    ageStatus.textContent="Your application is approved for the next stage. Independent age verification is still required.";
    ageForm.dataset.applicationId=application.id;ageForm.querySelector("button").disabled=false;return;
  }
  ageForm.dataset.applicationId=application.id;ageForm.querySelector("button").disabled=true;
  $("#safety-media-release-form").dataset.applicationId=application.id;
  if(age.data.status==="verified"){
    ageStatus.textContent="Age independently verified. You may now request an individual media release. Project participation still requires separate approval.";
    releaseCard.classList.remove("hidden");await loadSafetyMediaReleaseHistory(application.id);
  }else{
    ageStatus.textContent=age.data.status==="pending"?"Age verification request received. Waiting for private review.":age.data.status==="cancelled"?"This age-verification request was cancelled because its volunteer application is no longer active. Submit a new volunteer application if you wish to be considered again.":"Age verification was not approved. Contact TikNation support for next steps.";
  }
}
$("#safety-age-verification-form")?.addEventListener("submit",async event=>{
  event.preventDefault();const form=event.currentTarget,status=$("#safety-age-verification-status"),button=form.querySelector("button");
  if(!currentUser||!form.dataset.applicationId)return;
  button.disabled=true;status.textContent="Submitting your private age-verification request…";
  const {error}=await supabaseClient.from("safety_volunteer_age_verifications").insert({application_id:form.dataset.applicationId,user_id:currentUser.id});
  if(error){status.textContent=error.code==="23505"?"An age-verification request already exists. Refresh your status.":"Your request could not be submitted. Please try again.";button.disabled=false;return}
  status.textContent="Request received. A founder reviewer will arrange an independent check. Do not send identity documents through TikNation.";
});
async function loadSafetyMediaReleaseHistory(applicationId){
  const list=$("#safety-media-release-history"),status=$("#safety-media-release-status");
  if(!list||!currentUser)return;
  const {data,error}=await supabaseClient.from("safety_media_release_requests").select("id,asset_label,media_type,purpose,audience,channels,requested_start_date,requested_end_date,status,requested_at").eq("application_id",applicationId).order("requested_at",{ascending:false}).limit(20);
  if(error){status.textContent="Your release request history is unavailable.";return}
  if(!data?.length){status.textContent="No asset-specific release requests yet.";list.innerHTML="";return}
  status.textContent=data.length+" individual release request(s). None may be used unless a separate signed release has been reviewed.";
  list.innerHTML=data.map(r=>'<article class="lock-case"><b>'+esc(r.asset_label)+'</b><small>'+esc(r.status.replaceAll("_"," "))+' · '+esc(r.media_type)+' · '+esc(r.requested_start_date)+' to '+esc(r.requested_end_date)+'</small><p>'+esc(r.purpose.replaceAll("_"," "))+' · '+esc(r.audience.replaceAll("_"," "))+'</p>'+(r.status==="pending"?'<button type="button" class="outline-button" data-release-action="withdraw" data-release-id="'+esc(r.id)+'">Withdraw request</button>':r.status==="release_recorded"?'<button type="button" class="outline-button" data-release-action="revoke" data-release-id="'+esc(r.id)+'">Request stop-use</button>':r.status==="revocation_requested"?"<small>Stop-use request awaiting private review.</small>":r.status==="revoked"?"<small>Future use marked stopped.</small>":"")+'</article>').join("");
}
$("#safety-media-release-history")?.addEventListener("click",async event=>{
  const button=event.target.closest("[data-release-action]");if(!button||!currentUser)return;
  const revoke=button.dataset.releaseAction==="revoke",oldStatus=revoke?"release_recorded":"pending",nextStatus=revoke?"revocation_requested":"withdrawn";
  if(!window.confirm(revoke?"Request that TikNation stop future use of this released asset?":"Withdraw this pending asset-specific release request?"))return;
  button.disabled=true;
  const {data,error}=await supabaseClient.from("safety_media_release_requests").update({status:nextStatus}).eq("id",button.dataset.releaseId).eq("user_id",currentUser.id).eq("status",oldStatus).select("id").maybeSingle();
  if(error||!data){button.disabled=false;toast("The release request could not be updated.");return}
  toast(revoke?"Stop-use request submitted.":"Release request withdrawn.");const appId=$("#safety-media-release-form").dataset.applicationId;await loadSafetyMediaReleaseHistory(appId);
});
$("#safety-media-release-form")?.addEventListener("submit",async event=>{
  event.preventDefault();const form=event.currentTarget,status=$("#safety-media-release-status"),button=$("#safety-release-submit");
  if(!currentUser||!form.dataset.applicationId){status.textContent="Complete independent age verification before requesting a release.";return}
  const channels=[...form.querySelectorAll('input[name="safety-release-channel"]:checked')].map(x=>x.value);
  const start=$("#safety-release-start").value,end=$("#safety-release-end").value;
  if(!channels.length){status.textContent="Choose at least one requested placement.";return}
  if(!$("#safety-release-consent").checked){status.textContent="Confirm the separate-release request statement.";return}
  if(!start||!end||end<start){status.textContent="Choose a valid requested usage date range.";return}
  button.disabled=true;status.textContent="Submitting your individual release request…";
  const {error}=await supabaseClient.from("safety_media_release_requests").insert({
    application_id:form.dataset.applicationId,user_id:currentUser.id,
    asset_label:$("#safety-release-asset-label").value.trim(),media_type:$("#safety-release-media-type").value,
    asset_description:$("#safety-release-description").value.trim(),purpose:$("#safety-release-purpose").value,
    audience:$("#safety-release-audience").value,channels,requested_start_date:start,requested_end_date:end,
    consent_to_prepare_release:true,terms_version:"2026-12-15-v1"
  });
  if(error){status.textContent="The release request could not be saved. Check the details and try again.";button.disabled=false;return}
  form.reset();form.dataset.applicationId=form.dataset.applicationId;
  status.textContent="Request received. This is not permission to use the asset. A separate signed release must be completed and reviewed.";
  await loadSafetyMediaReleaseHistory(form.dataset.applicationId);button.disabled=false;
});
$("#safety-volunteer-refresh")?.addEventListener("click",loadSafetyVolunteerStatus);
$("#safety-volunteer-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const form=event.currentTarget,status=$("#safety-volunteer-status"),submit=$("#safety-volunteer-submit");
  if(!currentUser||!supabaseClient){openAuthDialog();setAuthMode("signin");status.textContent="Sign in before applying.";return}
  const adult=$("#safety-volunteer-adult").checked,participation=$("#safety-volunteer-participation").checked,mediaConsent=$("#safety-volunteer-media-consent").checked;
  const mediaTypes=[...form.querySelectorAll('input[name="safety-media-type"]:checked')].map(el=>el.value);
  if(!adult||!participation){status.textContent="Confirm both adult status and voluntary participation to continue.";return}
  if(mediaConsent&&!mediaTypes.length){status.textContent="Choose photo, video, or both before recording optional media-consent intent.";return}
  if(!mediaConsent&&mediaTypes.length){status.textContent="To record selected media types, confirm the separate-release statement—or clear the media selections.";return}
  submit.disabled=true;submit.textContent="Submitting privately…";status.textContent="Saving your consent choices…";
  const result=await supabaseClient.from("safety_media_volunteer_applications").insert({user_id:currentUser.id,adult_attestation:true,participation_consent:true,media_consent:mediaConsent,media_types:mediaConsent?mediaTypes:[],media_purpose:$("#safety-volunteer-purpose").value,consent_version:"2026-12-14-v1",consented_at:new Date().toISOString()}).select("id,status").single();
  if(result.error){status.textContent=result.error.code==="23505"?"You already have an active application. Refresh its status below.":(result.error.message||"Your application could not be saved. Please try again.");submit.disabled=false;submit.textContent="Submit private volunteer application ↗";return}
  status.textContent="Your private application was received. It is now in the private founder review queue. This is an expression of interest only; no activity or media use is authorised.";
  form.dataset.applicationId=result.data.id;submit.textContent="Application received";$("#safety-volunteer-withdraw").classList.remove("hidden");
  form.querySelectorAll("input,select").forEach(el=>el.disabled=true);
});
$("#safety-volunteer-withdraw").addEventListener("click",async()=>{
  const form=$("#safety-volunteer-form"),id=form.dataset.applicationId,status=$("#safety-volunteer-status"),button=$("#safety-volunteer-withdraw");
  if(!currentUser||!id)return;
  if(!window.confirm("Withdraw your volunteer application? This stops it from being considered, cancels any pending age check, and sends any previously recorded media release for a stop-use review. It does not automatically remove material already published."))return;
  button.disabled=true;status.textContent="Withdrawing your application…";
  const result=await supabaseClient.from("safety_media_volunteer_applications").update({status:"withdrawn",withdrawn_at:new Date().toISOString()}).eq("id",id).eq("user_id",currentUser.id).select("id").maybeSingle();
  button.disabled=false;
  if(result.error||!result.data){status.textContent="We couldn't confirm withdrawal. Please refresh and try again.";return}
  form.reset();delete form.dataset.applicationId;await loadSafetyVolunteerStatus();
});

$("#my-report-status-refresh").addEventListener("click",loadMyReportStatus);
$("#safety-dialog").addEventListener("click",event=>{if(event.target===$("#safety-dialog"))$("#safety-dialog").close()});
const previousGo=go;
go=function(page){previousGo(page);if(page==="settings")syncTikNationSettings()};
syncTikNationSettings();


/* Creator profile tabs: keep Creations and About genuinely interactive. */
document.querySelectorAll("[data-profile-tab]").forEach(button => {
  button.addEventListener("click", () => {
    const about = button.dataset.profileTab === "about";
    document.querySelectorAll("[data-profile-tab]").forEach(tab => {
      const selected = tab === button;
      tab.classList.toggle("selected", selected);
      tab.setAttribute("aria-selected", String(selected));
    });
    const portfolio = document.querySelector(".portfolio-panel");
    const aboutPanel = $("#profile-about-panel");
    if (portfolio) portfolio.classList.toggle("hidden", about);
    if (aboutPanel) aboutPanel.classList.toggle("hidden", !about);
  });
});


/* Creator World Studio: editable preview with an explicit device-local draft save. */
(()=>{
 const nameInput=$("#my-world-name"),taglineInput=$("#my-world-tagline"),preview=$("#my-world-preview");
 const saveButton=$("#my-world-save"),status=$("#my-world-save-status");
 if(!nameInput||!taglineInput||!preview||!saveButton||!status)return;
 const themes=["sunrise","ocean","orchid","meadow"];
 const defaults={name:"My Little Universe",tagline:"A place for bright ideas, kind people and a little everyday magic.",theme:"sunrise"};
 let draft={...defaults};
 try{const saved=JSON.parse(localStorage.getItem("tiknation-my-world-draft")||"null");if(saved&&typeof saved==="object")draft={name:typeof saved.name==="string"?saved.name.slice(0,32):defaults.name,tagline:typeof saved.tagline==="string"?saved.tagline.slice(0,90):defaults.tagline,theme:themes.includes(saved.theme)?saved.theme:defaults.theme}}catch{}
 function render(){
  const name=nameInput.value.trim()||defaults.name;
  const tagline=taglineInput.value.trim()||defaults.tagline;
  $("#my-world-preview-name").textContent=name;
  $("#my-world-preview-tagline").textContent=tagline;
  preview.dataset.theme=draft.theme;
  document.querySelectorAll("[data-my-world-theme]").forEach(button=>{
   const active=button.dataset.myWorldTheme===draft.theme;
   button.setAttribute("aria-pressed",String(active));
   button.classList.toggle("selected",active);
  });
 }
 nameInput.value=draft.name===defaults.name?"":draft.name;
 taglineInput.value=draft.tagline===defaults.tagline?"":draft.tagline;
 nameInput.addEventListener("input",render);
 taglineInput.addEventListener("input",render);
 document.querySelectorAll("[data-my-world-theme]").forEach(button=>button.addEventListener("click",()=>{
  draft.theme=themes.includes(button.dataset.myWorldTheme)?button.dataset.myWorldTheme:"sunrise";render();
 }));
 saveButton.addEventListener("click",()=>{
  draft.name=nameInput.value.trim().slice(0,32)||defaults.name;
  draft.tagline=taglineInput.value.trim().slice(0,90)||defaults.tagline;
  try{localStorage.setItem("tiknation-my-world-draft",JSON.stringify(draft));status.textContent="Saved on this device. Your world is still a private draft.";toast("Your world draft is saved on this device.");}
  catch{status.textContent="This browser could not save the draft. Check device storage settings and try again.";}
  render();
 });
 render();
})();
 
/* Creator profile appearance: a device-local visual preference. */
const PROFILE_THEMES = ["sunrise","ocean","orchid","meadow","candy","starlight"];
function applyProfileTheme(theme, announce=false){
  const chosen=PROFILE_THEMES.includes(theme)?theme:"sunrise";
  const profile=$("#page-profile");
  if(profile)profile.dataset.profileTheme=chosen;
  const worldCopy={sunrise:["✦ SUNRISE CREATOR WORLD","BRIGHT IDEAS · WARM BEGINNINGS"],ocean:["✦ OCEAN CREATOR WORLD","MAKE WAVES · SHARE YOUR WORLD"],orchid:["✦ ORCHID CREATOR WORLD","A LITTLE WONDER IN EVERYTHING"],meadow:["✦ MEADOW CREATOR WORLD","GROW IDEAS · SHARE A LITTLE JOY"],candy:["✦ CANDY CREATOR WORLD","COLOR OUTSIDE THE LINES · STAY SWEET"],starlight:["✦ STARLIGHT CREATOR WORLD","DREAM BIG · SHINE YOUR OWN WAY"]};
  const bannerKicker=$("#profile-banner-kicker"),bannerTagline=$("#profile-banner-tagline");
  if(bannerKicker)bannerKicker.textContent=worldCopy[chosen][0];
  if(bannerTagline)bannerTagline.textContent=worldCopy[chosen][1];
  document.querySelectorAll("[data-profile-theme]").forEach(button=>{
    const active=button.dataset.profileTheme===chosen;
    button.classList.toggle("selected",active);
    button.setAttribute("aria-pressed",String(active));
  });
  try{localStorage.setItem("tiknation-profile-theme",chosen)}catch{}
  if(announce)toast("Profile appearance updated.");
}
document.querySelectorAll("[data-profile-theme]").forEach(button=>{
  button.addEventListener("click",()=>applyProfileTheme(button.dataset.profileTheme,true));
});
let savedProfileTheme="sunrise";
try{savedProfileTheme=localStorage.getItem("tiknation-profile-theme")||"sunrise"}catch{}
applyProfileTheme(savedProfileTheme);

const PROFILE_BANNER_STYLES=["sparkle","aurora","confetti"];
function applyProfileBannerStyle(style,announce=false){
 const chosen=PROFILE_BANNER_STYLES.includes(style)?style:"sparkle";
 const profile=$("#page-profile");
 if(profile)profile.dataset.profileBannerStyle=chosen;
 document.querySelectorAll("[data-profile-banner-style]").forEach(button=>{
  const active=button.dataset.profileBannerStyle===chosen;
  button.classList.toggle("selected",active);
  button.setAttribute("aria-pressed",String(active));
 });
 try{localStorage.setItem("tiknation-profile-banner-style",chosen)}catch{}
 if(announce)toast("Banner atmosphere updated.");
}
document.querySelectorAll("[data-profile-banner-style]").forEach(button=>{
 button.addEventListener("click",()=>applyProfileBannerStyle(button.dataset.profileBannerStyle,true));
});
let savedProfileBannerStyle="sparkle";
try{savedProfileBannerStyle=localStorage.getItem("tiknation-profile-banner-style")||"sparkle"}catch{}
applyProfileBannerStyle(savedProfileBannerStyle);

const PROFILE_AVATAR_FRAMES=["none","halo","bloom","orbit"];
function applyProfileAvatarFrame(frame,announce=false){
 const chosen=PROFILE_AVATAR_FRAMES.includes(frame)?frame:"halo";
 const profile=$("#page-profile");
 if(profile)profile.dataset.profileAvatarFrame=chosen;
 document.querySelectorAll("[data-profile-avatar-frame]").forEach(button=>{
  const active=button.dataset.profileAvatarFrame===chosen;
  button.classList.toggle("selected",active);
  button.setAttribute("aria-pressed",String(active));
 });
 try{localStorage.setItem("tiknation-profile-avatar-frame",chosen)}catch{}
 if(announce)toast("Avatar decoration updated.");
}
document.querySelectorAll("[data-profile-avatar-frame]").forEach(button=>{
 button.addEventListener("click",()=>applyProfileAvatarFrame(button.dataset.profileAvatarFrame,true));
});
let savedProfileAvatarFrame="halo";
try{savedProfileAvatarFrame=localStorage.getItem("tiknation-profile-avatar-frame")||"halo"}catch{}
applyProfileAvatarFrame(savedProfileAvatarFrame);

$("#settings-reset-password").addEventListener("click",async()=>{
  if(!currentUser||!currentUser.email){toast("Sign in before requesting a password reset.");openAuthDialog();return}
  if(!supabaseClient){toast("Account security is temporarily unavailable. Please try again.");return}
  const button=$("#settings-reset-password"),original=button.innerHTML;
  button.disabled=true;button.textContent="Sending reset email…";
  try{
    const result=await supabaseClient.auth.resetPasswordForEmail(currentUser.email,{redirectTo:location.origin+location.pathname});
    if(result.error)throw result.error;
    toast("Password reset email sent. Check your inbox.");
  }catch(error){toast(error.message||"We couldn't send the reset email.")}
  finally{button.disabled=false;button.innerHTML=original}
});
$("#settings-delete-account").addEventListener("click",()=>{
  if(!currentUser||!supabaseClient){openAuthDialog();setAuthMode("signin");toast("Sign in to manage your account.");return}
  $("#delete-account-form").reset();
  $("#delete-account-message").textContent="";
  $("#delete-account-message").classList.remove("error");
  $("#delete-account-dialog").showModal();
});
$("#delete-account-close").addEventListener("click",()=>$("#delete-account-dialog").close());
$("#delete-account-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const message=$("#delete-account-message"),button=$("#delete-account-submit");
  const password=$("#delete-account-password").value;
  const confirmation=$("#delete-account-confirmation").value.trim();
  message.textContent="";message.classList.remove("error");
  if(!currentUser||!supabaseClient){message.textContent="Your sign-in session is unavailable. Sign in again.";message.classList.add("error");return}
  if(confirmation!=="DELETE"){message.textContent="Type DELETE exactly as shown to confirm.";message.classList.add("error");return}
  if(!password){message.textContent="Enter your current password to continue.";message.classList.add("error");return}
  const deletedUserId=currentUser.id;
  button.disabled=true;button.textContent="Verifying and deleting…";
  try{
    const result=await supabaseClient.functions.invoke("tiknation-delete-account",{body:{confirmation:"DELETE",password}});
    if(result.error){
      let detail=result.error.message||"Account deletion could not be completed.";
      try{const body=await result.error.context?.json();if(body?.error)detail=body.error}catch{}
      throw new Error(detail);
    }
    if(!result.data?.success)throw new Error(result.data?.error||"TikNation did not confirm account deletion. No success was assumed.");
    try{await supabaseClient.auth.signOut({scope:"local"})}catch{}
    currentUser=null;currentProfile=null;creatorWorks=[];posts=posts.filter(post=>post.user_id!==deletedUserId);
    renderCreatorPortfolio();renderPosts();updateAccountUI();$("#delete-account-dialog").close();syncTikNationSettings();go("home");
    toast("Your TikNation account deletion was confirmed.");
  }catch(error){
    message.textContent=error.message||"Account deletion failed. Your account has not been confirmed as deleted.";
    message.classList.add("error");
  }finally{
    button.disabled=false;button.textContent="Permanently delete account";
  }
});
$("#password-reset-close").addEventListener("click",()=>$("#password-reset-dialog").close());
$("#password-reset-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const password=$("#password-reset-new").value,message=$("#password-reset-message"),button=$("#password-reset-submit");
  message.textContent="";message.classList.remove("error");
  if(password.length<8){message.textContent="Choose a password with at least 8 characters.";message.classList.add("error");return}
  button.disabled=true;button.textContent="Updating…";
  try{
    const result=await supabaseClient.auth.updateUser({password});
    if(result.error)throw result.error;
    const recovery=await supabaseClient.functions.invoke("tiknation-account-safety",{body:{action:"confirm_recovery"}});
    $("#password-reset-form").reset();$("#password-reset-dialog").close();
    if(recovery.data?.success){await supabaseClient.auth.signOut({scope:"local"});toast("Recovery completed. All existing sessions were revoked. Sign in again with your new password.");}
    else toast("Your password has been updated.");
  }catch(error){message.textContent=error.message||"Your password could not be updated.";message.classList.add("error")}
  finally{button.disabled=false;button.textContent="Update password ↗"}
});


/* Community safety: private content reports and account blocking. */
let reportTargetPostId=null;
function openReportDialog(postId){
  if(!currentUser){openAuthDialog();setAuthMode("signin");toast("Sign in to submit a report.");return}
  reportTargetPostId=postId;
  $("#report-form").reset();$("#report-message").textContent="";$("#report-message").classList.remove("error");
  $("#report-dialog").showModal();
}

async function loadMyReportStatus(){
  const host=$("#my-report-status-list"),status=$("#my-report-status-message");
  if(!host||!status)return;
  if(!currentUser||!supabaseClient){
    host.innerHTML='<p class="subcopy">Sign in to privately view reports you have submitted.</p>';
    status.textContent="";return;
  }
  host.innerHTML='<p class="subcopy">Loading your private report status…</p>';status.textContent="";
  const result=await supabaseClient.rpc("tiknation_my_content_report_status",{p_limit:20});
  if(result.error){
    host.innerHTML='<p class="subcopy">Your report status is temporarily unavailable. Please try again.</p>';
    status.textContent="";return;
  }
  const rows=result.data||[];
  if(!rows.length){
    host.innerHTML='<p class="subcopy">You have not submitted any reports yet.</p>';
    return;
  }
  const labels={pending:"Received · awaiting review",reviewed:"Reviewed",dismissed:"Closed"};
  host.innerHTML=rows.map(row=>{
    const label=labels[row.status]||"Received";
    const date=row.created_at?new Date(row.created_at).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}):"Date unavailable";
    return '<article class="my-report-row"><span class="my-report-status">'+escaped(label)+'</span><small>Submitted '+escaped(date)+'</small></article>';
  }).join("");
}
async function loadBlockedAccounts(){
  const host=$("#blocked-accounts-list");if(!host)return;
  if(!currentUser||!supabaseClient){host.innerHTML='<p class="blocked-empty">Sign in to manage blocked accounts.</p>';return}
  host.innerHTML='<p class="blocked-empty">Loading your blocked accounts…</p>';
  const result=await supabaseClient.from("user_blocks").select("blocked_id").eq("blocker_id",currentUser.id).order("created_at",{ascending:false});
  if(result.error){host.innerHTML='<p class="blocked-empty">Your block list could not load. Please try again.</p>';return}
  const ids=(result.data||[]).map(row=>row.blocked_id);
  if(!ids.length){host.innerHTML='<p class="blocked-empty">You have not blocked any creators.</p>';return}
  const profiles=await supabaseClient.from("profiles").select("id,username,display_name").in("id",ids);
  if(profiles.error){host.innerHTML='<p class="blocked-empty">Your blocked accounts could not be displayed.</p>';return}
  const byId=new Map((profiles.data||[]).map(profile=>[profile.id,profile]));
  host.innerHTML=ids.map(id=>{const profile=byId.get(id),label=profile?.display_name||profile?.username||"TikNation creator";return '<div class="blocked-account-row"><span>'+escaped(label)+'</span><button type="button" data-unblock-user="'+escaped(id)+'">Unblock</button></div>'}).join("")||'<p class="blocked-empty">Your blocked accounts could not be displayed.</p>';
}
async function blockCreator(userId,name){
  if(!currentUser){openAuthDialog();setAuthMode("signin");toast("Sign in to block a creator.");return}
  if(userId===currentUser.id){toast("You can't block your own account.");return}
  if(!window.confirm("Block "+(name||"this creator")+"? Their posts will be hidden from your feed."))return;
  const result=await supabaseClient.from("user_blocks").insert({blocker_id:currentUser.id,blocked_id:userId});
  if(result.error&&result.error.code!=="23505"){toast(result.error.message||"This creator could not be blocked.");return}
  posts=posts.filter(post=>post.user_id!==userId);renderPosts();
  creatorWorks=creatorWorks.filter(post=>post.user_id!==userId);renderCreatorPortfolio();
  await loadBlockedAccounts();toast("Creator blocked. Their content will be hidden from your feed.");
}
async function unblockCreator(userId){
  if(!currentUser)return;
  const result=await supabaseClient.from("user_blocks").delete().eq("blocker_id",currentUser.id).eq("blocked_id",userId);
  if(result.error){toast(result.error.message||"This creator could not be unblocked.");return}
  await loadBlockedAccounts();await loadRemotePosts();toast("Creator unblocked.");
}
["#home-feed","#discover-feed"].forEach(selector=>{
  const host=$(selector);if(!host)return;
  host.addEventListener("click",event=>{
    const report=event.target.closest("[data-report-post]");if(report){openReportDialog(report.dataset.reportPost);return}
    const block=event.target.closest("[data-block-user]");if(block){blockCreator(block.dataset.blockUser,block.dataset.blockName);return}
  });
});
$("#blocked-accounts-list").addEventListener("click",event=>{
  const button=event.target.closest("[data-unblock-user]");if(button)unblockCreator(button.dataset.unblockUser);
});
$("#report-close").addEventListener("click",()=>$("#report-dialog").close());
$("#report-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(!currentUser||!supabaseClient||!reportTargetPostId){toast("Sign in and select a post before reporting.");return}
  const reason=$("#report-reason").value,details=$("#report-details").value.trim(),message=$("#report-message"),button=$("#report-submit");
  if(!reason){message.textContent="Choose a reason for this report.";message.classList.add("error");return}
  button.disabled=true;button.textContent="Submitting securely…";message.textContent="";message.classList.remove("error");
  try{
    const result=await supabaseClient.rpc("tiknation_submit_content_report",{p_target_type:"post",p_target_id:reportTargetPostId,p_reason:reason,p_details:details||null});
    if(result.error)throw result.error;
    $("#report-dialog").close();toast("Thank you. Your private report was submitted for review.");loadMyReportStatus();
  }catch(error){message.textContent=error.message||"Your report could not be submitted.";message.classList.add("error")}
  finally{button.disabled=false;button.textContent="Submit private report ↗"}
});




/* Verification Academy: training status and quiz scoring are validated by private database functions. */
(function initVerificationReviewerAcademy(){
 const group=document.getElementById("verification-academy-group"),status=document.getElementById("verification-academy-status"),form=document.getElementById("verification-academy-quiz"),submit=document.getElementById("verification-academy-submit"),result=document.getElementById("verification-academy-result");
 if(!group||!status||!form||!submit||!result)return;
 let access=null,busy=false;
 async function load(){
  group.classList.add("hidden");access=null;
  if(!currentUser||!supabaseClient)return;
  status.textContent="Checking reviewer access and training record…";
  try{
   const response=await supabaseClient.rpc("tiknation_get_verification_reviewer_academy_status");
   if(response.error){status.textContent="The Academy requires an active two-step authenticated session.";return}
   access=response.data||{};
   if(!access.is_reviewer&&!access.is_founder)return;
   group.classList.remove("hidden");
   if(access.is_founder&&!access.is_reviewer){
    status.textContent="Founder preview · reviewer training is available to accounts with an active Verification Reviewer assignment.";
    submit.disabled=true;submit.textContent="Assign a reviewer to begin training";
    return;
   }
   const probation=access.probation_until?new Date(access.probation_until):null;
   const remaining=probation?Math.max(0,Math.ceil((probation.getTime()-Date.now())/86400000)):0;
   if(access.training_passed){
    status.textContent="Academy passed · "+access.score+"/8 · "+(remaining>0?remaining+" day(s) remaining in probation.":"30-day probation complete.");
    result.textContent="✓ Training completion is saved to your private reviewer record.";
    submit.disabled=true;submit.textContent="Academy completed ✓";
   }else{
    status.textContent="Reviewer training required · "+(remaining>0?remaining+" day(s) remaining in probation. Complete the lessons and pass the quiz.":"Your 30-day probation is complete. Pass the quiz to unlock reviews.");
    submit.disabled=false;submit.textContent="Submit academy quiz ↗";
   }
  }catch(error){status.textContent="The Academy could not verify your access. Please refresh and try again.";console.warn("Verification Academy:",error)}
 }
 form.addEventListener("submit",async event=>{
  event.preventDefault();if(busy||!access?.is_reviewer||access.training_passed)return;
  const answers=Array.from({length:8},(_,i)=>form.elements["q"+(i+1)].value);
  if(answers.some(value=>!value)){result.textContent="Please answer all 8 questions before submitting.";return}
  busy=true;submit.disabled=true;submit.textContent="Checking your answers…";result.textContent="";
  try{
   const response=await supabaseClient.rpc("tiknation_submit_verification_reviewer_academy",{p_answers:answers});
   if(response.error){result.textContent=response.error.message||"Your quiz could not be submitted.";return}
   const outcome=response.data||{};
   if(outcome.passed){result.textContent="✓ Passed with "+outcome.score+"/8. Your training record has been saved.";toast("Verification Academy completed!");}
   else{result.textContent="You scored "+outcome.score+"/8. You need at least 7/8 to pass. Review the lessons and try again.";}
   await load();
  }catch(error){result.textContent="Your quiz could not be submitted. Please try again."}
  finally{busy=false;if(!access?.training_passed){submit.disabled=false;submit.textContent="Try the quiz again ↗"}}
 });
 window.TikNationVerificationAcademyRefresh=load;
 if(supabaseClient?.auth?.onAuthStateChange)supabaseClient.auth.onAuthStateChange(()=>load());
 if(currentUser)load();else if(supabaseClient?.auth?.getSession)supabaseClient.auth.getSession().then(({data})=>{currentUser=data?.session?.user||currentUser;if(currentUser)load()});
})();

/* Verification review desk: founder and assigned Verification Reviewers use server-enforced RPCs. */
(function initVerificationReviewDesk(){
 const group=document.getElementById("verification-review-group"),list=document.getElementById("verification-review-list"),summary=document.getElementById("verification-review-summary"),refresh=document.getElementById("verification-review-refresh");
 if(!group||!list||!summary||!refresh)return;
 const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
 const safeHttps=value=>{try{const u=new URL(String(value||""));return u.protocol==="https:"?u.href:"#"}catch{return "#"}};
 const labels={verified_identity:"Verified Identity",celebrity:"Celebrity",actor_actress:"Actor / Actress",public_figure:"Public Figure",featured_creator:"Featured Creator",creator:"Creator",business:"Business",official_organization:"Official Organization",community_partner:"Community Partner",musician_artist:"Musician / Artist",athlete:"Athlete / Sports Figure",author_writer:"Author / Writer",journalist_media:"Journalist / Media",educator:"Educator",nonprofit_charity:"Nonprofit / Charity",public_service:"Public Service"};
 let allowed=false,loading=false;
 async function load(){
  if(loading)return;loading=true;allowed=false;
  if(!currentUser||!supabaseClient){group.classList.add("hidden");loading=false;return}
  group.classList.add("hidden");summary.textContent="Checking secure reviewer access…";
  try{
   const assurance=await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
   const founderAccount=String(currentUser.email||"").toLowerCase()==="tiknationstudio@gmail.com";
   if(assurance.error||assurance.data?.currentLevel!=="aal2"||(founderAccount&&window.TikNationFounderFreshMfaVerified!==true)){summary.textContent="Verification review requires a fresh founder authenticator check or reviewer two-step authentication.";loading=false;return}
   const result=await supabaseClient.rpc("tiknation_list_verification_applications");
   if(result.error){summary.textContent=result.error.message?.includes("Verification Academy")?"Complete the Verification Academy and 30-day probation before reviewing applications.":"No active Verification Reviewer assignment was found.";loading=false;return}
   allowed=true;group.classList.remove("hidden");
   const rows=Array.isArray(result.data)?result.data:[],pending=rows.filter(row=>row.status==="pending").length;
   summary.textContent=pending+" pending · "+rows.length+" applications in the latest 100";
   if(!rows.length){list.innerHTML='<div class="verification-review-empty">No verification applications have been submitted yet.</div>';loading=false;return}
   list.innerHTML=rows.map(row=>`<article class="verification-review-card" data-verification-id="${esc(row.id)}">
    <div class="verification-review-card-head"><div><span class="verification-review-type">${esc(labels[row.category]||row.category||"Verification")}</span><h3>@${esc(row.username||"unknown")}</h3><small>${esc(row.entity_name||"")}</small></div><span class="verification-review-status status-${esc(row.status)}">${esc(row.status||"pending")}</span></div>
    <p><b>Official presence:</b> <a href="${esc(safeHttps(row.presence))}" target="_blank" rel="noopener noreferrer">${esc(row.presence)}</a></p>
    ${row.representative_role?`<p><b>Representative role:</b> ${esc(row.representative_role)}</p>`:""}
    <p><b>Application statement:</b> ${esc(row.reason)}</p>
    ${row.supporting_links?`<p><b>Additional evidence:</b><br>${esc(row.supporting_links).replace(/\n/g,"<br>")}</p>`:""}
    <small>Submitted ${esc(row.created_at?new Date(row.created_at).toLocaleString():"")}</small>
    ${row.reviewer_note?`<p class="verification-review-note"><b>Previous review note:</b> ${esc(row.reviewer_note)}</p>`:""}
    ${row.status==="pending"?`<label class="verification-review-note-label" for="verification-note-${esc(row.id)}">Private decision note (required when rejecting)</label><textarea id="verification-note-${esc(row.id)}" data-verification-note maxlength="2000" rows="3" placeholder="Explain the decision clearly and respectfully…"></textarea><div class="verification-review-actions"><button type="button" data-verification-decision="verified">Approve badge ✦</button><button type="button" data-verification-decision="rejected">Reject application</button></div>`:""}
   </article>`).join("");
  }catch(error){summary.textContent="Secure verification access could not be confirmed.";console.warn("Verification review access:",error)}
  loading=false;
 }
 refresh.addEventListener("click",load);
 window.TikNationVerificationReviewRefresh=load;
 list.addEventListener("click",async event=>{
  const button=event.target.closest("[data-verification-decision]");if(!button||!allowed)return;
  const card=button.closest("[data-verification-id]"),note=card?.querySelector("[data-verification-note]")?.value.trim()||"",decision=button.dataset.verificationDecision;
  if(decision==="rejected"&&note.length<12){toast("Please add at least 12 characters explaining the rejection.");return}
  if(decision==="verified"&&!window.confirm("Approve this verification application and publish its badge?"))return;
  if(decision==="rejected"&&!window.confirm("Reject this verification application? The applicant will be able to reapply."))return;
  button.disabled=true;
  const result=await supabaseClient.rpc("tiknation_review_verification_application",{p_application_id:card.dataset.verificationId,p_status:decision,p_reviewer_note:note||null});
  if(result.error){toast(result.error.message||"The application could not be reviewed.");button.disabled=false;return}
  toast(decision==="verified"?"Verification approved. The public badge has been synchronized.":"Application rejected. The applicant can reapply.");
  await load();
 });
 if(supabaseClient?.auth?.onAuthStateChange)supabaseClient.auth.onAuthStateChange(()=>load());
 if(currentUser)load();else if(supabaseClient?.auth?.getSession)supabaseClient.auth.getSession().then(({data})=>{currentUser=data?.session?.user||currentUser;if(currentUser)load()});
})();
 
/* Founder-only assignment manager for the Verification Reviewer role. */
(function initVerificationReviewerManager(){
 const group=document.getElementById("verification-reviewer-manager"),select=document.getElementById("verification-reviewer-candidate"),assign=document.getElementById("verification-reviewer-assign"),list=document.getElementById("verification-reviewer-assignments"),summary=document.getElementById("verification-reviewer-manager-summary");
 if(!group||!select||!assign||!list||!summary)return;
 const founderEmail="tiknationstudio@gmail.com";
 const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
 let founder=false,busy=false;
 async function load(){
  group.classList.add("hidden");founder=false;
  if(!currentUser||String(currentUser.email||"").toLowerCase()!==founderEmail)return;
  try{
   const assurance=await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
   if(assurance.error||assurance.data?.currentLevel!=="aal2"||window.TikNationFounderFreshMfaVerified!==true){summary.textContent="Founder management requires a fresh authenticator check for this visit.";return}
   const [candidates,assignments]=await Promise.all([
    supabaseClient.rpc("tiknation_founder_list_verification_reviewer_candidates"),
    supabaseClient.rpc("tiknation_founder_list_verification_reviewer_assignments")
   ]);
   if(candidates.error||assignments.error){summary.textContent="Reviewer management could not be loaded securely.";return}
   founder=true;group.classList.remove("hidden");
   const people=Array.isArray(candidates.data)?candidates.data:[];
   select.innerHTML='<option value="">Choose an active TikNation account…</option>'+people.map(p=>'<option value="'+esc(p.user_id)+'">@'+esc(p.username)+'</option>').join("");
   summary.textContent=people.length+" eligible accounts available · reviewer probation is 30 days";
   const rows=Array.isArray(assignments.data)?assignments.data:[];
   list.innerHTML=rows.length?rows.map(a=>'<article class="verification-assignment-row" data-assignment-id="'+esc(a.assignment_id)+'"><div><b>@'+esc(a.username||"unknown")+'</b><small>'+esc(a.status)+' · probation ends '+esc(a.probation_until?new Date(a.probation_until).toLocaleDateString():"—")+(a.ends_at?" · expires "+esc(new Date(a.ends_at).toLocaleDateString()):" · no expiry")+'</small></div><div class="verification-assignment-actions">'+(a.status==="active"?'<button type="button" data-assignment-status="suspended">Suspend</button><button type="button" data-assignment-status="revoked">Revoke</button>':"")+'</div></article>').join(""):'<p class="verification-review-empty">No reviewer assignments yet.</p>';
  }catch(error){summary.textContent="Founder reviewer management is unavailable.";console.warn(error)}
 }
 window.TikNationFounderReviewerManagerRefresh=load;
 assign.addEventListener("click",async()=>{
  if(!founder||busy||!select.value)return;
  busy=true;assign.disabled=true;
  const result=await supabaseClient.rpc("tiknation_founder_assign_verification_reviewer",{p_user_id:select.value,p_ends_at:null});
  if(result.error)toast(result.error.message||"Could not assign reviewer role.");else toast("Verification Reviewer assigned. The 30-day probation period has started.");
  busy=false;assign.disabled=false;await load();
 });
 list.addEventListener("click",async event=>{
  const button=event.target.closest("[data-assignment-status]");if(!button||!founder||busy)return;
  const row=button.closest("[data-assignment-id]");if(!window.confirm(button.dataset.assignmentStatus==="revoked"?"Permanently revoke this reviewer assignment?":"Suspend this reviewer assignment?"))return;
  busy=true;button.disabled=true;
  const result=await supabaseClient.rpc("tiknation_founder_update_verification_reviewer_assignment",{p_assignment_id:row.dataset.assignmentId,p_status:button.dataset.assignmentStatus,p_ends_at:null});
  if(result.error)toast(result.error.message||"Could not update reviewer assignment.");else toast("Reviewer assignment updated.");
  busy=false;await load();
 });
 if(supabaseClient?.auth?.onAuthStateChange)supabaseClient.auth.onAuthStateChange(()=>load());
 if(currentUser)load();else if(supabaseClient?.auth?.getSession)supabaseClient.auth.getSession().then(({data})=>{currentUser=data?.session?.user||currentUser;if(currentUser)load()});
})();
/* Authorized moderation desk: permissions are enforced by secure database RPCs. */
(function initModerationDesk(){
  const group=document.getElementById("moderation-group"),list=document.getElementById("moderation-reports"),summary=document.getElementById("moderation-summary"),refresh=document.getElementById("moderation-refresh");
  if(!group||!list||!summary||!refresh)return;
  const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  let allowed=false;
  async function load(){
    if(!currentUser||!supabaseClient){allowed=false;group.classList.add("hidden");return}
    summary.textContent="Verifying moderator access…";list.innerHTML='<p class="blocked-empty">Loading private report queue…</p>';
    const {data,error}=await supabaseClient.rpc("tiknation_list_content_reports",{p_limit:100});
    if(error){allowed=false;group.classList.add("hidden");summary.textContent="Moderator access is not active for this account.";console.info("TikNation moderation access check:",error.message);return}
    allowed=true;group.classList.remove("hidden");
    const rows=Array.isArray(data)?data:[],pending=rows.filter(r=>r.status==="pending").length;
    const isChildSafety=r=>/minor|child|groom|exploit|sexual images/i.test(String(r.reason||""));
    const childRows=rows.filter(isChildSafety),generalRows=rows.filter(r=>!isChildSafety(r));
    summary.textContent=pending+" pending · "+childRows.filter(r=>r.status==="pending").length+" child-safety flagged · "+rows.length+" recent reports";
    if(!rows.length){list.innerHTML='<div class="moderation-empty">No reports have been submitted yet. New private reports will appear here.</div>';return}
    const renderRows=items=>items.map(r=>`<article class="moderation-report" data-report-id="${esc(r.id)}">
      <div class="moderation-report-head"><strong>${esc(r.reason||"Community report")}</strong><small>${esc(r.status||"pending")} · ${esc(r.created_at?new Date(r.created_at).toLocaleString():"")}</small></div>
      <p><b>Content:</b> ${esc(r.target_type)} · ${esc(r.target_id)}<br><b>Reported account:</b> ${esc(r.target_user_id||"Not supplied")}</p>
      ${r.details?`<p><b>Details:</b> ${esc(r.details)}</p>`:""}${r.reviewer_note?`<p><b>Review note:</b> ${esc(r.reviewer_note)}</p>`:""}
      ${r.status==="pending"?`<textarea maxlength="2000" data-review-note placeholder="Add a review note (at least 12 characters)…"></textarea><div class="moderation-actions"><button type="button" data-review-status="reviewed">Mark reviewed</button><button type="button" data-review-status="dismissed">Dismiss report</button></div>`:""}
    </article>`).join("");
    list.innerHTML=(childRows.length?`<section class="child-safety-queue"><h3>🛡️ Child-safety priority review</h3><p>Reports are flagged by their selected category, not treated as proof. Follow safeguarding procedures; do not contact or confront the reported account, solicit further material, or download/forward suspected sexual imagery of minors. Escalate credible immediate danger through established safety and legal channels.</p>${renderRows(childRows)}</section>`:"")+(generalRows.length?`<section class="general-report-queue"><h3>Other community reports</h3>${renderRows(generalRows)}</section>`:"");
  }
  refresh.addEventListener("click",()=>load());
  list.addEventListener("click",async event=>{
    const button=event.target.closest("[data-review-status]");if(!button||!allowed)return;
    const card=button.closest("[data-report-id]"),note=card?.querySelector("[data-review-note]")?.value.trim()||"";
    if(note.length<12){toast("Please add a review note of at least 12 characters.");return}
    button.disabled=true;
    const {error}=await supabaseClient.rpc("tiknation_review_content_report",{p_report_id:card.dataset.reportId,p_status:button.dataset.reviewStatus,p_reviewer_note:note});
    if(error){toast(error.message||"The report could not be updated.");button.disabled=false;return}
    toast(button.dataset.reviewStatus==="reviewed"?"Report marked reviewed.":"Report dismissed.");await load();
  });
  if(supabaseClient?.auth?.onAuthStateChange)supabaseClient.auth.onAuthStateChange(()=>{load()});
  if(currentUser)setTimeout(load,0);else if(supabaseClient?.auth?.getSession)supabaseClient.auth.getSession().then(({data})=>{currentUser=data?.session?.user||currentUser;if(currentUser)load()});
})();

$("#verification-application-form")?.addEventListener("submit",async event=>{
  event.preventDefault();const status=$("#verification-application-status"),button=$("#verification-submit");
  if(!currentUser||!currentProfile||!supabaseClient){status.textContent="Please sign in before applying.";openAuthDialog();return}
  const category=$("#verification-category").value,presence=$("#verification-presence").value.trim(),reason=$("#verification-reason").value.trim();
  if(!category||!presence||!reason){status.textContent="Choose a badge and complete the required fields.";return}
  let validUrl;try{validUrl=new URL(presence);if(validUrl.protocol!=="https:")throw new Error()}catch{status.textContent="Please provide a valid HTTPS website or portfolio link.";return}
  const pending=await supabaseClient.from("verification_applications").select("id").eq("user_id",currentUser.id).eq("status","pending").limit(1).maybeSingle();
  if(pending.error){status.textContent="We couldn't check for an existing application. Please try again.";return}
  if(pending.data){status.textContent="You already have an application under review. Please wait for the review decision.";button.disabled=true;return}
  const type=["celebrity","actor_actress","public_figure","musician_artist","athlete"].includes(category)?"public_figure":["business","official_organization","community_partner","nonprofit_charity","public_service"].includes(category)?"business":"individual";
  button.disabled=true;button.textContent="Submitting…";status.textContent="Sending your application securely…";
  const payload={user_id:currentUser.id,username:currentProfile.username,category,presence:validUrl.href,reason,supporting_links:$("#verification-links").value.trim(),status:"pending",verification_type:type,entity_name:$("#verification-entity").value.trim()||null,contact_email:$("#verification-contact").value.trim()||null,representative_name:currentProfile.display_name||currentProfile.username,representative_role:"self"};
  const result=await supabaseClient.from("verification_applications").insert(payload).select("id,status,category,created_at").single();
  if(result.error){status.textContent=result.error.message||"Your application could not be submitted. Please try again.";button.disabled=false;button.textContent="Submit verification application ↗";return}
  status.innerHTML="<strong>Application received · Under review</strong><span>Our team will review the public evidence you provided. We never charge for verification.</span>";button.textContent="Application under review";toast("Your verification application was submitted.");
});


/* Founder Lock Room: sensitive actions are enforced by two-step-gated server RPCs. */
(function initFounderLockRoom(){
 const room=$("#founder-lock-room"),status=$("#lock-room-status"),results=$("#lock-account-results"),audit=$("#lock-audit-list"),securityAudit=$("#lock-security-audit-list"),verifiedCases=$("#lock-verified-recovery-list"),recoveryCases=$("#lock-recovery-cases-list");
 const esc=escaped; // Share the page-level HTML escaper with Founder Lock Room renderers.
 if(!room||!status)return;
 window.TikNationFounderFreshMfaVerified=false;
 let founder=false,busy=false,founderMfaVerifiedThisVisit=false;
 const categories=[
  ["verified_identity","🔷 Verified Identity"],["celebrity","🌟 Celebrity"],["actor_actress","🎭 Actor / Actress"],["public_figure","⭐ Public Figure"],["featured_creator","🎨 Featured Creator"],["business","🏢 Business"],["official_organization","🏛️ Official Organization"],["community_partner","🤝 Community Partner"],["musician_artist","🎵 Musician / Artist"],["athlete","🏅 Athlete / Sports Figure"],["author_writer","📚 Author / Writer"],["journalist_media","📰 Journalist / Media"],["educator","🎓 Educator"],["nonprofit_charity","💚 Nonprofit / Charity"],["public_service","🏛️ Public Service"]
 ];
 async function checkFounder(){
  if(!supabaseClient||!currentUser){founder=false;room.classList.add("hidden");return false}
  const {data,error}=await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
  founder=founderMfaVerifiedThisVisit&&!error&&data?.currentLevel==="aal2"&&String(currentUser.email||"").toLowerCase()==="tiknationstudio@gmail.com";
  room.classList.toggle("hidden",!founder);
  room.hidden=!founder;
  status.textContent=founder?"Founder access verified · fresh two-step check complete for this visit.":"Founder Lock Room is locked. Sign in as the founder and complete a fresh authenticator check.";
  return founder;
 }
 async function loadSafetyVolunteerReviewQueue(){
  if(!await checkFounder())return;
  const list=$("#safety-volunteer-review-list"),summary=$("#safety-volunteer-review-summary");
  if(!list||!summary)return;
  summary.textContent="Loading private volunteer applications…";
  const {data,error}=await supabaseClient.rpc("tiknation_founder_list_safety_volunteer_applications");
  if(error){summary.textContent="The private application queue could not be loaded.";list.innerHTML='<p class="blocked-empty">Founder review is unavailable. Check the secure connection and try again.</p>';return}
  const rows=Array.isArray(data)?data:[];
  summary.textContent=rows.filter(r=>r.status==="pending").length+" awaiting review · "+rows.length+" total applications";
  if(!rows.length){list.innerHTML='<p class="lock-empty">No volunteer applications yet.</p>';return}
  list.innerHTML=rows.map(r=>`<article class="lock-case safety-volunteer-review-case" data-volunteer-application-id="${esc(r.id)}">
    <div><b>Application ${esc(r.id.slice(0,8))}</b><small>${esc(r.status)} · ${esc(new Date(r.created_at).toLocaleString())}</small></div>
    <p><b>Account ID:</b> ${esc(r.user_id)}</p>
    <p><b>Adult self-attestation:</b> ${r.adult_attestation?"Yes":"No"} · <b>Participation consent:</b> ${r.participation_consent?"Yes":"No"}</p>
    <p><b>Optional media interest:</b> ${r.media_consent?esc((r.media_types||[]).join(", ")||"Not specified"):"Not requested"} · <b>Purpose:</b> ${esc(r.media_purpose)}</p>
    <p><b>Consent version:</b> ${esc(r.consent_version)}</p>
    ${r.reviewer_note?`<p class="lock-note">Previous note: ${esc(r.reviewer_note)}</p>`:""}
    ${r.status==="pending"?`<label>Private review note (minimum 12 characters)</label><textarea maxlength="2000" data-volunteer-review-note placeholder="Record the review decision and any follow-up required."></textarea><div class="lock-actions"><button type="button" data-volunteer-review="approved">Approve for next-stage review</button><button type="button" data-volunteer-review="rejected">Decline application</button></div>`:""}
  </article>`).join("");
 }
 $("#safety-volunteer-review-refresh")?.addEventListener("click",loadSafetyVolunteerReviewQueue);
 $("#safety-volunteer-review-list")?.addEventListener("click",async event=>{
  const button=event.target.closest("[data-volunteer-review]");
  if(!button||!founder||busy)return;
  const card=button.closest("[data-volunteer-application-id]"),note=card?.querySelector("[data-volunteer-review-note]")?.value.trim()||"";
  if(note.length<12){toast("Add a private review note of at least 12 characters.");return}
  if(!window.confirm(button.dataset.volunteerReview==="approved"?"Approve this application for a separate next-stage review? This does not authorise media use or operational activity.":"Decline this volunteer application?"))return;
  busy=true;button.disabled=true;
  const {data,error}=await supabaseClient.rpc("tiknation_founder_review_safety_volunteer_application",{p_application_id:card.dataset.volunteerApplicationId,p_status:button.dataset.volunteerReview,p_reviewer_note:note});
  busy=false;
  if(error||data!==true){toast(error?.message||"The application was not updated.");button.disabled=false;return}
  toast("Volunteer application review saved.");await loadSafetyVolunteerReviewQueue();
 });
 async function loadSafetyAgeVerificationQueue(){
  if(!await checkFounder())return;
  const list=$("#safety-age-review-list"),summary=$("#safety-age-review-summary");
  const {data,error}=await supabaseClient.rpc("tiknation_founder_list_safety_age_verifications");
  if(error){summary.textContent="Age verification queue unavailable.";list.innerHTML="<p class='blocked-empty'>Could not load requests.</p>";return}
  const rows=Array.isArray(data)?data:[];
  summary.textContent=rows.length+" pending age-verification request(s).";
  if(!rows.length){list.innerHTML="<p class='lock-empty'>No pending age checks.</p>";return}
  list.innerHTML=rows.map(r=>'<article class="lock-case" data-age-verification-id="'+esc(r.id)+'"><b>Request '+esc(r.id.slice(0,8))+'</b><small>Application '+esc(r.application_id.slice(0,8))+' · '+esc(new Date(r.requested_at).toLocaleString())+'</small><p>Account ID: '+esc(r.user_id)+'</p><label>Verification method</label><select data-age-method><option value="in_person">In person</option><option value="trusted_third_party">Trusted third party</option><option value="independent_document_check">Independent document check (do not retain a copy)</option></select><label>Private review note (minimum 20 characters)</label><textarea maxlength="1200" data-age-note placeholder="Describe the independent process and outcome. Do not include date of birth or document numbers."></textarea><div class="lock-actions"><button type="button" data-age-decision="verified">Mark age verified</button><button type="button" data-age-decision="rejected">Decline</button></div></article>').join("");
 }
 $("#safety-age-review-refresh")?.addEventListener("click",loadSafetyAgeVerificationQueue);
 $("#safety-age-review-list")?.addEventListener("click",async event=>{
  const button=event.target.closest("[data-age-decision]");if(!button||!founder||busy)return;
  const card=button.closest("[data-age-verification-id]"),note=card.querySelector("[data-age-note]").value.trim(),method=card.querySelector("[data-age-method]").value;
  if(note.length<20){toast("Add a private review note of at least 20 characters.");return}
  if(!window.confirm("Record this independent age-verification decision? Do not store ID images or birth dates."))return;
  busy=true;button.disabled=true;
  const {data,error}=await supabaseClient.rpc("tiknation_founder_review_safety_age_verification",{p_verification_id:card.dataset.ageVerificationId,p_status:button.dataset.ageDecision,p_method:method,p_reviewer_note:note});
  busy=false;if(error||data!==true){toast(error?.message||"Age verification was not updated.");button.disabled=false;return}
  toast("Age verification decision saved.");await loadSafetyAgeVerificationQueue();
 });
 async function loadSafetyMediaReleaseQueue(){
  if(!await checkFounder())return;
  const list=$("#safety-release-review-list"),summary=$("#safety-release-review-summary");
  const {data,error}=await supabaseClient.rpc("tiknation_founder_list_safety_media_release_requests");
  if(error){summary.textContent="Media release queue unavailable.";list.innerHTML="<p class='blocked-empty'>Could not load requests.</p>";return}
  const rows=Array.isArray(data)?data:[];
  summary.textContent=rows.length+" pending asset-specific release request(s).";
  if(!rows.length){list.innerHTML="<p class='lock-empty'>No pending release requests.</p>";return}
  list.innerHTML=rows.map(r=>'<article class="lock-case" data-release-request-id="'+esc(r.id)+'"><b>'+esc(r.asset_label)+'</b><small>'+esc(r.status.replaceAll("_"," "))+' · '+esc(r.media_type)+' · '+esc(new Date(r.requested_at).toLocaleString())+'</small><p>Account ID: '+esc(r.user_id)+' · Application: '+esc(r.application_id.slice(0,8))+'</p><p>'+esc(r.asset_description)+'</p><p><b>Purpose:</b> '+esc(r.purpose)+' · <b>Audience:</b> '+esc(r.audience)+'</p><p><b>Placements:</b> '+esc((r.channels||[]).join(", "))+' · <b>Requested period:</b> '+esc(r.requested_start_date)+' to '+esc(r.requested_end_date)+'</p><label>Private note (minimum 20 characters)</label><textarea maxlength="2000" data-release-note placeholder="'+(r.status==="revocation_requested"?"For revocation, include: future use stopped.":"For recording, include: signed release reviewed. Confirm it matches this asset and scope.")+'"></textarea><div class="lock-actions">'+(r.status==="revocation_requested"?'<button type="button" data-release-decision="revoked">Confirm future use stopped</button>':'<button type="button" data-release-decision="release_recorded">Record signed release reviewed</button><button type="button" data-release-decision="rejected">Decline request</button>')+'</div></article>').join("");
 }
 $("#safety-release-review-refresh")?.addEventListener("click",loadSafetyMediaReleaseQueue);
 $("#safety-release-review-list")?.addEventListener("click",async event=>{
  const button=event.target.closest("[data-release-decision]");if(!button||!founder||busy)return;
  const card=button.closest("[data-release-request-id]"),note=card.querySelector("[data-release-note]").value.trim();
  if(note.length<20){toast("Add a private review note of at least 20 characters.");return}
  if(button.dataset.releaseDecision==="release_recorded"&&!note.toLowerCase().includes("signed release reviewed")){toast("Confirm that the signed release was reviewed.");return}
  if(button.dataset.releaseDecision==="revoked"&&!note.toLowerCase().includes("future use stopped")){toast("Confirm that future use has stopped.");return}
  if(!window.confirm(button.dataset.releaseDecision==="release_recorded"?"Confirm a separate signed release was reviewed for this exact asset and scope?":button.dataset.releaseDecision==="revoked"?"Confirm that future use of this asset has stopped?":"Decline this asset-specific release request?"))return;
  busy=true;button.disabled=true;
  const {data,error}=await supabaseClient.rpc("tiknation_founder_review_safety_media_release",{p_request_id:card.dataset.releaseRequestId,p_status:button.dataset.releaseDecision,p_reviewer_note:note});
  busy=false;if(error||data!==true){toast(error?.message||"Release request was not updated.");button.disabled=false;return}
  toast("Asset-specific release record updated.");await loadSafetyMediaReleaseQueue();
 });
 async function loadVerifiedRecoveryQueue(){
  if(!await checkFounder())return;
  const {data,error}=await supabaseClient.rpc("tiknation_founder_list_verified_recovery_queue");
  if(error){verifiedCases.innerHTML="<p class='blocked-empty'>Existing recovery queue could not be loaded.</p>";return}
  if(!data?.length){verifiedCases.innerHTML="<p class='lock-empty'>No existing recovery requests are waiting for review.</p>";return}
  verifiedCases.innerHTML=data.map(c=>`<article class="lock-case" data-verified-case-id="${esc(c.id)}"><div><b>@${esc(c.username||"unknown account")}</b><small>${esc(c.status)} · ${esc(new Date(c.created_at).toLocaleString())}</small></div><p><b>Contact channel:</b> ${esc(c.contact_method||"Not supplied")}</p><p>${esc(c.recovery_reason)}</p><p><b>Ownership verified:</b> ${c.ownership_verified?"Yes":"No"} · <b>Recovery channel confirmed:</b> ${c.recovery_channel_confirmed?"Yes":"No"}</p>${c.verification_evidence_note?"<p class='lock-note'>Evidence note: "+esc(c.verification_evidence_note)+"</p>":""}<label>Verification method</label><select data-recovery-method><option value="trusted_email_or_phone">Trusted email or phone</option><option value="recovery_code">Recovery code</option><option value="account_history_and_content">Account history and content</option><option value="authorized_representative">Authorized representative</option><option value="other">Other documented method</option></select><label>Independent evidence checked (at least 20 characters)</label><textarea data-recovery-evidence maxlength="1200" placeholder="Describe what was independently checked. Do not record passwords or one-time codes."></textarea><label class="lock-confirm-label"><input type="checkbox" data-owner-verified> I independently verified this person owns the account.</label><label class="lock-confirm-label"><input type="checkbox" data-channel-verified> I independently confirmed they control the recovery email or phone.</label><div class="lock-actions"><button type="button" data-recovery-decision="under_review">Investigate</button><button type="button" data-recovery-decision="needs_information">Need more information</button><button type="button" data-recovery-decision="approved">Approve verified recovery</button><button type="button" data-recovery-decision="rejected">Reject</button></div></article>`).join("");
 }
 async function loadRecoveryCases(){
  if(!await checkFounder())return;
  const {data,error}=await supabaseClient.rpc("tiknation_founder_list_recovery_cases");
  if(error){recoveryCases.innerHTML="<p class='blocked-empty'>No-login recovery requests could not be loaded.</p>";return}
  if(!data?.length){recoveryCases.innerHTML="<p class='lock-empty'>No account takeover requests are waiting for review.</p>";return}
  recoveryCases.innerHTML=data.map(c=>`<article class="lock-case" data-recovery-case-id="${esc(c.id)}"><div><b>@${esc(c.claimed_username)}</b><small>${esc(c.status)} · ${esc(new Date(c.created_at).toLocaleString())}</small></div><p><b>Safe contact email supplied:</b> ${esc(c.contact_email)}</p><p>${esc(c.details)}</p>${c.reviewer_note?"<p class='lock-note'>Previous review note: "+esc(c.reviewer_note)+"</p>":""}<label>Review status</label><select data-recovery-case-status><option value="" disabled ${["investigating","verified","rejected"].includes(c.status)?"":"selected"}>Choose a review decision</option>${["investigating","verified","rejected"].map(s=>"<option value='"+s+"' "+(c.status===s?"selected":"")+">"+s.replaceAll("_"," ")+"</option>").join("")}</select><label>Private review note (at least 12 characters; 40 to verify)</label><textarea data-recovery-case-note maxlength="2000" placeholder="Record independent ownership and safe-contact checks. Never record passwords or one-time codes."></textarea><div class="lock-actions"><button type="button" data-recovery-case-save>Save review decision</button></div>${c.status==="verified"?`<div class="takeover-restore-panel"><h4>Verified account restoration</h4><p>This will change the account email to the safe contact address above, replace the existing password, temporarily protect the profile, and send a password-reset link.</p><label class="lock-confirm-label"><input type="checkbox" data-takeover-owner> I independently verified this person is the original account owner.</label><label class="lock-confirm-label"><input type="checkbox" data-takeover-channel> I independently confirmed they control the safe contact email shown above.</label><label>Verification evidence (at least 40 characters)</label><textarea data-takeover-evidence maxlength="1200" placeholder="Repeat the independent checks completed before approving restoration.">${esc(c.reviewer_note||"")}</textarea><div class="lock-actions"><button type="button" data-recovery-case-restore>Restore account &amp; send reset email</button></div></div>`:""}${c.status==="resolved"?"<p class='lock-note'>Restoration has been initiated. The account owner must complete the password-reset email to regain access.</p><div class='lock-actions'><button type='button' data-recovery-case-resend>Resend password-reset email</button></div>":""}</article>`).join("");
 }
 async function loadAudit(){
  if(!await checkFounder())return;
  const {data,error}=await supabaseClient.rpc("tiknation_founder_list_account_audit");
  if(error){audit.innerHTML="<p class='blocked-empty'>Audit history could not be loaded.</p>";return}
  if(!data?.length){audit.innerHTML="<p class='lock-empty'>No administrative actions have been recorded yet.</p>";return}
  audit.innerHTML=data.map(a=>"<article class='lock-audit-row'><div><b>"+esc(a.action.replaceAll("_"," "))+"</b><small>"+esc(new Date(a.created_at).toLocaleString())+"</small></div><p>"+esc(a.reason||"")+"</p><small>"+(a.target_user_id?"Account ID: "+esc(a.target_user_id):"Recovery case")+"</small></article>").join("");
 }
 async function loadSecurityAudit(){
  securityAudit.innerHTML="<p class='blocked-empty'>Checking founder authorization…</p>";
  try{
   const allowed=await Promise.race([
    checkFounder(),
    new Promise(resolve=>setTimeout(()=>resolve("timeout"),12000))
   ]);
   if(allowed==="timeout"){
    securityAudit.innerHTML="<p class='blocked-empty'>Founder verification is taking too long. Please unlock Founder Lock Room again, then retry.</p>";
    return;
   }
   if(!allowed){
    securityAudit.innerHTML="<p class='blocked-empty'>Security activity is locked. Complete a fresh authenticator check, then refresh this panel.</p>";
    return;
   }
   securityAudit.innerHTML="<p class='blocked-empty'>Loading security activity…</p>";
   const result=await Promise.race([
    supabaseClient.rpc("tiknation_founder_list_security_activity"),
    new Promise(resolve=>setTimeout(()=>resolve({timeout:true}),15000))
   ]);
   if(result?.timeout){
    securityAudit.innerHTML="<p class='blocked-empty'>The security activity request timed out. Check your connection and retry.</p>";
    return;
   }
   const {data,error}=result;
   if(error){
    securityAudit.innerHTML="<p class='blocked-empty'>Security activity could not be loaded: "+esc(error.message||"Request failed")+"</p>";
    return;
   }
   if(!data?.length){
    securityAudit.innerHTML="<p class='lock-empty'>No security events have been recorded yet.</p>";
    return;
   }
   securityAudit.innerHTML=data.map(a=>{
    const outcome=String(a.outcome||"").replaceAll("_"," ");
    const kind=String(a.event_type||"").replaceAll("_"," ");
    const alert=["suspicious_activity","security_gate_rejected"].includes(a.event_type)?" lock-audit-alert":"";
    return "<article class='lock-audit-row"+alert+"'><div><b>"+esc(a.action||"Security event")+"</b><small>"+esc(new Date(a.created_at).toLocaleString())+"</small></div><p>"+esc(kind)+" · "+esc(outcome)+"</p><small>"+esc(a.detail||"")+"</small></article>";
   }).join("");
  }catch(error){
   securityAudit.innerHTML="<p class='blocked-empty'>Security activity failed to load: "+esc(error?.message||"Unexpected error")+"</p>";
  }
 }
 async function searchAccounts(query){
  if(!await checkFounder())return;
  results.innerHTML="<p class='blocked-empty'>Searching…</p>";
  const {data,error}=await supabaseClient.rpc("tiknation_founder_search_accounts",{p_query:query});
  if(error){results.innerHTML="<p class='blocked-empty'>Search failed: "+esc(error.message)+"</p>";return}
  if(!data?.length){results.innerHTML="<p class='lock-empty'>No matching accounts found.</p>";return}
  results.innerHTML=data.map(a=>`<article class="lock-account" data-user-id="${esc(a.user_id)}"><div class="lock-account-head"><div><b>@${esc(a.username)}</b><small>${esc(a.display_name||"")} · ${esc(a.security_state||"active")}</small>${a.security_state_reason?"<small>Reason: "+esc(a.security_state_reason)+"</small>":""}</div><span class="lock-state">${esc(a.security_state||"active")}</span></div><label>Account action reason (at least 12 characters)</label><textarea data-account-reason maxlength="2000" placeholder="Document the policy reason and evidence…"></textarea><div class="lock-actions"><button type="button" data-account-state="suspended">Suspend</button><button type="button" data-account-state="banned">Ban</button><button type="button" data-account-state="deactivated">Shut down</button><button type="button" data-account-state="active">Restore account</button></div><div class="lock-badge-controls"><label>Badge family</label><select data-badge-category>${categories.map(x=>"<option value='"+x[0]+"'>"+x[1]+"</option>").join("")}</select><input data-badge-presence maxlength="500" placeholder="Official website / evidence link (optional)"><textarea data-badge-reason maxlength="2000" placeholder="Reason for badge grant or removal (at least 12 characters)…"></textarea><div class="lock-actions"><button type="button" data-badge-action="grant">Grant badge</button><button type="button" data-badge-action="revoke">Take away badge</button></div></div></article>`).join("");
 }
 $("#lock-account-search")?.addEventListener("submit",async e=>{e.preventDefault();const q=$("#lock-account-query").value.trim();if(q.length<3)return;await searchAccounts(q)});
 results?.addEventListener("click",async e=>{
  const stateBtn=e.target.closest("[data-account-state]"),badgeBtn=e.target.closest("[data-badge-action]");if(!stateBtn&&!badgeBtn)return;
  if(busy||!await checkFounder())return;
  const card=e.target.closest(".lock-account"),reason=card.querySelector("[data-account-reason]")?.value.trim()||"";
  if(stateBtn){
   const state=stateBtn.dataset.accountState;
   if(reason.length<12){toast("Add a reason of at least 12 characters.");return}
   if(!window.confirm((state==="active"?"Restore":state==="banned"?"Ban":state==="deactivated"?"Shut down":"Suspend")+" @"+card.querySelector("b").textContent.replace("@","")+"?"))return;
   busy=true;stateBtn.disabled=true;
   const {data,error}=await supabaseClient.functions.invoke("tiknation-account-control",{body:{user_id:card.dataset.userId,state,reason}});
   busy=false;stateBtn.disabled=false;
   if(error||data?.error)toast(data?.error||error?.message||"Account action failed.");else{toast(state==="active"?"Account restored and sign-in ban lifted.":"Account status saved and sign-in access blocked.");await searchAccounts($("#lock-account-query").value.trim())}
  }
  if(badgeBtn){
   const grant=badgeBtn.dataset.badgeAction==="grant",badgeReason=card.querySelector("[data-badge-reason]")?.value.trim()||"";
   if(badgeReason.length<12){toast("Add a badge decision reason of at least 12 characters.");return}
   if(!window.confirm((grant?"Grant":"Remove")+" this badge?"))return;
   busy=true;badgeBtn.disabled=true;
   const {error}=await supabaseClient.rpc("tiknation_founder_set_badge",{p_user_id:card.dataset.userId,p_category:card.querySelector("[data-badge-category]").value,p_presence:card.querySelector("[data-badge-presence]").value.trim(),p_grant:grant,p_reason:badgeReason});
   busy=false;badgeBtn.disabled=false;
   if(error)toast(error.message||"Badge action failed.");else toast(grant?"Badge granted.":"Badge removed.");
  }
 });
 verifiedCases?.addEventListener("click",async e=>{
  const button=e.target.closest("[data-recovery-decision]");if(!button||busy||!await checkFounder())return;
  const card=button.closest("[data-verified-case-id]"),statusValue=button.dataset.recoveryDecision;
  const evidence=card.querySelector("[data-recovery-evidence]").value.trim();
  const method=card.querySelector("[data-recovery-method]").value;
  const ownerVerified=card.querySelector("[data-owner-verified]").checked;
  const channelVerified=card.querySelector("[data-channel-verified]").checked;
  if(statusValue==="approved"&&(!ownerVerified||!channelVerified||evidence.length<20)){toast("Approval requires independent ownership proof, a verified recovery channel, and detailed evidence notes.");return}
  if(!window.confirm(statusValue==="approved"?"Approve this recovery only after independently verifying account ownership and recovery-channel control?": "Save this recovery decision?"))return;
  busy=true;button.disabled=true;
  const {error}=await supabaseClient.rpc("tiknation_founder_review_verified_recovery",{p_request_id:card.dataset.verifiedCaseId,p_status:statusValue,p_method:method,p_evidence_note:evidence,p_ownership_verified:ownerVerified,p_channel_confirmed:channelVerified});
  busy=false;button.disabled=false;
  if(error)toast(error.message||"Recovery decision could not be saved.");else{toast("Recovery decision recorded.");await loadVerifiedRecoveryQueue();await loadAudit()}
 });
 recoveryCases?.addEventListener("click",async e=>{
  const button=e.target.closest("[data-recovery-case-save]");if(!button||busy||!await checkFounder())return;
  const card=button.closest("[data-recovery-case-id]"),statusValue=card.querySelector("[data-recovery-case-status]").value,note=card.querySelector("[data-recovery-case-note]").value.trim();
  if(!statusValue){toast("Choose a recovery review decision.");return}
  const minimumNote=statusValue==="verified"?40:12;
  if(note.length<minimumNote){toast(statusValue==="verified"?"A verified decision requires at least 40 characters describing the independent checks.":"Add a private review note of at least 12 characters.");return}
  if(!window.confirm("Save this private account recovery review decision? This does not change the account's login credentials."))return;
  busy=true;button.disabled=true;
  const {error}=await supabaseClient.rpc("tiknation_founder_update_recovery_case",{p_case_id:card.dataset.recoveryCaseId,p_status:statusValue,p_note:note});
  busy=false;button.disabled=false;
  if(error)toast(error.message||"Recovery review could not be saved.");else{toast("Account recovery review saved.");await Promise.all([loadRecoveryCases(),loadAudit()])}
 });
 recoveryCases?.addEventListener("click",async e=>{
  const button=e.target.closest("[data-recovery-case-restore]");if(!button||busy||!await checkFounder())return;
  const card=button.closest("[data-recovery-case-id]");
  const owner=card.querySelector("[data-takeover-owner]")?.checked===true;
  const channel=card.querySelector("[data-takeover-channel]")?.checked===true;
  const evidence=card.querySelector("[data-takeover-evidence]")?.value.trim()||"";
  if(!owner||!channel){toast("Confirm both independent ownership and safe-email checks before restoring.");return}
  if(evidence.length<40){toast("Enter at least 40 characters describing the independent verification.");return}
  if(!window.confirm("Restore this account? TikNation will move the login to the safe contact email on this case, replace the old password, temporarily protect the account, and send a password-reset email. Continue only if both checks were completed independently."))return;
  busy=true;button.disabled=true;button.textContent="Securing account…";
  const {data,error}=await supabaseClient.functions.invoke("tiknation-account-control",{body:{
   action:"restore_takeover",case_id:card.dataset.recoveryCaseId,ownership_verified:true,
   contact_channel_confirmed:true,verification_evidence_note:evidence,confirmation:"RESTORE_ACCOUNT"
  }});
  busy=false;button.disabled=false;button.textContent="Restore account & send reset email";
  if(error||data?.error){toast(data?.error||error?.message||"Account restoration could not be completed.");}
  else toast(data?.message||"The recovery email was requested.");
  await Promise.all([loadRecoveryCases(),loadAudit(),loadSecurityAudit()]);
 });
 recoveryCases?.addEventListener("click",async e=>{
  const button=e.target.closest("[data-recovery-case-resend]");if(!button||busy||!await checkFounder())return;
  const card=button.closest("[data-recovery-case-id]");
  if(!window.confirm("Send another password-reset email to the verified recovery address on this resolved case? This will not change the account password again."))return;
  busy=true;button.disabled=true;button.textContent="Requesting email…";
  const {data,error}=await supabaseClient.functions.invoke("tiknation-account-control",{body:{
   action:"resend_takeover_reset",case_id:card.dataset.recoveryCaseId
  }});
  busy=false;button.disabled=false;button.textContent="Resend password-reset email";
  if(error||data?.error)toast(data?.error||error?.message||"The reset email could not be requested.");
  else toast(data?.message||"A new reset email was requested.");
  await Promise.all([loadRecoveryCases(),loadAudit(),loadSecurityAudit()]);
 });
 $("#lock-recovery-cases-refresh")?.addEventListener("click",loadRecoveryCases);
 $("#lock-room-refresh")?.addEventListener("click",async()=>{if(await checkFounder())await Promise.all([loadAudit(),loadSecurityAudit(),loadVerifiedRecoveryQueue(),loadRecoveryCases(),loadSafetyVolunteerReviewQueue(),loadSafetyAgeVerificationQueue(),loadSafetyMediaReleaseQueue()])});
 $("#lock-audit-refresh")?.addEventListener("click",loadAudit);
 $("#lock-security-audit-refresh")?.addEventListener("click",loadSecurityAudit);
 $("#lock-verified-recovery-refresh")?.addEventListener("click",loadVerifiedRecoveryQueue);
 $("#account-recovery-open")?.addEventListener("click",()=>$("#takeover-recovery-dialog")?.showModal());
 $("#auth-takeover-recovery")?.addEventListener("click",()=>{
  $("#auth-dialog")?.close();
  $("#takeover-recovery-dialog")?.showModal();
 });
 $("#takeover-recovery-close")?.addEventListener("click",()=>$("#takeover-recovery-dialog")?.close());
 $("#takeover-recovery-form")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget,out=$("#takeover-recovery-status");
  const button=$("#takeover-recovery-submit");
  if(!supabaseClient){out.textContent="The account service is unavailable right now. Please try again later.";return}
  button.disabled=true;out.textContent="Submitting your private request…";
  const {data,error}=await supabaseClient.functions.invoke("tiknation-account-recovery",{body:{
   action:"submit_takeover",
   username:$("#takeover-recovery-username").value.trim().replace(/^@/,""),
   contact_email:$("#takeover-recovery-email").value.trim(),
   details:$("#takeover-recovery-details").value.trim(),
   website:$("#takeover-recovery-website").value.trim()
  }});
  button.disabled=false;
  if(error||data?.error){out.textContent=data?.error||error?.message||"Your request could not be submitted. Please try again.";}
  else{out.textContent=data?.message||"Your request has been received for private review.";form.reset();}
 });
 $("#account-recovery-form")?.addEventListener("submit",async e=>{
  e.preventDefault();const out=$("#recovery-submit-status");if(!currentUser){out.textContent="Sign in before submitting this request.";return}
  const button=e.submitter;button.disabled=true;out.textContent="Submitting privately…";
  const details="Username: @"+$("#recovery-username").value.trim().replace(/^@/,"")+"\\n"+$("#recovery-details").value.trim();
  const {data,error}=await supabaseClient.functions.invoke("tiknation-account-safety",{body:{action:"submit_recovery",reason:details,contact_method:$("#recovery-contact").value.trim()}});
  button.disabled=false;out.textContent=error?(data?.error||error.message||"Request could not be submitted."):(data?.message||"Your private recovery request has been received. Do not send anyone your password or sign-in codes.");
  if(!error)e.target.reset();
 });
 window.TikNationFounderLockRoomRefresh=async()=>{if(await checkFounder()){await Promise.all([loadAudit(),loadSecurityAudit(),loadVerifiedRecoveryQueue(),loadRecoveryCases(),loadSafetyVolunteerReviewQueue()])}};

 let founderFactorId="",founderChallengeId="";
 const accessStatus=$("#founder-access-status"),mfaPanel=$("#founder-mfa-panel"),mfaMessage=$("#founder-mfa-message");
 async function startFounderMfa(){
  if(!supabaseClient||!currentUser){accessStatus.textContent="Please sign in first.";return}
  if(String(currentUser.email||"").toLowerCase()!=="tiknationstudio@gmail.com"){accessStatus.textContent="This area is reserved for the founder account.";return}
  accessStatus.textContent="Checking your authenticator setup…";
  const {data:factors,error}=await supabaseClient.auth.mfa.listFactors();
  if(error){accessStatus.textContent=error.message||"Could not check authenticator factors.";return}
  const verified=(factors?.totp||[]).find(f=>f.status==="verified");
  if(verified){
   founderFactorId=verified.id;
   const challenge=await supabaseClient.auth.mfa.challenge({factorId:founderFactorId});
   if(challenge.error){accessStatus.textContent=challenge.error.message||"Could not start authenticator verification.";return}
   founderChallengeId=challenge.data.id;
   $("#founder-mfa-qr").classList.add("hidden");$("#founder-mfa-secret").classList.add("hidden");
   $("#founder-mfa-instructions").textContent="Enter the current six-digit code from your already enrolled authenticator app.";
  }else{
   const pending=(factors?.totp||[]).find(f=>f.status==="unverified");
   if(pending){
    accessStatus.textContent="Clearing an unfinished authenticator setup…";
    const removed=await supabaseClient.auth.mfa.unenroll({factorId:pending.id});
    if(removed.error){accessStatus.textContent=removed.error.message||"The unfinished authenticator setup could not be cleared. Please try again.";return}
   }
   const setupLabel="TikNation Founder Authenticator · Setup "+Date.now();
   const enrolled=await supabaseClient.auth.mfa.enroll({factorType:"totp",friendlyName:setupLabel});
   if(enrolled.error){accessStatus.textContent=enrolled.error.message||"Authenticator setup could not start.";return}
   founderFactorId=enrolled.data.id;
   $("#founder-mfa-qr").src=enrolled.data.totp.qr_code;
   $("#founder-mfa-qr").classList.remove("hidden");
   $("#founder-mfa-secret").textContent="Manual setup key: "+enrolled.data.totp.secret;
   $("#founder-mfa-secret").classList.remove("hidden");
   $("#founder-mfa-instructions").textContent="Scan this NEW QR code with an authenticator app (such as Google Authenticator or Microsoft Authenticator). Then enter the current six-digit code.";
   const challenge=await supabaseClient.auth.mfa.challenge({factorId:founderFactorId});
   if(challenge.error){accessStatus.textContent=challenge.error.message||"Could not start authenticator setup.";return}
   founderChallengeId=challenge.data.id;
  }
  mfaMessage.textContent="";$("#founder-mfa-code").value="";mfaPanel.classList.remove("hidden");
  accessStatus.textContent="Authenticator verification is ready.";
 }
 $("#founder-mfa-setup")?.addEventListener("click",startFounderMfa);
 $("#founder-access-open")?.addEventListener("click",async()=>{
  if(await checkFounder()){accessStatus.textContent="Founder access confirmed.";room.scrollIntoView({behavior:"smooth",block:"start"});await Promise.all([loadSafetyVolunteerReviewQueue(),loadSafetyAgeVerificationQueue(),loadSafetyMediaReleaseQueue()]);}
  else if(currentUser&&String(currentUser.email||"").toLowerCase()==="tiknationstudio@gmail.com"){accessStatus.textContent="Two-step verification is required. Use the authenticator setup button above.";await startFounderMfa();}
  else accessStatus.textContent="Sign in using TikNationStudio@gmail.com to continue.";
 });
 $("#founder-mfa-form")?.addEventListener("submit",async e=>{
  e.preventDefault();const code=$("#founder-mfa-code").value.trim(),button=$("#founder-mfa-verify");
  if(!/^[0-9]{6}$/.test(code)){mfaMessage.textContent="Enter the six-digit code from your authenticator app.";return}
  button.disabled=true;button.textContent="Verifying…";mfaMessage.textContent="";
  const verified=await supabaseClient.auth.mfa.verify({factorId:founderFactorId,challengeId:founderChallengeId,code});
  button.disabled=false;button.textContent="Verify and unlock ↗";
  if(verified.error){mfaMessage.textContent=verified.error.message||"That code could not be verified. Try the newest code.";return}
  mfaPanel.classList.add("hidden");
  founderMfaVerifiedThisVisit=true;
  window.TikNationFounderFreshMfaVerified=true;
  const allowed=await checkFounder();
  if(allowed){accessStatus.textContent="Two-step verification complete. Founder Lock Room is unlocked.";await Promise.all([loadAudit(),loadSecurityAudit(),loadVerifiedRecoveryQueue(),loadRecoveryCases(),loadSafetyVolunteerReviewQueue(),loadSafetyAgeVerificationQueue(),loadSafetyMediaReleaseQueue(),window.TikNationVerificationReviewRefresh?.(),window.TikNationFounderReviewerManagerRefresh?.()]);room.scrollIntoView({behavior:"smooth",block:"start"});}
  else accessStatus.textContent="Authenticator verified. Refresh your session, then open Founder Lock Room.";
 });
 async function initializeLockRoom(){
  if(!supabaseClient){room.classList.add("hidden");return}
  const {data}=await supabaseClient.auth.getSession();
  if(data?.session)currentUser=data.session.user;
  if(await checkFounder())await Promise.all([loadAudit(),loadSecurityAudit(),loadVerifiedRecoveryQueue(),loadRecoveryCases(),loadSafetyVolunteerReviewQueue(),loadSafetyAgeVerificationQueue(),loadSafetyMediaReleaseQueue()]);
 }
 initializeLockRoom();
 window.addEventListener("pagehide",()=>{founderMfaVerifiedThisVisit=false;window.TikNationFounderFreshMfaVerified=false;founder=false;room.classList.add("hidden");room.hidden=true;});
 window.addEventListener("pageshow",event=>{if(event.persisted){founderMfaVerifiedThisVisit=false;window.TikNationFounderFreshMfaVerified=false;founder=false;room.classList.add("hidden");room.hidden=true;checkFounder();}});
 supabaseClient?.auth?.onAuthStateChange((event,session)=>{
  // Ignore empty non-sign-out events so they cannot erase a valid login.
  if(session?.user) currentUser=session.user;
  else if(event==="SIGNED_OUT") currentUser=null;
  if(event==="SIGNED_IN"||event==="SIGNED_OUT"){founderMfaVerifiedThisVisit=false;window.TikNationFounderFreshMfaVerified=false;}
  checkFounder().then(async allowed=>{if(allowed)await Promise.all([loadAudit(),loadSecurityAudit(),loadVerifiedRecoveryQueue(),loadRecoveryCases(),loadSafetyVolunteerReviewQueue()])});
 });
})();


// The Dreamboard: public announcements, invitations, events and creator celebrations.
let dreamboardRows=[];
let dreamboardFilter="all";
function renderDreamboard(){
 const host=$("#dreamboard-list");if(!host)return;
 const rows=dreamboardRows.filter(row=>dreamboardFilter==="all"||row.category===dreamboardFilter);
 if(!rows.length){host.innerHTML='<div class="dreamboard-empty"><span>✧</span><strong>The board is waiting for its first spark.</strong><p>Share an invitation, announce an event, celebrate a creator, or start a discussion.</p></div>';return}
 host.innerHTML=rows.map(row=>{
  const name=row.author_name||"TikNation member",icon={announcement:"📣",event:"🎉",invitation:"💌",spotlight:"🌟",discussion:"🗣️"}[row.category]||"✧";
  const date=row.created_at?new Date(row.created_at).toLocaleDateString([],{month:"short",day:"numeric"}):"";
  const link=row.link_url?'<a class="dreamboard-post-link" href="'+escaped(row.link_url)+'" target="_blank" rel="noopener noreferrer">Open invitation ↗</a>':"";
  const own=currentUser&&row.author_id===currentUser.id?'<button type="button" class="dreamboard-delete" data-delete-dreamboard="'+escaped(row.id)+'">Delete</button>':"";
  return '<article class="dreamboard-post"><div class="dreamboard-post-top"><span class="dreamboard-post-icon">'+icon+'</span><span class="dreamboard-post-category">'+escaped(row.category)+'</span><time>'+escaped(date)+'</time></div><h3>'+escaped(row.title)+'</h3><p>'+escaped(row.body)+'</p><div class="dreamboard-post-footer"><span>By '+escaped(name)+'</span><div>'+link+'<button type="button" class="dreamboard-share" data-share-dreamboard="'+escaped(row.id)+'">Share ↗</button>'+own+'</div></div></article>';
 }).join("");
}
async function loadDreamboard(){
 const host=$("#dreamboard-list");if(!host||!supabaseClient){if(host)host.innerHTML='<p class="subcopy">The Dreamboard is reconnecting. Please refresh in a moment.</p>';return}
 host.innerHTML='<p class="subcopy">Gathering the latest from the Nation…</p>';
 const result=await supabaseClient.from("dreamboard_posts").select("id,author_id,category,title,body,link_url,created_at").order("created_at",{ascending:false}).limit(80);
 if(result.error){host.innerHTML='<p class="subcopy">The Dreamboard could not load. Please refresh and try again.</p>';return}
 dreamboardRows=result.data||[];
 const ids=[...new Set(dreamboardRows.map(row=>row.author_id))];
 const profiles=ids.length?await supabaseClient.from("profiles").select("id,username,display_name").in("id",ids):{data:[],error:null};
 const names=new Map((profiles.data||[]).map(row=>[row.id,row.display_name||row.username||"TikNation member"]));
 dreamboardRows=dreamboardRows.map(row=>({...row,author_name:names.get(row.author_id)||"TikNation member"}));
 renderDreamboard();
}
$("#dreamboard-form")?.addEventListener("submit",async event=>{
 event.preventDefault();if(!currentUser){openAuthDialog();toast("Sign in to post on the Dreamboard.");return}
 const title=$("#dreamboard-title").value.trim(),body=$("#dreamboard-body").value.trim(),category=$("#dreamboard-category").value,link=$("#dreamboard-link").value.trim();
 if(title.length<3||!body){toast("Add a title and a message before posting.");return}
 if(link&&!/^https?:\/\//i.test(link)){toast("Invitation links must start with https:// or http://.");return}
 const button=$("#dreamboard-publish");button.disabled=true;button.textContent="Posting…";
 const result=await supabaseClient.from("dreamboard_posts").insert({author_id:currentUser.id,category,title,body,link_url:link||null}).select("id,author_id,category,title,body,link_url,created_at").single();
 button.disabled=false;button.textContent="Post to the Dreamboard ↗";
 if(result.error){toast("Your Dreamboard post could not be published.");return}
 const row={...result.data,author_name:currentProfile?.display_name||currentProfile?.username||"TikNation member"};
 dreamboardRows.unshift(row);renderDreamboard();$("#dreamboard-form").reset();toast("Your post is on the Dreamboard!");
});
$("#dreamboard-filters")?.addEventListener("click",event=>{
 const button=event.target.closest("[data-dreamboard-filter]");if(!button)return;dreamboardFilter=button.dataset.dreamboardFilter;
 $("#dreamboard-filters").querySelectorAll("button").forEach(item=>{const active=item===button;item.classList.toggle("is-active",active);item.setAttribute("aria-pressed",String(active))});renderDreamboard();
});
$("#dreamboard-list")?.addEventListener("click",async event=>{
 const remove=event.target.closest("[data-delete-dreamboard]"),share=event.target.closest("[data-share-dreamboard]");
 if(remove){if(!currentUser)return;remove.disabled=true;const result=await supabaseClient.from("dreamboard_posts").delete().eq("id",remove.dataset.deleteDreamboard).eq("author_id",currentUser.id);if(result.error){remove.disabled=false;toast("This Dreamboard post could not be deleted.");return}dreamboardRows=dreamboardRows.filter(row=>row.id!==remove.dataset.deleteDreamboard);renderDreamboard();toast("Your post was removed.");return}
 if(share){const row=dreamboardRows.find(item=>item.id===share.dataset.shareDreamboard);if(!row)return;const url=location.origin+location.pathname+"?dreamboard=1#dreamboard";try{if(navigator.share)await navigator.share({title:"TikNation Dreamboard",text:"Join me on the Dreamboard! "+row.title,url});else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText("Join me on TikNation's Dreamboard! "+row.title+" — "+url);toast("Dreamboard invitation copied!")}else toast("Sharing is not supported by this browser yet.")}catch(error){if(error?.name!=="AbortError")toast("This invitation could not be shared.")}}
});
$("#dreamboard-invite")?.addEventListener("click",async()=>{
 const url=location.origin+location.pathname+"?dreamboard=1#dreamboard",text="Come join me on TikNation's Dreamboard — our place for community news, events, invitations, and creator celebrations! "+url;
 try{if(navigator.share)await navigator.share({title:"Join the TikNation Dreamboard",text,url});else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);toast("Dreamboard invitation link copied!")}else toast("Sharing is not supported by this browser yet.")}catch(error){if(error?.name!=="AbortError")toast("The invitation could not be shared.")}
});


// Private group messaging uses the existing member-only conversation tables.
let activeGroupConversationId = null;
let groupMessageChannel = null;
async function loadGroupInbox(){
 const host=$("#group-inbox-list");if(!host)return;
 if(!currentUser||!supabaseClient){host.innerHTML='<p class="subcopy">Sign in to see your group chats.</p>';return}
 host.innerHTML='<p class="subcopy">Loading group chats…</p>';
 const result=await supabaseClient.from("group_conversations").select("id,title,created_at").order("created_at",{ascending:false}).limit(60);
 if(result.error){host.innerHTML='<p class="subcopy">Group chats could not load. Please refresh.</p>';return}
 const rows=result.data||[];
 host.innerHTML=rows.length?rows.map(row=>'<button type="button" class="inbox-row group-inbox-row" data-open-group-chat="'+escaped(row.id)+'" data-group-chat-title="'+escaped(row.title)+'"><span class="comment-avatar group-chat-avatar">✦</span><span class="inbox-row-copy"><strong>'+escaped(row.title)+'</strong><small>Private group · Open conversation</small></span><time>'+escaped(new Date(row.created_at).toLocaleDateString())+'</time></button>').join(""):'<p class="subcopy">No group chats yet. Start one and invite your people.</p>';
}
function openGroupChat(conversationId,title){
 if(!currentUser){openAuthDialog();toast("Sign in to open group chats.");return}
 activeGroupConversationId=conversationId;$("#group-thread-title").textContent=title||"Group chat";$("#group-thread-status").textContent="Loading your crew…";$("#group-thread-list").innerHTML="";$("#group-thread-dialog").showModal();loadGroupMessages();
 if(groupMessageChannel)supabaseClient.removeChannel(groupMessageChannel);
 groupMessageChannel=supabaseClient.channel("group-chat-"+conversationId).on("postgres_changes",{event:"INSERT",schema:"public",table:"group_conversation_messages",filter:"conversation_id=eq."+conversationId},()=>loadGroupMessages()).subscribe();
}
async function loadGroupMessages(){
 if(!currentUser||!activeGroupConversationId)return;
 const host=$("#group-thread-list");
 const result=await supabaseClient.from("group_conversation_messages").select("id,sender_id,body,created_at").eq("conversation_id",activeGroupConversationId).order("created_at",{ascending:true}).limit(150);
 if(result.error){$("#group-thread-status").textContent="Group messages could not load. Please try again.";return}
 const rows=result.data||[],ids=[...new Set(rows.map(row=>row.sender_id))];
 const profiles=ids.length?await supabaseClient.from("profiles").select("id,username,display_name").in("id",ids):{data:[],error:null};
 const names=new Map((profiles.data||[]).map(row=>[row.id,row.display_name||row.username||"TikNation member"]));
 host.innerHTML=rows.length?rows.map(row=>'<article class="message-bubble '+(row.sender_id===currentUser.id?"mine":"theirs")+'"><small class="group-message-author">'+escaped(names.get(row.sender_id)||"TikNation member")+'</small><p>'+escaped(row.body)+'</p><small>'+escaped(new Date(row.created_at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}))+'</small></article>').join(""):'<p class="subcopy">Your group is ready. Send the first message!</p>';
 $("#group-thread-status").textContent="Private group · "+rows.length+" message"+(rows.length===1?"":"s");host.scrollTop=host.scrollHeight;
}
$("#messages-open")?.addEventListener("click",()=>loadGroupInbox());
$("#group-chat-create")?.addEventListener("click",()=>{
 if(!currentUser){openAuthDialog();toast("Sign in to start a group chat.");return}
 $("#group-chat-dialog").showModal();
});
$("#group-chat-close")?.addEventListener("click",()=>$("#group-chat-dialog").close());
$("#group-thread-close")?.addEventListener("click",()=>{if(groupMessageChannel){supabaseClient.removeChannel(groupMessageChannel);groupMessageChannel=null}activeGroupConversationId=null;$("#group-thread-dialog").close()});
$("#group-inbox-list")?.addEventListener("click",event=>{
 const row=event.target.closest("[data-open-group-chat]");if(!row)return;
 $("#inbox-dialog").close();openGroupChat(row.dataset.openGroupChat,row.dataset.groupChatTitle);
});
$("#group-chat-form")?.addEventListener("submit",async event=>{
 event.preventDefault();if(!currentUser||!supabaseClient)return;
 const title=$("#group-chat-title").value.trim().slice(0,80);
 const handles=[...new Set($("#group-chat-members").value.split(/[\s,;]+/).map(value=>value.trim().replace(/^@/,"").toLowerCase()).filter(Boolean))];
 if(title.length<2||!handles.length){toast("Add a group name and at least one creator username.");return}
 const button=$("#group-chat-submit");button.disabled=true;button.textContent="Creating…";
 const lookups=await Promise.all(handles.map(username=>supabaseClient.from("profiles").select("id,username").ilike("username",username).limit(1).maybeSingle()));
 const matched=lookups.map(item=>item.data).filter(Boolean);
 const memberIds=[...new Set([currentUser.id,...matched.map(item=>item.id)])];
 if(memberIds.length<2){button.disabled=false;button.textContent="Create group ↗";toast("No matching creator usernames were found. Check the usernames and try again.");return}
 const conversationId=crypto.randomUUID();
 const created=await supabaseClient.from("group_conversations").insert({id:conversationId,created_by:currentUser.id,title});
 if(created.error){button.disabled=false;button.textContent="Create group ↗";toast("The group chat could not be created.");return}
 const joined=await supabaseClient.from("group_conversation_participants").insert(memberIds.map(user_id=>({conversation_id:conversationId,user_id})));
 button.disabled=false;button.textContent="Create group ↗";
 if(joined.error){toast("The group was created, but its invitations could not be completed. Please try again.");return}
 const missing=handles.filter(handle=>!matched.some(item=>String(item.username||"").toLowerCase()===handle));
 $("#group-chat-dialog").close();$("#group-chat-form").reset();$("#inbox-dialog").close();
 toast(missing.length?"Group created. Some usernames were not found: "+missing.map(name=>"@"+name).join(", "):"Your group chat is ready!");
 openGroupChat(conversationId,title);loadGroupInbox();
});
$("#group-message-form")?.addEventListener("submit",async event=>{
 event.preventDefault();if(!currentUser||!activeGroupConversationId)return;
 const field=$("#group-message-input"),button=$("#group-message-send"),body=field.value.trim();if(!body)return;
 button.disabled=true;
 const result=await supabaseClient.from("group_conversation_messages").insert({conversation_id:activeGroupConversationId,sender_id:currentUser.id,body});
 button.disabled=false;
 if(result.error){toast("Your group message could not be sent. Check that you're still a member.");return}
 field.value="";await loadGroupMessages();toast("Group message sent.");
});


/* TikNation Creator Network: authenticated applications, founder review, and featured members. */
function creatorNetworkEscape(value){
 return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function creatorNetworkDate(value){
 const date=new Date(value);return Number.isNaN(date.getTime())?"":date.toLocaleDateString([],{month:"short",day:"numeric",year:"numeric"});
}
async function loadCreatorNetwork(){
 const root=$("#page-creator-network");if(!root)return;
 const client=window.__TIKNATION_SUPABASE_CLIENT||supabaseClient;
 const state=$("#creator-network-application-state"),form=$("#creator-network-form"),open=$("#creator-network-apply-open"),formStatus=$("#creator-network-form-status");
 const featured=$("#creator-network-featured-creators");
 if(!client){if(state)state.textContent="Account services are unavailable. Please refresh and try again.";return}
 try{
  const sessionResult=await client.auth.getSession();
  const user=sessionResult.data?.session?.user||currentUser;
  if(!user){
   if(state)state.textContent="Sign in to submit an application and track its review status.";
   if(open)open.textContent="Sign in to apply ↗";
   if(form)form.classList.add("hidden");
  }else{
   if(open)open.textContent="Apply to join ↗";
   const result=await client.from("creator_network_applications").select("id,created_at,status,reviewer_note,creator_handle").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
   if(result.error)throw result.error;
   const application=result.data;
   if(application && ["pending","approved"].includes(application.status)){
    if(form)form.classList.add("hidden");
    if(open)open.classList.add("hidden");
    if(state){state.classList.remove("hidden");state.innerHTML=application.status==="approved"
      ?'<strong>✦ You are part of the Creator Network.</strong><span>Your application was approved. Welcome aboard!</span>'
      :'<strong>⏳ Application received.</strong><span>Your application for '+creatorNetworkEscape(application.creator_handle)+' is awaiting review. Submitted '+creatorNetworkDate(application.created_at)+'.</span>';}
   }else{
    if(state){state.classList.remove("hidden");state.textContent=application?.status==="rejected"?"Your previous application was not approved. You may submit a new application when you're ready.":"Your Creator Network application is ready when you are.";}
    if(open)open.classList.remove("hidden");
    if(form)form.classList.add("hidden");
   }
  }
 }catch(error){if(state)state.textContent="We couldn't load your application status. Please try again.";console.warn("Creator Network application status:",error)}
 try{
  const result=await client.from("creator_network_members").select("user_id,joined_at,featured_order,profiles(username,display_name,avatar_url)").eq("featured",true).order("featured_order",{ascending:true}).limit(12);
  if(result.error)throw result.error;
  const creators=result.data||[];
  const count=$("#creator-network-featured-count");if(count)count.textContent=String(creators.length);
  if(featured){
   featured.innerHTML=creators.length?creators.map(member=>{
    const profile=member.profiles||{},name=profile.display_name||profile.username||"TikNation creator",handle=profile.username?"@"+profile.username:"Creator";
    return '<article class="creator-network-featured-card"><div class="creator-network-featured-avatar">'+creatorNetworkEscape((name.trim()[0]||"✦").toUpperCase())+'</div><div><strong>'+creatorNetworkEscape(name)+'</strong><small>'+creatorNetworkEscape(handle)+'</small></div><span class="creator-network-member-star">✦</span></article>';
   }).join(""):'<div class="creator-network-empty"><span>🌟</span><strong>Featured creators are on the way.</strong><p>Creator spotlights will appear here as members are welcomed and featured.</p></div>';
  }
 }catch(error){if(featured)featured.textContent="Featured creators are temporarily unavailable.";console.warn("Creator Network featured creators:",error)}
 await loadCreatorNetworkAdmin(client);
}
async function loadCreatorNetworkAdmin(client){
 const panel=$("#creator-network-admin");if(!panel)return;
 const status=$("#creator-network-admin-status"),applications=$("#creator-network-admin-applications"),members=$("#creator-network-admin-members");
 try{
  const [appResult,memberResult]=await Promise.all([
   client.rpc("creator_network_founder_list_applications"),
   client.rpc("creator_network_founder_list_members")
  ]);
  if(appResult.error||memberResult.error)throw appResult.error||memberResult.error;
  panel.classList.remove("hidden");
  if(status)status.textContent="Founder access verified · secure review tools available.";
  const apps=appResult.data||[],roster=memberResult.data||[];
  if(applications)applications.innerHTML=apps.length?apps.map(item=>{
   const title=item.profile_display_name||item.profile_username||item.creator_handle;
   const link=item.portfolio_url?'<a href="'+creatorNetworkEscape(item.portfolio_url)+'" target="_blank" rel="noopener noreferrer">Open creator link ↗</a>':"";
   const note=item.reviewer_note?'<p class="creator-network-review-note">Review note: '+creatorNetworkEscape(item.reviewer_note)+'</p>':"";
   const controls=item.status==="pending"?'<label>Private reviewer note<textarea data-network-note="'+creatorNetworkEscape(item.id)+'" rows="2" maxlength="2000" placeholder="Add at least 12 characters…"></textarea></label><div class="creator-network-review-actions"><button type="button" data-network-review="approved" data-application-id="'+creatorNetworkEscape(item.id)+'">Approve</button><button type="button" data-network-review="rejected" data-application-id="'+creatorNetworkEscape(item.id)+'">Decline</button></div>':'<span class="creator-network-review-status">'+creatorNetworkEscape(item.status)+'</span>';
   return '<article class="creator-network-admin-card"><div class="creator-network-admin-card-top"><strong>'+creatorNetworkEscape(title)+'</strong><span>'+creatorNetworkEscape(item.status)+'</span></div><p>'+creatorNetworkEscape(item.creator_handle)+' · '+creatorNetworkEscape(item.creator_focus)+'</p><p>'+creatorNetworkEscape(item.why_join)+'</p>'+link+note+controls+'</article>';
  }).join(""):'<p class="creator-network-admin-empty">No applications have been submitted yet.</p>';
  if(members)members.innerHTML=roster.length?roster.map(member=>{
   const name=member.display_name||member.username||"Creator";
   return '<article class="creator-network-member-row"><div><strong>'+creatorNetworkEscape(name)+'</strong><small>@'+creatorNetworkEscape(member.username||"creator")+'</small></div><button type="button" data-network-feature="'+creatorNetworkEscape(member.user_id)+'" data-featured="'+String(!!member.featured)+'">'+(member.featured?"Remove feature":"Feature creator")+'</button></article>';
  }).join(""):'<p class="creator-network-admin-empty">Approved members will appear here.</p>';
 }catch(error){
  panel.classList.add("hidden");
  if(status)status.textContent="Founder review tools require an authorized founder account and a recent multi-factor authentication check.";
  console.info("Creator Network founder tools are not available in this session.");
 }
}
function initCreatorNetwork(){
 const root=$("#page-creator-network");if(!root||root.dataset.networkReady==="true")return;root.dataset.networkReady="true";
 const open=$("#creator-network-apply-open"),form=$("#creator-network-form"),close=$("#creator-network-form-close"),status=$("#creator-network-form-status");
 open?.addEventListener("click",async()=>{
  const client=window.__TIKNATION_SUPABASE_CLIENT||supabaseClient;
  const session=client?await client.auth.getSession():null;
  if(!session?.data?.session){openAuthDialog();return}
  form?.classList.remove("hidden");open.classList.add("hidden");form?.scrollIntoView({behavior:"smooth",block:"center"});
 });
 close?.addEventListener("click",()=>{form?.classList.add("hidden");open?.classList.remove("hidden");if(status)status.textContent="";});
 form?.addEventListener("submit",async event=>{
  event.preventDefault();if(!form.reportValidity())return;
  const client=window.__TIKNATION_SUPABASE_CLIENT||supabaseClient,button=form.querySelector('[type="submit"]');
  if(!client){if(status)status.textContent="Account services are unavailable. Please refresh.";return}
  button.disabled=true;button.textContent="Submitting securely…";
  try{
   const session=await client.auth.getSession(),user=session.data?.session?.user||currentUser;
   if(!user){openAuthDialog();throw new Error("Please sign in before submitting your application.");}
   const data=Object.fromEntries(new FormData(form).entries());
   const payload={user_id:user.id,creator_handle:String(data.creator_handle||"").trim(),creator_focus:data.creator_focus,why_join:String(data.why_join||"").trim(),portfolio_url:String(data.portfolio_url||"").trim()||null};
   const result=await client.from("creator_network_applications").insert(payload).select("id,status,created_at").single();
   if(result.error)throw result.error;
   form.reset();form.classList.add("hidden");open.classList.add("hidden");
   if(status)status.textContent="Application submitted successfully. You can track its status here.";
   await loadCreatorNetwork();
  }catch(error){if(status)status.textContent=error?.code==="23505"?"You already have an active application in review or are already a member.":(error?.message||"We couldn't submit your application. Please try again.");}
  finally{button.disabled=false;button.textContent="Submit application ✧";}
 });
 $("#creator-network-admin")?.addEventListener("click",async event=>{
  const review=event.target.closest("[data-network-review]");
  if(review){
   const id=review.dataset.applicationId,note=$('[data-network-note="'+CSS.escape(id)+'"]')?.value.trim();
   if(!note||note.length<12){toast("Please add a private review note of at least 12 characters.");return}
   review.disabled=true;
   const result=await (window.__TIKNATION_SUPABASE_CLIENT||supabaseClient).rpc("creator_network_founder_review_application",{p_application_id:id,p_status:review.dataset.networkReview,p_reviewer_note:note});
   if(result.error){toast(result.error.message||"Review could not be saved.");review.disabled=false;return}
   toast("Application review saved.");await loadCreatorNetwork();return;
  }
  const feature=event.target.closest("[data-network-feature]");
  if(feature){
   const next=feature.dataset.featured!=="true";feature.disabled=true;
   const result=await (window.__TIKNATION_SUPABASE_CLIENT||supabaseClient).rpc("creator_network_founder_set_featured",{p_user_id:feature.dataset.networkFeature,p_featured:next,p_featured_order:100});
   if(result.error){toast(result.error.message||"Featured status could not be updated.");feature.disabled=false;return}
   toast(next?"Creator featured.":"Creator spotlight removed.");await loadCreatorNetwork();
  }
 });
 loadCreatorNetwork();
}
initCreatorNetwork();

const launchParams=new URLSearchParams(location.search);
if(launchParams.get("dreamboard")==="1"){go("dreamboard")}
else if(launchParams.has("midnight-district")){go("after-dark")}

/* Wonderverse interactive instruments */
(()=>{
 const root=document.getElementById("creator-realm");if(!root)return;
 const status=document.getElementById("realm-status"),title=document.getElementById("realm-item-title"),desc=document.getElementById("realm-item-description"),actions=document.getElementById("realm-actions"),held=document.getElementById("realm-held-prop"),mix=document.getElementById("realm-mix-status");
 const items={
  guitar:{name:"Crystal guitar",emoji:"🎸",description:"Pick it up, then strum the strings. Each strum plays a bright plucked chord.",pickup:true},
  keys:{name:"Starlight keyboard",emoji:"🎹",description:"Play a little melody on the enchanted keys.",pickup:false},
  drums:{name:"Moon drums",emoji:"🥁",description:"Tap out a beat and feel the glade light up.",pickup:false},
  mic:{name:"Echo microphone",emoji:"🎤",description:"Pick up the mic and trigger a magical vocal echo effect.",pickup:true},
  dj:{name:"Prism DJ deck",emoji:"🎛️",description:"Mix a loop, add a beat, and shift the sound.",pickup:false}
 };
 let selected=null,carried=null,audio=null,master=null,step=0;
 function sound(){const C=window.AudioContext||window.webkitAudioContext;if(!C){mix.textContent="Audio isn't supported in this browser.";return false}if(!audio){audio=new C();master=audio.createGain();master.gain.value=.22;master.connect(audio.destination)}if(audio.state==="suspended")audio.resume();return true}
 function tone(freq,duration=.34,wave="triangle",volume=.24,delay=0){if(!sound())return;const now=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();osc.type=wave;osc.frequency.setValueAtTime(freq,now);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.018);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(gain);gain.connect(master);osc.start(now);osc.stop(now+duration+.03)}
 function chord(){const chords=[[196,247,294,392],[220,262,330,440],[174,220,262,349],[196,247,311,392]];const c=chords[step++%chords.length];c.forEach((n,i)=>tone(n,.72,"triangle",.16,i*.035));flash("guitar");mix.textContent="♪ Strum! Your crystal guitar is singing."}
 function flash(id){root.classList.remove("realm-hit");void root.offsetWidth;root.classList.add("realm-hit");const prop=root.querySelector('[data-realm-item="'+id+'"]');if(prop){prop.classList.add("is-selected");setTimeout(()=>prop.classList.remove("is-selected"),500)}}
 function render(){const item=items[selected];if(!item){title.textContent="Choose something to play";desc.textContent="Tap an instrument in the glade to get started.";actions.innerHTML='<p class="realm-empty-hint">Your instruments are waiting in the glade.</p>';return}
 title.textContent=item.name;desc.textContent=item.description;
 let html="";
 if(item.pickup){html=carried===selected?'<button class="realm-action primary" data-realm-action="play">♪ Play / use</button><button class="realm-action" data-realm-action="putdown">Put it down</button>':'<button class="realm-action primary" data-realm-action="pickup">✋ Pick it up</button>'}
 if(selected==="guitar"&&carried==="guitar")html+='<button class="realm-action" data-realm-action="strum">🎸 Strum strings</button><button class="realm-action" data-realm-action="riff">✨ Play a riff</button>';
 if(selected==="keys")html+='<button class="realm-action primary" data-realm-action="melody">🎼 Play melody</button>'+[0,1,2,3,4,5,6].map((n)=>'<button class="realm-action" data-note="'+n+'">'+["C","D","E","F","G","A","B"][n]+'</button>').join("");
 if(selected==="drums")html+='<button class="realm-action primary" data-realm-action="beat">🥁 Play a beat</button><button class="realm-action" data-realm-action="fill">🥁 Drum fill</button>';
 if(selected==="mic"&&carried==="mic")html+='<button class="realm-action primary" data-realm-action="echo">🎤 Echo effect</button><button class="realm-action" data-realm-action="putdown">Put it down</button>';
 if(selected==="dj")html+='<button class="realm-action primary" data-realm-action="mix">▶ Start mix</button><button class="realm-action" data-realm-action="drop">✨ Add a drop</button><button class="realm-action" data-realm-action="stop">■ Stop mix</button>';
 actions.innerHTML=html;
 }
 root.querySelectorAll("[data-realm-item]").forEach(button=>button.addEventListener("click",()=>{selected=button.dataset.realmItem;status.textContent=items[selected].name+" selected";root.querySelectorAll("[data-realm-item]").forEach(b=>b.classList.toggle("is-selected",b===button));render()}));
 actions.addEventListener("click",event=>{const b=event.target.closest("button");if(!b)return;const a=b.dataset.realmAction,n=Number(b.dataset.note);if(a==="pickup"){carried=selected;held.textContent=items[selected].emoji;held.classList.remove("hidden");mix.textContent="You picked up the "+items[selected].name.toLowerCase()+".";render();return}if(a==="putdown"){carried=null;held.classList.add("hidden");mix.textContent="You set it down gently.";render();return}
 if(a==="strum"||a==="play"&&selected==="guitar"){chord();return}if(a==="riff"){[196,247,294,330,392,494].forEach((v,i)=>tone(v,.25,"triangle",.16,i*.13));flash("guitar");mix.textContent="✨ A little guitar riff!";return}
 if(a==="melody"){[262,330,392,523,392,330,294,262].forEach((v,i)=>tone(v,.22,"sine",.19,i*.19));flash("keys");mix.textContent="♪ A starlight melody!";return}if(Number.isInteger(n)&&b.hasAttribute("data-note")){tone([262,294,330,349,392,440,494][n],.5,"sine",.22);flash("keys");return}
 if(a==="beat"||a==="fill"){const seq=a==="beat"?[0,.25,.5,.75]:[0,.12,.24,.36,.52,.68,.84];seq.forEach((d,i)=>{tone(i%2?115:75,.12,"sine",.3,d);tone(800+(i%3)*120,.045,"square",.035,d)});flash("drums");mix.textContent="🥁 Beat playing in the glade!";return}
 if(a==="echo"){[440,554,659,880].forEach((v,i)=>tone(v,.5,"sine",.14,i*.18));flash("mic");mix.textContent="🎤 Echo magic activated!";return}
 if(a==="mix"){[110,165,220,330,440,330,220,165].forEach((v,i)=>tone(v,.16,"sawtooth",.09,i*.18));flash("dj");mix.textContent="▶ Your prism mix is playing.";return}if(a==="drop"){[55,110,220,440,880].forEach((v,i)=>tone(v,.4,"sawtooth",.16,i*.08));flash("dj");mix.textContent="💥 Magical drop!";return}if(a==="stop"){if(audio){audio.close();audio=null;master=null}mix.textContent="Mix stopped.";return}
 });
 root.querySelectorAll("[data-realm-effect]").forEach(button=>button.addEventListener("click",()=>{const key=button.dataset.realmEffect,on=button.getAttribute("aria-pressed")!=="true";button.setAttribute("aria-pressed",String(on));root.dataset[key]=on?"on":"off";mix.textContent=key.charAt(0).toUpperCase()+key.slice(1)+(on?" enabled.":" softened.");}));
 status.textContent="Ready to explore";root.dataset.sparkles="on";root.dataset.aurora="on";root.dataset.fog="on";root.dataset.lights="on";
})();


/* VIP After Dark — provider-backed 18+ verification */
(function initVipAgeVerification(){
  const gate=document.getElementById("after-dark-gate");
  const room=document.getElementById("after-dark-room");
  const button=document.getElementById("after-dark-enter");
  const statusLine=gate?.querySelector(".nocturne-verification-status span");
  if(!gate||!room||!button)return;

  // Fail closed until TikNation can fund and configure a vetted age-assurance provider.
  room.classList.add("hidden");
  gate.classList.remove("hidden");
  if(statusLine)statusLine.textContent="Secure age verification is not connected yet. The entrance will remain locked until TikNation can provide a vetted, privacy-respecting option at no cost to members.";
  button.disabled=true;
  button.textContent="VIP ACCESS COMING SOON";
  button.setAttribute("aria-disabled","true");
  button.title="VIP access will open only after a vetted, privacy-respecting age-verification option is available at no cost to members.";

  window.tikNationAfterDarkEnter=()=>false;
  window.refreshTikNationVipAgeGate=()=>{
    room.classList.add("hidden");
    gate.classList.remove("hidden");
    return false;
  };
})();
