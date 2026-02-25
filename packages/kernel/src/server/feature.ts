import type { SupabaseClient } from '@supabase/supabase-js'
import type { Entitlement } from '../types'
import { LimitExceededError } from '../types'
import { billingService } from './billing'

export const featureService = {
  async resolveEntitlement(
    supabase: SupabaseClient,
    orgId: string,
    userId: string,
    featureKey: string
  ): Promise<Entitlement> {
    // 1. Check user override (highest priority)
    const { data: userOverride } = await supabase
      .from('feature_overrides_user')
      .select('value_limit, enabled')
      .eq('user_id', userId)
      .eq('feature_key', featureKey)
      .maybeSingle()

    if (userOverride) {
      return { enabled: userOverride.enabled, limit: userOverride.value_limit }
    }

    // 2. Check org override
    const { data: orgOverride } = await supabase
      .from('feature_overrides_org')
      .select('value_limit, enabled')
      .eq('org_id', orgId)
      .eq('feature_key', featureKey)
      .maybeSingle()

    if (orgOverride) {
      return { enabled: orgOverride.enabled, limit: orgOverride.value_limit }
    }

    // 3. Fall back to plan entitlement
    const planKey = await billingService.getOrgPlan(supabase, orgId)

    const { data: planEntitlement } = await supabase
      .from('plan_entitlements')
      .select('value_limit, enabled')
      .eq('plan_key', planKey)
      .eq('feature_key', featureKey)
      .maybeSingle()

    return {
      enabled: planEntitlement?.enabled ?? false,
      limit: planEntitlement?.value_limit ?? null,
    }
  },

  async checkLimit(
    supabase: SupabaseClient,
    orgId: string,
    userId: string,
    featureKey: string,
    currentCount: number
  ): Promise<void> {
    const entitlement = await this.resolveEntitlement(
      supabase,
      orgId,
      userId,
      featureKey
    )

    if (!entitlement.enabled) {
      throw new LimitExceededError(featureKey, `Feature ${featureKey} is disabled`)
    }

    if (entitlement.limit !== null && currentCount >= entitlement.limit) {
      throw new LimitExceededError(
        featureKey,
        `Limit of ${entitlement.limit} reached for ${featureKey}. Upgrade your plan.`
      )
    }
  },
}
