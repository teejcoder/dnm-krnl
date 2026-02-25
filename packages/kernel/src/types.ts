export type OrgRole = 'owner' | 'admin' | 'member'
export type JobStatus = 'pending' | 'claimed' | 'completed' | 'failed'
export type NotificationStatus = 'pending' | 'sent' | 'failed'
export type NotificationChannel = 'email' | 'webhook'

export interface UserProfile {
  id: string
  display_name: string | null
  avatar_url: string | null
  active_org_id: string | null
  created_at: string
  updated_at: string
}

export interface Org {
  id: string
  name: string
  slug: string
  referral_code: string
  created_at: string
  updated_at: string
}

export interface OrgMembership {
  id: string
  org_id: string
  user_id: string
  role: OrgRole
  created_at: string
}

export interface OrgInvite {
  id: string
  org_id: string
  email: string
  role: OrgRole
  invited_by: string
  token: string
  accepted_at: string | null
  expires_at: string
  created_at: string
}

export interface AuditLogEntry {
  id: string
  org_id: string
  user_id: string | null
  action: string
  entity_type: string | null
  entity_id: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export interface UsageEvent {
  id: string
  org_id: string
  user_id: string | null
  event_type: string
  metadata: Record<string, unknown>
  created_at: string
}

export interface BillingSubscription {
  id: string
  org_id: string
  stripe_subscription_id: string | null
  stripe_price_id: string | null
  plan_key: string
  status: string
  current_period_start: string | null
  current_period_end: string | null
  cancel_at_period_end: boolean
  created_at: string
  updated_at: string
}

export interface PlanEntitlement {
  id: string
  plan_key: string
  feature_key: string
  value_limit: number | null
  enabled: boolean
}

export interface Entitlement {
  enabled: boolean
  limit: number | null
}

export interface JobQueueItem {
  id: string
  org_id: string
  job_type: string
  payload: Record<string, unknown>
  status: JobStatus
  claimed_at: string | null
  completed_at: string | null
  error: string | null
  created_at: string
}

export interface NotificationOutboxItem {
  id: string
  org_id: string
  channel: NotificationChannel
  recipients: string[]
  subject: string | null
  body: string | null
  status: NotificationStatus
  sent_at: string | null
  created_at: string
}

export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 400
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export class AuthError extends AppError {
  constructor(message = 'Not authenticated') {
    super(message, 'AUTH_ERROR', 401)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Not authorized') {
    super(message, 'FORBIDDEN', 403)
  }
}

export class LimitExceededError extends AppError {
  public featureKey: string
  constructor(featureKey: string, message?: string) {
    super(
      message ?? `Limit exceeded for ${featureKey}. Upgrade your plan.`,
      'LIMIT_EXCEEDED',
      402
    )
    this.featureKey = featureKey
  }
}
