-- ============================================================
-- DNM-KRNL: Kernel + Compliance Module Schema
-- ============================================================

-- Extensions
create extension if not exists "uuid-ossp" with schema extensions;

-- ============================================================
-- Custom types
-- ============================================================
create type org_role as enum ('owner', 'admin', 'member');
create type job_status as enum ('pending', 'claimed', 'completed', 'failed');
create type notification_status as enum ('pending', 'sent', 'failed');
create type check_frequency as enum ('daily', 'weekly', 'monthly');
create type finding_severity as enum ('low', 'med', 'high');
create type policy_source_type as enum ('url', 'text');
create type notification_channel as enum ('email', 'webhook');

-- ============================================================
-- Kernel tables
-- ============================================================

-- user_profiles
create table user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  active_org_id uuid, -- FK added after orgs table
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- orgs
create table orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  referral_code text unique default encode(gen_random_bytes(6), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- FK: user_profiles.active_org_id -> orgs.id
alter table user_profiles
  add constraint fk_user_profiles_active_org
  foreign key (active_org_id) references orgs(id) on delete set null;

-- org_memberships
create table org_memberships (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role org_role not null default 'member',
  created_at timestamptz not null default now(),
  unique(org_id, user_id)
);

-- org_invites
create table org_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  email text not null,
  role org_role not null default 'member',
  invited_by uuid not null references auth.users(id),
  token text not null unique default encode(gen_random_bytes(16), 'hex'),
  accepted_at timestamptz,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

-- audit_log (append-only)
create table audit_log (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  user_id uuid references auth.users(id),
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- usage_events (append-only)
create table usage_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  user_id uuid references auth.users(id),
  event_type text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- usage_daily_rollups
create table usage_daily_rollups (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  event_type text not null,
  date date not null,
  count integer not null default 0,
  created_at timestamptz not null default now(),
  unique(org_id, event_type, date)
);

-- billing_customers
create table billing_customers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null unique references orgs(id) on delete cascade,
  stripe_customer_id text not null unique,
  created_at timestamptz not null default now()
);

-- billing_subscriptions
create table billing_subscriptions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  stripe_subscription_id text unique,
  stripe_price_id text,
  plan_key text not null default 'free',
  status text not null default 'active',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- plan_entitlements
create table plan_entitlements (
  id uuid primary key default gen_random_uuid(),
  plan_key text not null,
  feature_key text not null,
  value_limit integer,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique(plan_key, feature_key)
);

-- feature_overrides_org
create table feature_overrides_org (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  feature_key text not null,
  value_limit integer,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique(org_id, feature_key)
);

-- feature_overrides_user
create table feature_overrides_user (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feature_key text not null,
  value_limit integer,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique(user_id, feature_key)
);

-- notification_outbox
create table notification_outbox (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  channel notification_channel not null default 'email',
  recipients jsonb not null default '[]',
  subject text,
  body text,
  status notification_status not null default 'pending',
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- job_queue
create table job_queue (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  job_type text not null,
  payload jsonb not null default '{}',
  status job_status not null default 'pending',
  claimed_at timestamptz,
  completed_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);

-- waitlist_signups
create table waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  ref_code text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now()
);

-- marketing_attribution
create table marketing_attribution (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  ref_code text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  landing_page text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Compliance module tables
-- ============================================================

create table compliance_policies (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  title text not null,
  source_type policy_source_type not null,
  source_value text not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table compliance_checks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  policy_id uuid not null references compliance_policies(id) on delete cascade,
  name text not null,
  frequency check_frequency not null default 'daily',
  next_run_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table compliance_findings (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  policy_id uuid not null references compliance_policies(id) on delete cascade,
  check_id uuid not null references compliance_checks(id) on delete cascade,
  severity finding_severity not null,
  message text not null,
  detected_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table compliance_reminder_settings (
  org_id uuid primary key references orgs(id) on delete cascade,
  channel notification_channel not null default 'email',
  recipients jsonb not null default '[]',
  enabled boolean not null default true
);

-- ============================================================
-- Indexes
-- ============================================================

create index idx_user_profiles_active_org on user_profiles(active_org_id);
create index idx_org_memberships_org on org_memberships(org_id);
create index idx_org_memberships_user on org_memberships(user_id);
create index idx_org_invites_email on org_invites(email);
create index idx_org_invites_token on org_invites(token);
create index idx_audit_log_org on audit_log(org_id);
create index idx_audit_log_org_created on audit_log(org_id, created_at desc);
create index idx_usage_events_org on usage_events(org_id);
create index idx_usage_events_org_type on usage_events(org_id, event_type);
create index idx_usage_daily_rollups_org_date on usage_daily_rollups(org_id, date);
create index idx_billing_subscriptions_org on billing_subscriptions(org_id);
create index idx_job_queue_status on job_queue(status, created_at);
create index idx_job_queue_org on job_queue(org_id);
create index idx_notification_outbox_status on notification_outbox(status, created_at);
create index idx_compliance_policies_org on compliance_policies(org_id);
create index idx_compliance_checks_org on compliance_checks(org_id);
create index idx_compliance_checks_policy on compliance_checks(policy_id);
create index idx_compliance_findings_org on compliance_findings(org_id);
create index idx_compliance_findings_check on compliance_findings(check_id);
create index idx_compliance_findings_severity on compliance_findings(org_id, severity);
create index idx_compliance_findings_unresolved on compliance_findings(org_id) where resolved_at is null;

-- ============================================================
-- Helper functions
-- ============================================================

-- Check if the current authenticated user is a member of the given org
create or replace function is_org_member(_org_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from org_memberships
    where org_id = _org_id and user_id = auth.uid()
  );
$$;

-- Check if the current authenticated user has a specific role in the given org
create or replace function has_org_role(_org_id uuid, _role org_role)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from org_memberships
    where org_id = _org_id and user_id = auth.uid() and role = _role
  );
$$;

-- Check if the current authenticated user has any of the given roles
create or replace function has_any_org_role(_org_id uuid, _roles org_role[])
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from org_memberships
    where org_id = _org_id and user_id = auth.uid() and role = any(_roles)
  );
$$;

-- ============================================================
-- Privileged functions (security definer — bypass RLS)
-- ============================================================

-- Insert audit log entry
create or replace function insert_audit_log(
  _org_id uuid,
  _user_id uuid,
  _action text,
  _entity_type text default null,
  _entity_id uuid default null,
  _metadata jsonb default '{}'
)
returns uuid
language plpgsql
security definer
as $$
declare
  _id uuid;
begin
  insert into audit_log (org_id, user_id, action, entity_type, entity_id, metadata)
  values (_org_id, _user_id, _action, _entity_type, _entity_id, _metadata)
  returning id into _id;
  return _id;
end;
$$;

-- Insert usage event + upsert daily rollup
create or replace function insert_usage_event(
  _org_id uuid,
  _user_id uuid,
  _event_type text,
  _metadata jsonb default '{}'
)
returns uuid
language plpgsql
security definer
as $$
declare
  _id uuid;
begin
  insert into usage_events (org_id, user_id, event_type, metadata)
  values (_org_id, _user_id, _event_type, _metadata)
  returning id into _id;

  insert into usage_daily_rollups (org_id, event_type, date, count)
  values (_org_id, _event_type, current_date, 1)
  on conflict (org_id, event_type, date)
  do update set count = usage_daily_rollups.count + 1;

  return _id;
end;
$$;

-- ============================================================
-- Multi-table RPC functions
-- ============================================================

-- Create org (+ owner membership + set active org)
create or replace function create_org(_name text, _slug text)
returns uuid
language plpgsql
security definer
as $$
declare
  _org_id uuid;
  _user_id uuid := auth.uid();
begin
  if _user_id is null then
    raise exception 'Not authenticated';
  end if;

  insert into orgs (name, slug)
  values (_name, _slug)
  returning id into _org_id;

  insert into org_memberships (org_id, user_id, role)
  values (_org_id, _user_id, 'owner');

  update user_profiles set active_org_id = _org_id, updated_at = now()
  where id = _user_id;

  perform insert_audit_log(_org_id, _user_id, 'org.created', 'org', _org_id,
    jsonb_build_object('name', _name, 'slug', _slug));
  perform insert_usage_event(_org_id, _user_id, 'org.created');

  return _org_id;
end;
$$;

-- Create org invite
create or replace function create_org_invite(
  _org_id uuid,
  _email text,
  _role org_role default 'member'
)
returns uuid
language plpgsql
security definer
as $$
declare
  _invite_id uuid;
  _user_id uuid := auth.uid();
begin
  if not has_any_org_role(_org_id, array['owner','admin']::org_role[]) then
    raise exception 'Not authorized to invite members';
  end if;

  insert into org_invites (org_id, email, role, invited_by)
  values (_org_id, _email, _role, _user_id)
  returning id into _invite_id;

  perform insert_audit_log(_org_id, _user_id, 'org.invite.created', 'org_invite', _invite_id,
    jsonb_build_object('email', _email, 'role', _role::text));

  return _invite_id;
end;
$$;

-- Accept org invite
create or replace function accept_org_invite(_token text)
returns uuid
language plpgsql
security definer
as $$
declare
  _invite record;
  _user_id uuid := auth.uid();
begin
  if _user_id is null then
    raise exception 'Not authenticated';
  end if;

  select * into _invite from org_invites
  where token = _token and accepted_at is null and expires_at > now();

  if _invite is null then
    raise exception 'Invalid or expired invite';
  end if;

  insert into org_memberships (org_id, user_id, role)
  values (_invite.org_id, _user_id, _invite.role)
  on conflict (org_id, user_id) do nothing;

  update org_invites set accepted_at = now() where id = _invite.id;

  update user_profiles set active_org_id = _invite.org_id, updated_at = now()
  where id = _user_id;

  perform insert_audit_log(_invite.org_id, _user_id, 'org.invite.accepted', 'org_invite', _invite.id);

  return _invite.org_id;
end;
$$;

-- Remove org member
create or replace function remove_org_member(_org_id uuid, _target_user_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  _user_id uuid := auth.uid();
begin
  if not has_any_org_role(_org_id, array['owner','admin']::org_role[]) then
    raise exception 'Not authorized';
  end if;

  -- Cannot remove the owner
  if has_org_role(_org_id, 'owner') and _target_user_id = (
    select user_id from org_memberships where org_id = _org_id and role = 'owner' limit 1
  ) then
    raise exception 'Cannot remove the org owner';
  end if;

  delete from org_memberships where org_id = _org_id and user_id = _target_user_id;

  -- Clear active org if it was this one
  update user_profiles set active_org_id = null, updated_at = now()
  where id = _target_user_id and active_org_id = _org_id;

  perform insert_audit_log(_org_id, _user_id, 'org.member.removed', 'user', _target_user_id);
end;
$$;

-- Change member role
create or replace function change_member_role(_org_id uuid, _target_user_id uuid, _new_role org_role)
returns void
language plpgsql
security definer
as $$
declare
  _user_id uuid := auth.uid();
begin
  if not has_org_role(_org_id, 'owner') then
    raise exception 'Only the org owner can change roles';
  end if;

  update org_memberships set role = _new_role
  where org_id = _org_id and user_id = _target_user_id;

  perform insert_audit_log(_org_id, _user_id, 'org.member.role_changed', 'user', _target_user_id,
    jsonb_build_object('new_role', _new_role::text));
end;
$$;

-- Switch active org
create or replace function switch_active_org(_org_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  _user_id uuid := auth.uid();
begin
  if not is_org_member(_org_id) then
    raise exception 'Not a member of this org';
  end if;

  update user_profiles set active_org_id = _org_id, updated_at = now()
  where id = _user_id;
end;
$$;

-- ============================================================
-- Triggers
-- ============================================================

-- Auto-create user profile on signup
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into user_profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_user_profiles_updated_at before update on user_profiles
  for each row execute function update_updated_at();
create trigger trg_orgs_updated_at before update on orgs
  for each row execute function update_updated_at();
create trigger trg_billing_subscriptions_updated_at before update on billing_subscriptions
  for each row execute function update_updated_at();

-- ============================================================
-- Row Level Security
-- ============================================================

-- user_profiles
alter table user_profiles enable row level security;
create policy "users_read_own_profile" on user_profiles
  for select using (id = auth.uid());
create policy "users_update_own_profile" on user_profiles
  for update using (id = auth.uid());

-- orgs
alter table orgs enable row level security;
create policy "org_members_read" on orgs
  for select using (is_org_member(id));

-- org_memberships
alter table org_memberships enable row level security;
create policy "org_members_read_memberships" on org_memberships
  for select using (is_org_member(org_id));

-- org_invites
alter table org_invites enable row level security;
create policy "org_members_read_invites" on org_invites
  for select using (is_org_member(org_id));
-- Allow users to read invites addressed to their email
create policy "users_read_own_invites" on org_invites
  for select using (email = (select email from auth.users where id = auth.uid()));

-- audit_log
alter table audit_log enable row level security;
create policy "org_members_read_audit" on audit_log
  for select using (is_org_member(org_id));

-- usage_events
alter table usage_events enable row level security;
create policy "org_members_read_usage" on usage_events
  for select using (is_org_member(org_id));

-- usage_daily_rollups
alter table usage_daily_rollups enable row level security;
create policy "org_members_read_rollups" on usage_daily_rollups
  for select using (is_org_member(org_id));

-- billing_customers
alter table billing_customers enable row level security;
create policy "org_members_read_billing_customers" on billing_customers
  for select using (is_org_member(org_id));

-- billing_subscriptions
alter table billing_subscriptions enable row level security;
create policy "org_members_read_subscriptions" on billing_subscriptions
  for select using (is_org_member(org_id));

-- plan_entitlements (public read)
alter table plan_entitlements enable row level security;
create policy "anyone_read_plan_entitlements" on plan_entitlements
  for select using (true);

-- feature_overrides_org
alter table feature_overrides_org enable row level security;
create policy "org_members_read_feature_overrides" on feature_overrides_org
  for select using (is_org_member(org_id));

-- feature_overrides_user
alter table feature_overrides_user enable row level security;
create policy "users_read_own_feature_overrides" on feature_overrides_user
  for select using (user_id = auth.uid());

-- notification_outbox
alter table notification_outbox enable row level security;
create policy "org_members_read_notifications" on notification_outbox
  for select using (is_org_member(org_id));

-- job_queue
alter table job_queue enable row level security;
create policy "org_members_read_jobs" on job_queue
  for select using (is_org_member(org_id));

-- waitlist_signups (no RLS read — inserts via API only)
alter table waitlist_signups enable row level security;

-- marketing_attribution
alter table marketing_attribution enable row level security;
create policy "users_read_own_attribution" on marketing_attribution
  for select using (user_id = auth.uid());

-- compliance_policies
alter table compliance_policies enable row level security;
create policy "org_members_read_policies" on compliance_policies
  for select using (is_org_member(org_id));
create policy "org_members_insert_policies" on compliance_policies
  for insert with check (is_org_member(org_id));
create policy "org_members_update_policies" on compliance_policies
  for update using (is_org_member(org_id));

-- compliance_checks
alter table compliance_checks enable row level security;
create policy "org_members_read_checks" on compliance_checks
  for select using (is_org_member(org_id));
create policy "org_members_insert_checks" on compliance_checks
  for insert with check (is_org_member(org_id));
create policy "org_members_update_checks" on compliance_checks
  for update using (is_org_member(org_id));

-- compliance_findings
alter table compliance_findings enable row level security;
create policy "org_members_read_findings" on compliance_findings
  for select using (is_org_member(org_id));
create policy "org_members_update_findings" on compliance_findings
  for update using (is_org_member(org_id));

-- compliance_reminder_settings
alter table compliance_reminder_settings enable row level security;
create policy "org_members_read_reminders" on compliance_reminder_settings
  for select using (is_org_member(org_id));
create policy "org_admins_manage_reminders" on compliance_reminder_settings
  for all using (has_any_org_role(org_id, array['owner','admin']::org_role[]));
