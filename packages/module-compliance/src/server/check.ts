import type { SupabaseClient } from '@supabase/supabase-js'
import type { ComplianceCheck, CheckFrequency } from '../types'

export const checkService = {
  async create(
    supabase: SupabaseClient,
    orgId: string,
    userId: string,
    data: {
      policy_id: string
      name: string
      frequency: CheckFrequency
    }
  ): Promise<ComplianceCheck> {
    const { data: check, error } = await supabase
      .from('compliance_checks')
      .insert({
        org_id: orgId,
        policy_id: data.policy_id,
        name: data.name,
        frequency: data.frequency,
        next_run_at: new Date().toISOString(),
      })
      .select('*')
      .single()
    if (error) throw error

    await supabase.rpc('insert_audit_log', {
      _org_id: orgId,
      _user_id: userId,
      _action: 'check.created',
      _entity_type: 'compliance_check',
      _entity_id: check.id,
      _metadata: JSON.stringify({ name: data.name }),
    })
    await supabase.rpc('insert_usage_event', {
      _org_id: orgId,
      _user_id: userId,
      _event_type: 'check.created',
      _metadata: {},
    })

    return check as ComplianceCheck
  },

  async list(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<(ComplianceCheck & { policy: { title: string } | null })[]> {
    const { data, error } = await supabase
      .from('compliance_checks')
      .select('*, policy:compliance_policies(title)')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as unknown as (ComplianceCheck & {
      policy: { title: string } | null
    })[]
  },

  async count(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<number> {
    const { count, error } = await supabase
      .from('compliance_checks')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', orgId)
    if (error) throw error
    return count ?? 0
  },

  async getById(
    supabase: SupabaseClient,
    checkId: string
  ): Promise<ComplianceCheck | null> {
    const { data, error } = await supabase
      .from('compliance_checks')
      .select('*')
      .eq('id', checkId)
      .maybeSingle()
    if (error) throw error
    return data as ComplianceCheck | null
  },

  async listByPolicy(
    supabase: SupabaseClient,
    policyId: string
  ): Promise<ComplianceCheck[]> {
    const { data, error } = await supabase
      .from('compliance_checks')
      .select('*')
      .eq('policy_id', policyId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as ComplianceCheck[]
  },
}
