import type { SupabaseClient } from '@supabase/supabase-js'
import type { ComplianceFinding } from '../types'

export const findingService = {
  async list(
    supabase: SupabaseClient,
    orgId: string,
    opts: { unresolvedOnly?: boolean; limit?: number } = {}
  ): Promise<(ComplianceFinding & { policy: { title: string } | null; check: { name: string } | null })[]> {
    let query = supabase
      .from('compliance_findings')
      .select('*, policy:compliance_policies(title), check:compliance_checks(name)')
      .eq('org_id', orgId)
      .order('detected_at', { ascending: false })
      .limit(opts.limit ?? 100)

    if (opts.unresolvedOnly) {
      query = query.is('resolved_at', null)
    }

    const { data, error } = await query
    if (error) throw error
    return (data ?? []) as unknown as (ComplianceFinding & {
      policy: { title: string } | null
      check: { name: string } | null
    })[]
  },

  async resolve(
    supabase: SupabaseClient,
    orgId: string,
    userId: string,
    findingId: string
  ): Promise<void> {
    const { error } = await supabase
      .from('compliance_findings')
      .update({ resolved_at: new Date().toISOString() })
      .eq('id', findingId)
      .eq('org_id', orgId)
    if (error) throw error

    await supabase.rpc('insert_audit_log', {
      _org_id: orgId,
      _user_id: userId,
      _action: 'finding.resolved',
      _entity_type: 'compliance_finding',
      _entity_id: findingId,
    })
    await supabase.rpc('insert_usage_event', {
      _org_id: orgId,
      _user_id: userId,
      _event_type: 'finding.resolved',
      _metadata: {},
    })
  },

  async countUnresolved(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<number> {
    const { count, error } = await supabase
      .from('compliance_findings')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .is('resolved_at', null)
    if (error) throw error
    return count ?? 0
  },

  async countBySeverity(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<Record<string, number>> {
    const { data, error } = await supabase
      .from('compliance_findings')
      .select('severity')
      .eq('org_id', orgId)
      .is('resolved_at', null)
    if (error) throw error

    const counts: Record<string, number> = { low: 0, med: 0, high: 0 }
    for (const row of data ?? []) {
      counts[row.severity] = (counts[row.severity] ?? 0) + 1
    }
    return counts
  },
}
