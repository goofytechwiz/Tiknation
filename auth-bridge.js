/* Independent authentication bridge: keeps sign-in operational even if app.js fails. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  let client = null;
  let mode = "signin";
  function getClient() {
    if (client) return client;
    if (window.__TIKNATION_SUPABASE_CLIENT) {
      client = window.__TIKNATION_SUPABASE_CLIENT;
      return client;
    }
    if (!window.supabase?.createClient || !window.TIKNATION_SUPABASE_URL || !window.TIKNATION_SUPABASE_PUBLISHABLE_KEY) return null;
    client = window.supabase.createClient(window.TIKNATION_SUPABASE_URL, window.TIKNATION_SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: "sb-mekzfezaefcimxncklfj-auth-token"
      }
    });
    window.__TIKNATION_SUPABASE_CLIENT = client;
    return client;
  }
  function message(text, error = false) {
    const node = $("#auth-message");
    if (!node) return;
    node.textContent = text;
    node.classList.toggle("error", error);
  }
  function switchMode(next) {
    mode = next;
    const signup = mode === "signup";
    $("#auth-title").textContent = signup ? "Create your account" : "Welcome back";
    $("#auth-intro").textContent = signup ? "TikNation is invite-only during beta. Enter your invitation code and date of birth to create an account (13+)." : "Sign in to share creations and make your profile yours.";
    $("#signup-fields").classList.toggle("hidden", !signup);
    $("#auth-submit").textContent = signup ? "Create account ↗" : "Sign in ↗";
    $("#auth-switch-copy").textContent = signup ? "Already part of TikNation?" : "New to TikNation?";
    $("#auth-switch").textContent = signup ? "Sign in" : "Create an account";
    $("#auth-password").autocomplete = signup ? "new-password" : "current-password";
    message("");
  }
  document.addEventListener("click", (event) => {
    const button = event.target.closest("#auth-switch");
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    switchMode(mode === "signin" ? "signup" : "signin");
  }, true);
  document.addEventListener("submit", async (event) => {
    if (event.target?.id !== "auth-form") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const form = event.target;
    const button = $("#auth-submit");
    button.disabled = true;
    button.textContent = "Connecting…";
    try {
      const sb = getClient();
      if (!sb) throw new Error("TikNation's account library did not load. Please refresh the page and try again.");
      const email = $("#auth-email").value.trim();
      const password = $("#auth-password").value;
      let result;
      if (mode === "signup") {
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
        result = await sb.auth.signUp({ email, password, options: { data: { username, display_name, date_of_birth, beta_invite_code } } });
        if (result.error) throw result.error;
        if (!result.data.session) {
          message("Check your email for the confirmation link. After confirming, come back and sign in.");
          return;
        }
        const user = result.data.user;
        const profile = await sb.from("profiles").upsert({ id: user.id, username: username.toLowerCase(), display_name, bio: "" }, { onConflict: "id", ignoreDuplicates: true });
        if (profile.error) console.warn("TikNation profile setup:", profile.error.message);
      } else {
        result = await sb.auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
      }
      const user = result.data.user;
      const profileResult = await sb.from("profiles").select("username,display_name,bio").eq("id", user.id).maybeSingle();
      if (!profileResult.error && profileResult.data) {
        const p = profileResult.data;
        const name = p.display_name || p.username || "Creator";
        $("#profile-display-name").textContent = name;
        $("#profile-username").textContent = "@" + (p.username || "creator") + " · Creator";
        $("#profile-bio").textContent = p.bio || "Making things, meeting people, and creating the impossible. ✨";
        $("#profile-avatar").textContent = name.trim().charAt(0).toUpperCase();
        $("#profile-open").textContent = name.trim().charAt(0).toUpperCase();
      }
      $("#auth-open").classList.add("hidden");
      $("#sign-out").classList.remove("hidden");
      $("#edit-profile").classList.remove("hidden");
      $("#auth-dialog").close();
      const toast = $("#toast");
      if (toast) { toast.textContent = "You're signed in. Welcome to TikNation!"; toast.classList.add("show"); }
    } catch (error) {
      message(error?.message || "We couldn't complete that request. Please try again.", true);
    } finally {
      button.disabled = false;
      button.textContent = mode === "signup" ? "Create account ↗" : "Sign in ↗";
    }
  }, true);
  $("#sign-out")?.addEventListener("click", async () => {
    try {
      const sb = getClient();
      if (!sb) return;
      const { error } = await sb.auth.signOut();
      if (error) throw error;
      $("#auth-open").classList.remove("hidden");
      $("#sign-out").classList.add("hidden");
      $("#edit-profile").classList.add("hidden");
    } catch (error) {
      const toast = $("#toast");
      if (toast) { toast.textContent = error.message || "Sign out failed."; toast.classList.add("show"); }
    }
  });
})();