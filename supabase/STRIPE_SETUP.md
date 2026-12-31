# TikNation Stripe setup (test mode first)

The payment backend and browser controls are deployed, but checkout remains hidden until all required Stripe settings exist. Do not add secret values to this repository, GitHub issues, or ChatGPT messages.

## Required Supabase Edge Function secrets

Set these in the Supabase project dashboard under Edge Functions → Secrets:

- `STRIPE_SECRET_KEY`: a Stripe **test-mode** secret key (`sk_test_...`) for the first round of testing.
- `STRIPE_WEBHOOK_SECRET`: the signing secret for the webhook endpoint below.
- `STRIPE_SUPPORTER_PRICE_ID`: the recurring Price ID for the approved TikNation Supporter plan (`price_...`).
- `STRIPE_LIVE_MODE_ENABLED`: set to `false` while testing. The backend rejects live secret keys unless this is explicitly `true`.

Supabase supplies its standard `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` function environment values. Never put the service-role key in browser code.

## Stripe Dashboard setup

1. Use Stripe test mode.
2. Create the TikNation Supporter product and choose the actual recurring price only after the amount and billing interval have been approved.
3. Configure the Stripe customer portal so customers can update payment methods, view invoices, and cancel subscriptions.
4. Add a webhook endpoint:
   `https://mekzfezaefcimxncklfj.supabase.co/functions/v1/tiknation-payments`
5. Subscribe to:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `refund.created`
6. Copy that endpoint's signing secret into Supabase as `STRIPE_WEBHOOK_SECRET`.

## What the integration does

- Checkout is created server-side for the single configured Supporter Price ID; users cannot submit an arbitrary price.
- Checkout and billing portal actions require a valid signed-in Supabase user.
- Subscription metadata links the Stripe subscription to the TikNation account.
- Signed webhook events update `membership_entitlements`.
- Paid invoices and individual refunds are recorded idempotently in the private finance ledger through a service-role-only database function.
- Checkout and billing controls stay hidden until the secret key, recurring price, and webhook secret are configured.
- Test mode is supported by default. Live keys are rejected unless `STRIPE_LIVE_MODE_ENABLED=true`.

## Not included / launch gates

- No Stripe account has been authorized or connected by this code change.
- No product price has been chosen or created.
- No Stripe secrets have been supplied to Supabase.
- The Stripe customer portal must be configured in the Stripe Dashboard.
- Creator payouts / Stripe Connect are separate and are not implemented here.
- Do not enable live mode until the owner has reviewed the price, business details, tax/refund terms, webhook delivery, and end-to-end test results.

The public TikNation community remains free. Age verification is not sold to members and remains locked until the platform has funding and a separate approved age-assurance provider.
