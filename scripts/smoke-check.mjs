import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const read = path => readFile(new URL(path, import.meta.url), "utf8");
const root = new URL("../", import.meta.url);
const [html, sw, manifestText] = await Promise.all([
  readFile(new URL("index.html", root), "utf8"),
  readFile(new URL("sw.js", root), "utf8"),
  readFile(new URL("manifest.json", root), "utf8")
]);

const localAssets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
  .map(match => match[1])
  .filter(value => value.startsWith("./") && !value.startsWith("./#"));
for (const asset of localAssets) {
  const cleanPath = decodeURIComponent(asset.split("?")[0].split("#")[0]);
  try {
    await readFile(new URL(cleanPath, root));
  } catch {
    assert.fail(`HTML references a missing local asset: ${asset}`);
  }
}

const elementIds = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const duplicateIds = elementIds.filter((id, index) => elementIds.indexOf(id) !== index);
assert.deepEqual([...new Set(duplicateIds)], [], "HTML element IDs must be unique");

const pageIds = new Set([...html.matchAll(/<section[^>]*\bid=["']page-([^"']+)["']/g)].map(match => match[1]));
const navigationTargets = [...html.matchAll(/\bdata-page=["']([^"']+)["']/g)].map(match => match[1]);
for (const target of navigationTargets) {
  assert.ok(pageIds.has(target), `Navigation points to a missing page: ${target}`);
}
assert.ok(pageIds.has("profile"), "Creator profile page must remain available");
assert.ok(html.includes('id="profile-stat-creations"') && html.includes('id="profile-stat-followers"') && html.includes('id="profile-stat-following"'), "Creator profile statistics must use data-bound elements");
const profileStats = html.match(/<div class="stats"[^>]*>[\s\S]*?<\/div>/)?.[0] || "";
assert.doesNotMatch(profileStats, /<strong>\s*\d+\s*<\/strong>/, "Profile statistics must not contain fabricated hardcoded numbers");

const app = await readFile(new URL("app.js", root), "utf8");
const paymentRuntime = await readFile(new URL("supabase/functions/tiknation-payments/index.ts", root), "utf8");
assert.ok(paymentRuntime.includes("Payment processing is disabled") && !paymentRuntime.includes("STRIPE_SECRET_KEY"), "TikNation payment processing must remain explicitly disabled");

assert.ok(html.includes('id="auth-date-of-birth"') && html.includes('id="auth-beta-invite"'), "Signup must collect the private age-eligibility date and beta invitation code");
assert.ok(app.includes("date_of_birth") && app.includes("beta_invite_code"), "Signup must send the required age and invitation metadata to Supabase");
assert.ok(html.includes("invite-only during beta") && app.includes("invite-only during beta"), "Signup must explain the invite-only beta requirements");
const academyRuntime = await readFile(new URL("kaevoryn-academy.js", root), "utf8");
const academyVideoRuntime = await readFile(new URL("kaevoryn-video.js", root), "utf8");
const academyCss = await readFile(new URL("kaevoryn-academy.css", root), "utf8");
assert.doesNotMatch(app, /(?<!\$)\$\([^)]*\)\.forEach/g, "Collection iteration must use the all-matches selector ($$), not the single-element selector ($)");
assert.doesNotMatch(app, /\[\.\.\.\s*\$\(/g, "Spread iteration must use the all-matches selector ($$), not the single-element selector ($)");
assert.ok(app.includes('else if (currentUser)') && app.includes('Profile unavailable'), "Signed-in users without a loaded profile must not be shown the demo profile");
assert.ok(app.includes('currentProfile.id === currentUser.id'), "Authenticated profile data must belong to the active user");
assert.ok(app.includes('authStateRevision'), "Startup session restoration must guard against stale auth events");
assert.ok(app.includes('creatorPortfolioError') && app.includes('"Unavailable"'), "Creator metrics must distinguish unavailable data from real zero counts");


const academyStart = html.indexOf('<section class="page kaevoryn-academy-page" id="page-kaevoryn-academy">');
const academyEnd = html.indexOf('<section class="page" id="page-safety-academy">', academyStart);
const academyPage = academyStart >= 0 && academyEnd > academyStart ? html.slice(academyStart, academyEnd) : "";
assert.ok(academyPage.includes("Living Memories") && academyPage.includes("Technology & AI"), "Kaevoryn Academy must include its core learning departments");
for (const lesson of ["memory","archive","ai","privacy","story","everyday"]) assert.ok(academyPage.includes('data-ka-lesson="'+lesson+'"'), "Academy lesson completion control is missing: "+lesson);
assert.equal((academyPage.match(/class="ka-academy-lesson-guide"/g)||[]).length, 6, "All six Academy lessons must contain readable lesson material");
assert.ok(academyPage.includes("AI-generated") && academyPage.includes("permission"), "Academy lessons must explain AI disclosure and permission");
assert.ok(academyRuntime.includes("tiknation-kaevoryn-academy-progress-v1"), "Academy must retain guest progress locally");
assert.ok(academyRuntime.includes('guestKey + ":" + user.id'), "Signed-in Academy progress must be scoped to each account");
assert.ok(academyRuntime.includes("syncGuestProgress"), "Learners must be able to explicitly transfer guest progress to their account");
assert.ok(academyRuntime.includes("academy_lesson_progress"), "Academy progress must sync through the secured database");
assert.ok(academyRuntime.includes("ka-academy-room-open"), "Academy classroom must notify the live video client when a room opens");
assert.ok(academyVideoRuntime.includes("RTCPeerConnection") && academyVideoRuntime.includes("getUserMedia"), "Academy must provide browser-based live video and microphone access");
assert.ok(academyVideoRuntime.includes("academy_video_signals") && academyVideoRuntime.includes("Leave video"), "Academy video must use the protected signaling table and provide a leave control");
assert.ok(academyRuntime.includes("optional live video when your browser and network support it") && !academyRuntime.includes("video calls are not included yet"), "Academy workshop copy must accurately describe optional live video");
assert.ok(academyRuntime.includes("No workshops have been published yet.") && academyRuntime.includes("data-ka-scroll-instructor"), "Academy must explain why learners cannot join when no workshops exist and offer the volunteer path");
assert.ok(academyRuntime.includes("enrolled||isInstructor?`<button type=\"button\" data-ka-room="), "Only enrolled learners and workshop instructors should see the classroom entry control");
assert.ok(academyCss.includes(".ka-workshop-empty") && html.includes("kaevoryn-academy.js?v=20270101-workshop-join-v1") && sw.includes("kaevoryn-academy.js?v=20270101-workshop-join-v1"), "Academy empty-state styling and runtime cache versions must be present and aligned");
assert.ok(html.includes("kaevoryn-academy.js?v=20270101-workshop-join-v1") && sw.includes("kaevoryn-academy.js?v=20270101-workshop-join-v1"), "Academy runtime cache versions must stay aligned across the app shell and service worker");
assert.ok(academyCss.includes(".ka-video-panel") && html.includes("kaevoryn-video.js"), "Academy live video controls and client script must be included in the app shell");
const academyVideoMigration = await readFile(new URL("supabase/migrations/20261231232415_academy_video_classroom_signaling.sql", root), "utf8");
assert.match(academyVideoMigration, /enable row level security/i, "Academy video signaling must enforce row-level security");
assert.match(academyVideoMigration, /academy_enrollments/i, "Only workshop members may access Academy video signaling");
assert.match(academyVideoMigration, /supabase_realtime add table/i, "Academy video signaling must be published to Realtime");
assert.ok(academyRuntime.includes("loadInstructors") && academyRuntime.includes("academy_instructors"), "Academy must display its approved instructor directory");
assert.ok(academyRuntime.includes("data-ka-leave") && academyRuntime.includes('.from("academy_enrollments").delete()'), "Learners must be able to leave a workshop enrollment.");
assert.ok(academyRuntime.includes('row.user_id===user?.id?"You":"Participant"') && academyRuntime.includes("textContent=row.body"), "Classroom messages must identify the sender without rendering untrusted HTML");
assert.ok(academyPage.includes("Progress is saved on this device"), "Academy must explain local progress for signed-out learners");

const liveChatMigration = await readFile(new URL("supabase/migrations/20270101235024_tighten_live_chat_visibility.sql", root), "utf8");
assert.match(liveChatMigration, /Viewers read filtered LIVE chat/, "LIVE chat must use one privacy-filtered read policy");
assert.match(liveChatMigration, /private\.is_blocked_with_user/, "LIVE chat must hide messages from blocked accounts");
assert.match(liveChatMigration, /tiknation_comment_passes_hidden_words/, "LIVE chat must enforce viewer hidden-word preferences");
assert.match(liveChatMigration, /s\.status = 'live'/, "LIVE chat must be limited to active broadcasts");

const privacyMigration = await readFile(new URL("supabase/migrations/20261214213000_remove_legacy_public_follow_read_policy.sql", root), "utf8");
assert.match(privacyMigration, /drop policy if exists "Enable read access for all users" on public\.follows/i, "Follow privacy migration must remove the legacy unconditional public-read policy");

const profileGrantsMigration = await readFile(new URL("supabase/migrations/20261214213500_restrict_profiles_client_column_privileges.sql", root), "utf8");
assert.ok(profileGrantsMigration.includes("revoke select, insert, update on table public.profiles from anon, authenticated"), "Profile migration must remove broad client table privileges");
assert.ok(profileGrantsMigration.includes("grant select (id, username, display_name, bio, avatar_url)"), "Anonymous profile access must be limited to public fields");
assert.ok(profileGrantsMigration.includes("grant update (display_name, bio, avatar_url)"), "Signed-in profile updates must be limited to editable public fields");

const groupDiscussionMigration = await readFile(new URL("supabase/migrations/20261214221500_revoke_anon_group_discussion_access.sql", root), "utf8");
assert.ok(groupDiscussionMigration.includes("revoke all privileges on table public.community_discussion_posts from anon"), "Group discussion posts must not grant anonymous table access");
assert.ok(groupDiscussionMigration.includes("revoke all privileges on table public.community_discussion_comments from anon"), "Group discussion comments must not grant anonymous table access");






const volunteerMigration = await readFile(new URL("supabase/migrations/20261214233000_create_safety_media_volunteer_applications.sql", root), "utf8");
assert.match(volunteerMigration, /enable row level security/i, "Volunteer applications must enforce RLS");
assert.match(volunteerMigration, /revoke all privileges on table public\.safety_media_volunteer_applications from anon, authenticated/i, "Volunteer application table must revoke broad client privileges");
assert.match(volunteerMigration, /using \(\(select auth\.uid\(\)\) = user_id\)/i, "Volunteer application reads must be owner-only");
assert.match(volunteerMigration, /status = 'withdrawn'/i, "Volunteers must be able to withdraw their own application");
assert.ok(html.includes('id="safety-volunteer-form"') && html.includes('id="safety-volunteer-media-consent"'), "Safety Center must expose the volunteer form and separate media consent");
assert.ok(app.includes('safety_media_volunteer_applications') && app.includes('media_consent:mediaConsent'), "Volunteer consent choices must be saved to the private application table");
assert.ok(app.includes('loadSafetyVolunteerStatus()'), "Safety Center must load the signed-in user's volunteer application status");
assert.ok(html.includes('id="safety-volunteer-refresh"') && app.includes('addEventListener("click",loadSafetyVolunteerStatus)'), "Volunteers must be able to refresh their private application status");
assert.ok(!app.includes("review workflow is not live yet"), "Application receipt must not claim the connected founder review workflow is unavailable");
const safetyWorkflows = await readFile(new URL("supabase/migrations/20261215010000_add_safety_volunteer_age_and_asset_release_workflows.sql", root), "utf8");
assert.match(safetyWorkflows, /enable row level security/gi, "Age and release tables must enforce RLS");
assert.match(safetyWorkflows, /moderator_private\.assert_tiknation_founder\(\)/, "Age and release review RPCs must require founder authorization");
assert.match(safetyWorkflows, /revoke all on function public\.tiknation_founder_review_safety_media_release/, "Asset release review RPC must not be public");
assert.ok(html.includes('id="safety-age-verification-form"') && html.includes('id="safety-media-release-form"'), "Safety Center must expose age verification and asset-specific release request forms");
assert.ok(app.includes('tiknation_founder_review_safety_age_verification') && app.includes('tiknation_founder_review_safety_media_release'), "Founder Lock Room must review age and asset release requests");
const mediaChannelMigration = await readFile(new URL("supabase/migrations/20261215010500_constrain_safety_media_release_channels.sql", root), "utf8");
assert.match(mediaChannelMigration, /channels <@ array/i, "Media release placements must be restricted to approved channel choices");
assert.ok(app.includes('data-release-action') && app.includes('update({status:nextStatus})'), "Volunteers must be able to withdraw or request stop-use for their asset-specific releases");
const releaseRevocationMigration = await readFile(new URL("supabase/migrations/20261215011000_add_media_release_revocation_workflow.sql", root), "utf8");
assert.match(releaseRevocationMigration, /cascade_safety_volunteer_withdrawal/, "Withdrawing a volunteer application must cascade to pending media requests");
assert.ok(app.includes('data-release-action="revoke"') && app.includes('revocation_requested'), "Volunteers must be able to request that future use of a recorded asset stop");
assert.ok(!html.includes('type="file" id="safety'), "Safety volunteer flow must not accept identity documents or media uploads");
const ageCancellationMigration = await readFile(new URL("supabase/migrations/20261215013500_cancel_age_checks_when_volunteer_application_closes.sql", root), "utf8");
assert.match(ageCancellationMigration, /status = 'cancelled'/i, "Closing a volunteer application must cancel pending age checks");
assert.match(ageCancellationMigration, /new\.status in \('withdrawn'\s*,\s*'rejected'\)/i, "Age-check cancellation must cover both withdrawn and rejected applications");
assert.ok(app.includes('age.data.status==="cancelled"') && app.includes('row?.status==="rejected"'), "Volunteer status UI must explain cancelled age checks and rejected applications");


const safetyVolunteerReviewMigration = await readFile(new URL("supabase/migrations/20261215001500_add_founder_review_for_safety_volunteers.sql", root), "utf8");
assert.match(safetyVolunteerReviewMigration, /moderator_private\.assert_tiknation_founder\(\)/, "Volunteer review RPCs must require founder authorization");
assert.match(safetyVolunteerReviewMigration, /revoke all on function public\.tiknation_founder_list_safety_volunteer_applications\(\) from public, anon/i, "Volunteer review queue must not be public");
assert.ok(html.includes('id="online-safety-learning-title"') && html.includes("NCMEC NetSmartz videos"), "Safety Center must include child-safety education and trusted video resources");
assert.ok(html.includes('id="trafficking-learning-title"') && html.includes('National Human Trafficking Hotline') && html.includes('DHS Blue Campaign'), "Safety Center must teach trafficking awareness and link to trusted help and videos");
assert.ok(html.includes('id="scam-learning-title"') && html.includes('FTC · scam-prevention videos') && html.includes('FBI · fraud and scam warning videos'), "Safety Center must cover common online scams with trusted video resources");
assert.ok(html.includes('data-quiz="trafficking"') && html.includes('data-quiz="scams"') && html.includes('data-quiz="decoys"'), "Safety Center must include knowledge checks for all three learning paths");
assert.ok(html.includes("Gift card scams: gift cards are for gifts, not payments") && html.includes("FTC video · Report gift cards used in a scam"), "Scam lessons must cover gift-card scams and link to an official FTC video");
assert.ok(html.includes("AI voice-cloning and family-emergency scams") && html.includes("verify the emergency through a number you already know"), "Scam lessons must teach safe verification of AI voice-clone emergencies");
assert.ok(html.includes("Fake check and overpayment scams") && html.includes("Recovery scams"), "Scam lessons must cover additional common fraud patterns");
assert.ok(html.includes('id="scam-reporting-title"') && html.includes("Report fraud to the Federal Trade Commission") && html.includes("FBI Internet Crime Complaint Center (IC3)"), "Safety Center must include a scam reporting directory");
assert.ok(html.includes("NCMEC CyberTipline") && html.includes("National Human Trafficking Hotline") && html.includes("Pennsylvania consumer help"), "Reporting directory must include child-safety, trafficking, and Pennsylvania routes");
assert.ok(html.includes("Elder_Fraud_Tri-fold.pdf") && html.includes("scams%20booklet.pdf"), "Safety Center must link to official printable scam-awareness PDFs");
assert.ok(html.includes('data-quiz="reporting"'), "Safety Center must include a reporting knowledge check");
assert.ok((html.match(/data-quiz-answer=/g) || []).length >= 33, "Safety Center must retain and expand interactive quiz questions");
assert.ok(app.includes('closest("[data-quiz-answer]")') && app.includes("quiz-correct"), "Safety Center quiz answers must be interactive and provide feedback");

assert.ok(html.includes('id="safety-volunteer-review-list"'), "Founder Lock Room must include the private volunteer review queue");
assert.ok(app.includes('tiknation_founder_list_safety_volunteer_applications') && app.includes('tiknation_founder_review_safety_volunteer_application'), "Founder review UI must call the protected review RPCs");

assert.ok(!html.includes("membership-billing.js"), "The public app must not load a payment or subscription frontend");
assert.ok(!html.includes('id="supporter-checkout"') && !html.includes('id="membership-manage"'), "The public app must not expose checkout or paid membership controls");
assert.ok(html.includes("A community,") && html.includes("not a business."), "The homepage must clearly present TikNation as a free community");
assert.ok(!html.includes("Join Supporter") && !html.includes("$4.99/month"), "Paid supporter offers must not appear in the public app");
assert.ok(html.includes('id="page-after-dark"') && html.includes('id="nocturne-3d-canvas"') && html.includes("MIDNIGHT DISTRICT") && html.includes("Grand Floor") && html.includes("Skyline Lounge") && html.includes("Night Gallery"), "The Midnight District must provide one connected public world preview");
assert.ok(html.includes("public architectural preview") && html.includes("Connected accounts, messaging, bookings and live events are not active") && !html.includes('id="after-dark-enter"'), "The retired VIP gate must stay out of the public, all-ages Midnight District preview");
assert.ok(html.includes("Continuous illuminated promenade") && html.includes("Clear walking lanes skirt the dance floor"), "Nocturne destinations must share illuminated physical walking routes");
assert.ok(html.includes('type:"dance"') && html.includes('CHANGE LIGHTS · E') && html.includes('nocturne:set-mood'), "Grand Floor must provide an interactive lighting mood change");
assert.ok(html.includes('type:"elevator"') && html.includes('elevatorAtTop?6.18-4.5*eased'), "Nocturne lift must support the return journey from the upper terrace");
assert.ok(!html.includes('class="nocturne-destination-rail"') && html.includes("const walkRoutes=[") && html.includes('type:"bar"') && html.includes('type:"gallery"') && html.includes('type:"elevator"') && html.includes('Skyline Lounge') && html.includes('Moonlight Bar') && html.includes('Night Gallery') && html.includes('Sky Deck Lift'), "Midnight District destinations must remain physically discoverable in the walk-first world without a destination shortcut rail");
assert.ok(html.includes("startDistrictAmbience") && html.includes("AudioContext") && html.includes("moteGeometry") && html.includes('id="nocturne-3d-sound"') && html.includes("ambienceMaster"), "Midnight District must provide user-initiated ambient sound, a mute control, and atmospheric light motes");
assert.ok(html.includes("Moonlit Citrus") && html.includes("Living Memories"), "Moonlight Bar and Night Gallery must provide interactive preview experiences");
assert.ok(app.includes('launchParams.has("midnight-district")') && app.includes('go("after-dark")'), "The Midnight District preview link must open the district directly");
assert.ok(!html.includes("VIP After Dark is a separate 18+ destination"), "Retired VIP After Dark promotion must not return");

const requiredIds = [
  "main-content",
  "connection-status",
  "app-update-status",
  "app-update-button",
  "notifications-dialog",
  "inbox-dialog",
  "auth-dialog"
];
for (const id of requiredIds) {
  assert.match(html, new RegExp(`id=["']${id}["']`), `Missing required app element: #${id}`);
}

const manifest = JSON.parse(manifestText);
assert.ok(manifest.name && manifest.short_name, "PWA manifest needs name and short_name");
assert.ok(manifest.start_url && manifest.display, "PWA manifest needs start_url and display mode");
assert.match(sw, /const CACHE = ["']tiknation-shell-v\d+["']/, "Service worker cache version is missing");
assert.match(sw, /SKIP_WAITING/, "Service worker update handoff is missing");

console.log(`TikNation smoke checks passed: ${localAssets.length} local asset references, ${requiredIds.length} core UI anchors, valid PWA manifest, and service-worker update hooks.`);
