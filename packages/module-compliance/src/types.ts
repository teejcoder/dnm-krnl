export type PolicySourceType = 'url' | 'text'
export type CheckFrequency = 'daily' | 'weekly' | 'monthly'
export type FindingSeverity = 'low' | 'med' | 'high'

export interface CompliancePolicy {
  id: string
  org_id: string
  title: string
  source_type: PolicySourceType
  source_value: string
  created_by: string
  created_at: string
}

export interface ComplianceCheck {
  id: string
  org_id: string
  policy_id: string
  name: string
  frequency: CheckFrequency
  next_run_at: string
  created_at: string
}

export interface ComplianceFinding {
  id: string
  org_id: string
  policy_id: string
  check_id: string
  severity: FindingSeverity
  message: string
  detected_at: string
  resolved_at: string | null
}

export interface ComplianceReminderSettings {
  org_id: string
  channel: 'email' | 'webhook'
  recipients: string[]
  enabled: boolean
}
