import { createClient } from "npm:@supabase/supabase-js@2";

const APP_ORIGIN = "https://goofytechwiz.github.io";
const APP_RETURN = APP_ORIGIN + "/Tiknation/";
const corsHeaders = {
  "Access-Control-Allow-Origin": APP_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

function stripeKey() {
  const key = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
  const liveAllowed = Deno.env.get("STRIPE_LIVE_MODE_ENABLED") === "true";
  if (key.startsWith("sk_test_")) return key;
  if (key.startsWith("sk_live_") && liveAllowed) return key;
  return "";
}
async function stripeCall(path: string, key: string, params?: URLSearchParams, method = "POST") {
  const response = await fetch("https://api.stripe.com/v1/" + path, {
    method,
    headers: {
      "Authorization": "Basic " + btoa(key + ":"),
      ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: params,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Stripe request failed:", path, response.status, data?.error?.type ?? "unknown");
    throw new Error("The payment provider could not complete that request.");
  }
  return data;
}
async function verifyStripeSignature(raw: string, header: string, secret: string) {
  const parts = header.split(",").map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2) ?? "";
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300 || signatures.length === 0) return false;
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(timestamp + "." + raw)));
  const expected = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return signatures.some((candidate) => {
    if (!/^[a-f0-9]{64}$/i.test(candidate)) return false;
    let diff = 0;
    for (let i = 0; i < 64; i++) diff |= expected.charCodeAt(i) ^ candidate.toLowerCase().charCodeAt(i);
    return diff === 0;
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const origin = req.headers.get("Origin");
  if (origin && origin !== APP_ORIGIN) return json({ error: "Origin not allowed." }, 403);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const key = stripeKey();
  if (!supabaseUrl || !anonKey || !serviceKey) {
    return json({ error: "TikNation payments are not configured yet. No payment has been taken." }, 503);
  }

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const signature = req.headers.get("stripe-signature");

  if (signature) {
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
    if (!webhookSecret) return json({ error: "Webhook signing is not configured." }, 503);
    const raw = await req.text();
    if (!(await verifyStripeSignature(raw, signature, webhookSecret))) return json({ error: "Invalid webhook signature." }, 400);
    try {
      const event = JSON.parse(raw);
      const object = event?.data?.object ?? {};
      if (event.type === "customer.subscription.created" ||
          event.type === "customer.subscription.updated" ||
          event.type === "customer.subscription.deleted") {
        const userId = object.metadata?.user_id;
        if (!isUuid(userId)) return json({ received: true, ignored: "missing_user_reference" });
        const state = String(object.status ?? "inactive");
        const active = state === "active" || state === "trialing";
        const storedStatus = active ? "active" : state === "past_due" ? "past_due" :
          (state === "canceled" || state === "cancelled") ? "cancelled" : "inactive";
        const epoch = (value: unknown) => typeof value === "number" ? new Date(value * 1000).toISOString() : null;
        const { error } = await admin.from("membership_entitlements").upsert({
          user_id: userId,
          tier: active ? "supporter" : "free",
          status: storedStatus,
          source: "processor",
          provider_name: "stripe",
          provider_customer_ref: typeof object.customer === "string" ? object.customer : null,
          provider_subscription_ref: typeof object.id === "string" ? object.id : null,
          current_period_start: epoch(object.current_period_start),
          current_period_end: epoch(object.current_period_end),
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
        if (error) throw new Error("Could not update membership entitlement.");
      }

      if (event.type === "invoice.paid" || event.type === "refund.created") {
        const isRefund = event.type === "refund.created";
        const amount = Number(isRefund ? object.amount : object.amount_paid);
        const currency = String(object.currency ?? "usd").toUpperCase();
        if (Number.isSafeInteger(amount) && amount > 0 && /^[A-Z]{3}$/.test(currency)) {
          const metadata = object.metadata ?? object.subscription_details?.metadata ?? {};
          const userId = isUuid(metadata.user_id) ? metadata.user_id : null;
          const { error } = await admin.rpc("record_tiknation_finance_event", {
            p_event_key: "stripe:" + String(event.id),
            p_direction: isRefund ? "expense" : "income",
            p_event_type: isRefund ? "refund" : "payment",
            p_amount_cents: amount,
            p_currency: currency,
            p_status: "posted",
            p_supporter_user_id: userId,
            p_note: String(isRefund ? object.id ?? "Stripe refund" : object.id ?? "Stripe invoice").slice(0, 500),
          });
          if (error) throw new Error("Could not record the finance event.");
        }
      }
      return json({ received: true });
    } catch (error) {
      console.error("Stripe webhook processing failed:", error instanceof Error ? error.message : "unknown");
      return json({ error: "Webhook processing failed; Stripe can retry this event." }, 500);
    }
  }

  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "Sign in to continue." }, 401);
  const token = authorization.slice(7).trim();
  const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user) return json({ error: "Your sign-in session is invalid or expired." }, 401);

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return json({ error: "Invalid request." }, 400);
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  try {
    if (body.action === "status") {
      const priceId = Deno.env.get("STRIPE_SUPPORTER_PRICE_ID") ?? "";
      const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
      const { data: membership, error: membershipError } = await admin.from("membership_entitlements")
        .select("status,provider_customer_ref,provider_name").eq("user_id", user.id).maybeSingle();
      if (membershipError) throw new Error("Could not read membership status.");
      return json({
        configured: Boolean(key && priceId.startsWith("price_") && webhookSecret),
        test_mode: Boolean(key && key.startsWith("sk_test_")),
        live_mode_enabled: Deno.env.get("STRIPE_LIVE_MODE_ENABLED") === "true",
        has_billing_profile: membership?.provider_name === "stripe" && typeof membership?.provider_customer_ref === "string" && membership.provider_customer_ref.startsWith("cus_"),
        membership_active: Boolean(membership && ["active","trialing"].includes(String(membership.status))),
      });
    }
    if (!key) return json({ error: "TikNation payments are not configured yet. No payment has been taken." }, 503);
    if (body.action === "checkout") {
      const priceId = Deno.env.get("STRIPE_SUPPORTER_PRICE_ID") ?? "";
      if (!priceId.startsWith("price_")) return json({ error: "Supporter checkout is not configured yet. No payment has been taken." }, 503);
      const { data: current, error: lookupError } = await admin.from("membership_entitlements")
        .select("status,provider_customer_ref").eq("user_id", user.id).maybeSingle();
      if (lookupError) throw new Error("Could not read membership status.");
      if (current && ["active", "trialing"].includes(String(current.status))) return json({ error: "This account already has an active membership." }, 409);

      const params = new URLSearchParams();
      params.set("mode", "subscription");
      params.set("line_items[0][price]", priceId);
      params.set("line_items[0][quantity]", "1");
      params.set("success_url", APP_RETURN + "?membership=success");
      params.set("cancel_url", APP_RETURN + "?membership=cancelled");
      params.set("client_reference_id", user.id);
      params.set("metadata[user_id]", user.id);
      params.set("subscription_data[metadata][user_id]", user.id);
      if (typeof user.email === "string" && user.email) params.set("customer_email", user.email);
      const session = await stripeCall("checkout/sessions", key, params);
      if (typeof session.url !== "string" || !session.url.startsWith("https://checkout.stripe.com/")) {
        return json({ error: "The payment provider returned an invalid checkout link." }, 502);
      }
      return json({ url: session.url });
    }

    if (body.action === "portal") {
      const { data: current, error: lookupError } = await admin.from("membership_entitlements")
        .select("provider_customer_ref,provider_name").eq("user_id", user.id).maybeSingle();
      if (lookupError) throw new Error("Could not read billing profile.");
      const customer = current?.provider_name === "stripe" ? current.provider_customer_ref : null;
      if (typeof customer !== "string" || !customer.startsWith("cus_")) {
        return json({ error: "No Stripe billing profile was found for this account yet." }, 404);
      }
      const params = new URLSearchParams();
      params.set("customer", customer);
      params.set("return_url", APP_RETURN + "?membership=managed");
      const session = await stripeCall("billing_portal/sessions", key, params);
      if (typeof session.url !== "string" || !session.url.startsWith("https://billing.stripe.com/")) {
        return json({ error: "The billing provider returned an invalid management link." }, 502);
      }
      return json({ url: session.url });
    }
    return json({ error: "Unknown payment action." }, 400);
  } catch (error) {
    console.error("TikNation payment request failed:", error instanceof Error ? error.message : "unknown");
    return json({ error: "We couldn't complete that payment request. No payment was confirmed." }, 500);
  }
});
