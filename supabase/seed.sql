-- ============================================================
-- Seed: plan entitlements
-- ============================================================

insert into plan_entitlements (plan_key, feature_key, value_limit, enabled) values
  -- Free plan
  ('free', 'max_policies', 3, true),
  ('free', 'max_checks', 5, true),
  ('free', 'max_runs_per_month', 20, true),
  -- Pro plan
  ('pro', 'max_policies', 100, true),
  ('pro', 'max_checks', 500, true),
  ('pro', 'max_runs_per_month', 10000, true)
on conflict (plan_key, feature_key) do nothing;
