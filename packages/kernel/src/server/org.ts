import type { SupabaseClient } from '@supabase/supabase-js'
import type { Org, OrgMembership, OrgInvite } from '../types'

export const orgService = {
  async createOrg(
    supabase: SupabaseClient,
    name: string,
    slug: string
  ): Promise<string> {
    const { data, error } = await supabase.rpc('create_org', {
      _name: name,
      _slug: slug,
    })
    if (error) throw error
    return data as string
  },

  async listOrgs(
    supabase: SupabaseClient,
    userId: string
  ): Promise<(OrgMembership & { org: Org })[]> {
    const { data, error } = await supabase
      .from('org_memberships')
      .select('*, org:orgs(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as unknown as (OrgMembership & { org: Org })[]
  },

  async switchOrg(supabase: SupabaseClient, orgId: string): Promise<void> {
    const { error } = await supabase.rpc('switch_active_org', {
      _org_id: orgId,
    })
    if (error) throw error
  },

  async getOrg(supabase: SupabaseClient, orgId: string): Promise<Org | null> {
    const { data, error } = await supabase
      .from('orgs')
      .select('*')
      .eq('id', orgId)
      .single()
    if (error) return null
    return data as Org
  },

  async getMembers(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<(OrgMembership & { profile: { display_name: string | null; id: string } })[]> {
    const { data, error } = await supabase
      .from('org_memberships')
      .select('*, profile:user_profiles(id, display_name)')
      .eq('org_id', orgId)
      .order('created_at')
    if (error) throw error
    return (data ?? []) as unknown as (OrgMembership & {
      profile: { display_name: string | null; id: string }
    })[]
  },

  async inviteMember(
    supabase: SupabaseClient,
    orgId: string,
    email: string,
    role: 'admin' | 'member' = 'member'
  ): Promise<string> {
    const { data, error } = await supabase.rpc('create_org_invite', {
      _org_id: orgId,
      _email: email,
      _role: role,
    })
    if (error) throw error
    return data as string
  },

  async acceptInvite(
    supabase: SupabaseClient,
    token: string
  ): Promise<string> {
    const { data, error } = await supabase.rpc('accept_org_invite', {
      _token: token,
    })
    if (error) throw error
    return data as string
  },

  async getPendingInvites(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<OrgInvite[]> {
    const { data, error } = await supabase
      .from('org_invites')
      .select('*')
      .eq('org_id', orgId)
      .is('accepted_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as OrgInvite[]
  },

  async removeMember(
    supabase: SupabaseClient,
    orgId: string,
    targetUserId: string
  ): Promise<void> {
    const { error } = await supabase.rpc('remove_org_member', {
      _org_id: orgId,
      _target_user_id: targetUserId,
    })
    if (error) throw error
  },

  async changeRole(
    supabase: SupabaseClient,
    orgId: string,
    targetUserId: string,
    newRole: 'admin' | 'member'
  ): Promise<void> {
    const { error } = await supabase.rpc('change_member_role', {
      _org_id: orgId,
      _target_user_id: targetUserId,
      _new_role: newRole,
    })
    if (error) throw error
  },
}
