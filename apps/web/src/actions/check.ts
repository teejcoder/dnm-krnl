'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  getActiveOrgOrThrow,
  featureService,
  usageService,
  jobService,
  auditService,
} from '@dnm/kernel/server'
import { checkService } from '@dnm/module-compliance/server'
import type { CheckFrequency } from '@dnm/module-compliance'

export async function createCheckAction(formData: FormData) {
  const policyId = formData.get('policy_id') as string
  const name = formData.get('name') as string
  const frequency = formData.get('frequency') as CheckFrequency

  if (!policyId || !name || !frequency) throw new Error('All fields required')

  const supabase = await createClient()
  const { user, orgId } = await getActiveOrgOrThrow(supabase)

  const currentCount = await checkService.count(supabase, orgId)
  await featureService.checkLimit(supabase, orgId, user.id, 'max_checks', currentCount)

  await checkService.create(supabase, orgId, user.id, {
    policy_id: policyId,
    name,
    frequency,
  })

  if (currentCount === 0) {
    await usageService.trackEvent(supabase, orgId, user.id, 'onboarding.first_check')
  }

  revalidatePath('/checks')

  const from = formData.get('from') as string
  if (from === 'onboarding') redirect('/onboarding?step=4')
  redirect('/checks')
}

export async function runChecksAction() {
  const supabase = await createClient()
  const { user, orgId } = await getActiveOrgOrThrow(supabase)

  // Check monthly run limit
  const monthlyRuns = await usageService.getMonthlyCount(supabase, orgId, 'check.run.enqueued')
  await featureService.checkLimit(supabase, orgId, user.id, 'max_runs_per_month', monthlyRuns)

  // Get all checks for this org
  const checks = await checkService.list(supabase, orgId)
  if (checks.length === 0) throw new Error('No checks to run')

  // Enqueue a job for each check
  for (const check of checks) {
    await jobService.enqueue(supabase, orgId, 'compliance.check.run', {
      check_id: check.id,
      policy_id: check.policy_id,
    })

    await auditService.append(supabase, orgId, user.id, 'check.run.enqueued', 'compliance_check', check.id)
    await usageService.trackEvent(supabase, orgId, user.id, 'check.run.enqueued')
  }

  // Track onboarding funnel (first run)
  if (monthlyRuns === 0) {
    await usageService.trackEvent(supabase, orgId, user.id, 'onboarding.first_run')
  }

  revalidatePath('/checks')
  revalidatePath('/findings')
  revalidatePath('/dashboard')
}
