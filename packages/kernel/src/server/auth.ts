import type { SupabaseClient, User } from '@supabase/supabase-js'
import { AuthError, type Org, type UserProfile } from '../types'

export async function requireUser(
  supabase: SupabaseClient
): Promise<User> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) throw new AuthError()
  return user
}

export async function getActiveOrgOrThrow(
  supabase: SupabaseClient
): Promise<{ user: User; org: Org; orgId: string; profile: UserProfile }> {
  const user = await requireUser(supabase)

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) {
    throw new AuthError('User profile not found')
  }

  if (!profile.active_org_id) {
    throw new AuthError('No active organization. Complete onboarding first.')
  }

  const { data: org, error: orgError } = await supabase
    .from('orgs')
    .select('*')
    .eq('id', profile.active_org_id)
    .single()

  if (orgError || !org) {
    throw new AuthError('Not a member of the active organization')
  }

  return {
    user,
    org: org as Org,
    orgId: org.id,
    profile: profile as UserProfile,
  }
}
