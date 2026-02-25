'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getActiveOrgOrThrow } from '@dnm/kernel/server'
import { findingService } from '@dnm/module-compliance/server'

export async function resolveFindingAction(findingId: string) {
  const supabase = await createClient()
  const { user, orgId } = await getActiveOrgOrThrow(supabase)

  await findingService.resolve(supabase, orgId, user.id, findingId)
  revalidatePath('/findings')
  revalidatePath('/dashboard')
}
