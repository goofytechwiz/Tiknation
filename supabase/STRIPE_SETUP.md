# TikNation payments — intentionally disabled

TikNation is a free community project, not a paid membership business.

Payment processing is intentionally disabled:
- No paid supporter memberships or subscriptions.
- No checkout or billing-portal controls.
- No creator payouts or payment commissions.
- No Stripe checkout or webhook processing.

The deployed `tiknation-payments` Edge Function is a closed endpoint. It requires an authenticated request and returns HTTP 410 without contacting a payment provider or changing membership records.

Do not add Stripe secrets, create paid products or prices, enable checkout, or turn on payment features unless the project owner explicitly changes this preference in a future conversation.

Existing database foundations are retained for historical compatibility; they do not activate paid features.
