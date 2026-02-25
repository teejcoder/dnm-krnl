import type { SupabaseClient } from '@supabase/supabase-js'
import type { CompliancePolicy } from '../types'

export const policyService = {
  async create(
    supabase: SupabaseClient,
    orgId: string,
    userId: string,
    data: { title: string; source_type: 'url' | 'text'; source_value: string }
  ): Promise<CompliancePolicy> {
    const { data: policy, error } = await supabase
      .from('compliance_policies')
      .insert({
        org_id: orgId,
        title: data.title,
        source_type: data.source_type,
        source_value: data.source_value,
        created_by: userId,
      })
      .select('*')
      .single()
    if (error) throw error

    // Audit + usage
    await supabase.rpc('insert_audit_log', {
      _org_id: orgId,
      _user_id: userId,
      _action: 'policy.created',
      _entity_type: 'compliance_policy',
      _entity_id: policy.id,
      _metadata: JSON.stringify({ title: data.title }),
    })
    await supabase.rpc('insert_usage_event', {
      _org_id: orgId,
      _user_id: userId,
      _event_type: 'policy.created',
      _metadata: {},
    })

    return policy as CompliancePolicy
  },

  async list(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<CompliancePolicy[]> {
    const { data, error } = await supabase
      .from('compliance_policies')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as CompliancePolicy[]
  },

  async getById(
    supabase: SupabaseClient,
    policyId: string
  ): Promise<CompliancePolicy | null> {
    const { data, error } = await supabase
      .from('compliance_policies')
      .select('*')
      .eq('id', policyId)
      .maybeSingle()
    if (error) throw error
    return data as CompliancePolicy | null
  },

  async count(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<number> {
    const { count, error } = await supabase
      .from('compliance_policies')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', orgId)
    if (error) throw error
    return count ?? 0
  },
}
