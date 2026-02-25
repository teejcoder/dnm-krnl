'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveOrgOrThrow, featureService, usageService } from '@dnm/kernel/server'
import { policyService } from '@dnm/module-compliance/server'

export async function createPolicyAction(formData: FormData) {
  const title = formData.get('title') as string
  const sourceType = formData.get('source_type') as 'url' | 'text'
  const sourceValue = formData.get('source_value') as string

  if (!title || !sourceType || !sourceValue) {
    throw new Error('All fields are required')
  }

  const supabase = await createClient()
  const { user, orgId } = await getActiveOrgOrThrow(supabase)

  // Check limit
  const currentCount = await policyService.count(supabase, orgId)
  await featureService.checkLimit(supabase, orgId, user.id, 'max_policies', currentCount)

  await policyService.create(supabase, orgId, user.id, {
    title,
    source_type: sourceType,
    source_value: sourceValue,
  })

  // Track onboarding funnel
  if (currentCount === 0) {
    await usageService.trackEvent(supabase, orgId, user.id, 'onboarding.first_policy')
  }

  revalidatePath('/policies')

  const from = formData.get('from') as string
  if (from === 'onboarding') redirect('/onboarding?step=3')
  redirect('/policies')
}
