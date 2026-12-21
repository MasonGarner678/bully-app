-- Before Phase 2, clients could write public.entitlements and plus-scope subscriptions
-- themselves (RLS "for all" on own rows), so any existing Plus grant that did not come from the
-- RevenueCat webhook is untrusted. No real purchase flow existed before RevenueCat, so these
-- rows can only be self-granted or test data. Deactivate them; the webhook re-creates real ones.
-- Rows are kept (not deleted) for audit.

update public.entitlements
set active = false,
    updated_at = now()
where entitlement_key = 'plus'
  and active
  and source is distinct from 'revenuecat';

update public.subscriptions
set status = 'revoked',
    updated_at = now()
where scope = 'plus'
  and provider is distinct from 'revenuecat'
  and status in ('active', 'trialing');
