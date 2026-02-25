'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@dnm/kernel/server'
import { orgService, usageService } from '@dnm/kernel/server'

export async function createOrgAction(formData: FormData) {
  const name = formData.get('name') as string
  const slug = (formData.get('slug') as string)
    ?.toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')

  if (!name || !slug) throw new Error('Name and slug are required')

  const supabase = await createClient()
  await requireUser(supabase)

  const orgId = await orgService.createOrg(supabase, name, slug)

  // Track onboarding funnel
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    await usageService.trackEvent(supabase, orgId, user.id, 'onboarding.org_created')
  }

  revalidatePath('/dashboard')
  redirect('/onboarding?step=2')
}

export async function switchOrgAction(orgId: string) {
  const supabase = await createClient()
  await orgService.switchOrg(supabase, orgId)
  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function inviteMemberAction(formData: FormData) {
  const email = formData.get('email') as string
  const role = (formData.get('role') as 'admin' | 'member') ?? 'member'
  const orgId = formData.get('orgId') as string

  if (!email || !orgId) throw new Error('Email and org are required')

  const supabase = await createClient()
  await orgService.inviteMember(supabase, orgId, email, role)
  revalidatePath('/settings/members')
}

export async function removeMemberAction(orgId: string, userId: string) {
  const supabase = await createClient()
  await orgService.removeMember(supabase, orgId, userId)
  revalidatePath('/settings/members')
}

export async function changeRoleAction(orgId: string, userId: string, newRole: 'admin' | 'member') {
  const supabase = await createClient()
  await orgService.changeRole(supabase, orgId, userId, newRole)
  revalidatePath('/settings/members')
}
