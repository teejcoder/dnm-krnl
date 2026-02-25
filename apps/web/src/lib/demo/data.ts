/**
 * Mock data for demo mode. Provides realistic data for all tables
 * so the app can render without a real Supabase instance.
 */

// Deterministic IDs
export const DEMO_USER_ID = '00000000-0000-0000-0000-000000000001'
export const DEMO_ORG_ID = '00000000-0000-0000-0000-000000000010'
export const DEMO_MEMBERSHIP_ID = '00000000-0000-0000-0000-000000000020'

const POLICY_1 = '00000000-0000-0000-0000-000000000101'
const POLICY_2 = '00000000-0000-0000-0000-000000000102'
const POLICY_3 = '00000000-0000-0000-0000-000000000103'

const CHECK_1 = '00000000-0000-0000-0000-000000000201'
const CHECK_2 = '00000000-0000-0000-0000-000000000202'
const CHECK_3 = '00000000-0000-0000-0000-000000000203'
const CHECK_4 = '00000000-0000-0000-0000-000000000204'

const FINDING_1 = '00000000-0000-0000-0000-000000000301'
const FINDING_2 = '00000000-0000-0000-0000-000000000302'
const FINDING_3 = '00000000-0000-0000-0000-000000000303'
const FINDING_4 = '00000000-0000-0000-0000-000000000304'
const FINDING_5 = '00000000-0000-0000-0000-000000000305'
const FINDING_6 = '00000000-0000-0000-0000-000000000306'
const FINDING_7 = '00000000-0000-0000-0000-000000000307'

const now = new Date().toISOString()
const yesterday = new Date(Date.now() - 86400000).toISOString()
const twoDaysAgo = new Date(Date.now() - 172800000).toISOString()
const threeDaysAgo = new Date(Date.now() - 259200000).toISOString()
const weekAgo = new Date(Date.now() - 604800000).toISOString()

export const DEMO_TABLES: Record<string, Record<string, unknown>[]> = {
  user_profiles: [
    {
      id: DEMO_USER_ID,
      display_name: 'Demo User',
      avatar_url: null,
      active_org_id: DEMO_ORG_ID,
      created_at: weekAgo,
      updated_at: now,
    },
  ],

  orgs: [
    {
      id: DEMO_ORG_ID,
      name: 'Acme Corp',
      slug: 'acme-corp',
      referral_code: 'DEMO-ACME-2024',
      created_at: weekAgo,
      updated_at: now,
    },
  ],

  org_memberships: [
    {
      id: DEMO_MEMBERSHIP_ID,
      org_id: DEMO_ORG_ID,
      user_id: DEMO_USER_ID,
      role: 'owner',
      created_at: weekAgo,
    },
  ],

  org_invites: [],

  billing_subscriptions: [],

  billing_customers: [],

  plan_entitlements: [
    { id: 'pe-1', plan_key: 'free', feature_key: 'max_policies', value_limit: 3, enabled: true },
    { id: 'pe-2', plan_key: 'free', feature_key: 'max_checks', value_limit: 5, enabled: true },
    { id: 'pe-3', plan_key: 'free', feature_key: 'max_runs_per_month', value_limit: 20, enabled: true },
    { id: 'pe-4', plan_key: 'pro', feature_key: 'max_policies', value_limit: 100, enabled: true },
    { id: 'pe-5', plan_key: 'pro', feature_key: 'max_checks', value_limit: 500, enabled: true },
    { id: 'pe-6', plan_key: 'pro', feature_key: 'max_runs_per_month', value_limit: 10000, enabled: true },
  ],

  feature_overrides_user: [],
  feature_overrides_org: [],

  compliance_policies: [
    {
      id: POLICY_1,
      org_id: DEMO_ORG_ID,
      title: 'SOC 2 Access Controls',
      source_type: 'text',
      source_value: 'All production systems must enforce MFA. SSH access must use key-based authentication. Default passwords must be changed within 24 hours of provisioning.',
      created_by: DEMO_USER_ID,
      created_at: weekAgo,
    },
    {
      id: POLICY_2,
      org_id: DEMO_ORG_ID,
      title: 'Data Encryption Standards',
      source_type: 'url',
      source_value: 'https://internal.acme.corp/policies/encryption-v2',
      created_by: DEMO_USER_ID,
      created_at: threeDaysAgo,
    },
    {
      id: POLICY_3,
      org_id: DEMO_ORG_ID,
      title: 'Incident Response SLA',
      source_type: 'text',
      source_value: 'Critical incidents must be acknowledged within 15 minutes. Resolution SLA: P1=4h, P2=8h, P3=24h. Post-mortems required for all P1 incidents within 48 hours.',
      created_by: DEMO_USER_ID,
      created_at: twoDaysAgo,
    },
  ],

  compliance_checks: [
    {
      id: CHECK_1,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_1,
      name: 'MFA Enforcement Scan',
      frequency: 'daily',
      next_run_at: now,
      created_at: weekAgo,
    },
    {
      id: CHECK_2,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_1,
      name: 'SSH Key Rotation Check',
      frequency: 'weekly',
      next_run_at: now,
      created_at: threeDaysAgo,
    },
    {
      id: CHECK_3,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_2,
      name: 'TLS Certificate Expiry',
      frequency: 'daily',
      next_run_at: now,
      created_at: twoDaysAgo,
    },
    {
      id: CHECK_4,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_3,
      name: 'SLA Compliance Review',
      frequency: 'monthly',
      next_run_at: now,
      created_at: yesterday,
    },
  ],

  compliance_findings: [
    {
      id: FINDING_1,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_1,
      check_id: CHECK_1,
      severity: 'high',
      message: 'MFA not enforced on 3 production IAM accounts (staging-deploy, ci-runner, backup-agent)',
      detected_at: yesterday,
      resolved_at: null,
    },
    {
      id: FINDING_2,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_1,
      check_id: CHECK_2,
      severity: 'med',
      message: 'SSH keys older than 90 days detected on jump-box-west-2 (last rotated 127 days ago)',
      detected_at: yesterday,
      resolved_at: null,
    },
    {
      id: FINDING_3,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_2,
      check_id: CHECK_3,
      severity: 'high',
      message: 'TLS certificate for api.acme.corp expires in 5 days — auto-renewal failed',
      detected_at: twoDaysAgo,
      resolved_at: null,
    },
    {
      id: FINDING_4,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_2,
      check_id: CHECK_3,
      severity: 'low',
      message: 'Staging environment using TLS 1.2 instead of required TLS 1.3',
      detected_at: twoDaysAgo,
      resolved_at: null,
    },
    {
      id: FINDING_5,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_3,
      check_id: CHECK_4,
      severity: 'med',
      message: 'P1 incident INC-2847 missing post-mortem document (detected 72h after resolution)',
      detected_at: threeDaysAgo,
      resolved_at: null,
    },
    {
      id: FINDING_6,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_1,
      check_id: CHECK_1,
      severity: 'low',
      message: 'Default password still set on monitoring dashboard (Grafana instance)',
      detected_at: threeDaysAgo,
      resolved_at: null,
    },
    {
      id: FINDING_7,
      org_id: DEMO_ORG_ID,
      policy_id: POLICY_3,
      check_id: CHECK_4,
      severity: 'low',
      message: 'Average P2 acknowledgement time exceeded 15-minute SLA by 3 minutes last week',
      detected_at: weekAgo,
      resolved_at: threeDaysAgo, // This one is resolved
    },
  ],

  audit_log: [
    {
      id: 'audit-1',
      org_id: DEMO_ORG_ID,
      user_id: DEMO_USER_ID,
      action: 'org.created',
      entity_type: 'org',
      entity_id: DEMO_ORG_ID,
      metadata: {},
      created_at: weekAgo,
    },
    {
      id: 'audit-2',
      org_id: DEMO_ORG_ID,
      user_id: DEMO_USER_ID,
      action: 'policy.created',
      entity_type: 'compliance_policy',
      entity_id: POLICY_1,
      metadata: { title: 'SOC 2 Access Controls' },
      created_at: weekAgo,
    },
    {
      id: 'audit-3',
      org_id: DEMO_ORG_ID,
      user_id: DEMO_USER_ID,
      action: 'check.created',
      entity_type: 'compliance_check',
      entity_id: CHECK_1,
      metadata: { name: 'MFA Enforcement Scan' },
      created_at: weekAgo,
    },
    {
      id: 'audit-4',
      org_id: DEMO_ORG_ID,
      user_id: DEMO_USER_ID,
      action: 'policy.created',
      entity_type: 'compliance_policy',
      entity_id: POLICY_2,
      metadata: { title: 'Data Encryption Standards' },
      created_at: threeDaysAgo,
    },
    {
      id: 'audit-5',
      org_id: DEMO_ORG_ID,
      user_id: DEMO_USER_ID,
      action: 'check.run.enqueued',
      entity_type: 'compliance_check',
      entity_id: CHECK_1,
      metadata: {},
      created_at: twoDaysAgo,
    },
    {
      id: 'audit-6',
      org_id: DEMO_ORG_ID,
      user_id: DEMO_USER_ID,
      action: 'check.run.enqueued',
      entity_type: 'compliance_check',
      entity_id: CHECK_3,
      metadata: {},
      created_at: yesterday,
    },
    {
      id: 'audit-7',
      org_id: DEMO_ORG_ID,
      user_id: DEMO_USER_ID,
      action: 'finding.resolved',
      entity_type: 'compliance_finding',
      entity_id: FINDING_7,
      metadata: {},
      created_at: threeDaysAgo,
    },
  ],

  usage_events: [],
  usage_daily_rollups: [
    {
      org_id: DEMO_ORG_ID,
      event_type: 'check.run.enqueued',
      date: new Date().toISOString().split('T')[0],
      count: 4,
    },
  ],

  job_queue: [],
  notification_outbox: [],

  compliance_reminder_settings: [],
}
