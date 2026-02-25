import type { SupabaseClient } from '@supabase/supabase-js'
import type { AuditLogEntry } from '../types'

export const auditService = {
  async append(
    supabase: SupabaseClient,
    orgId: string,
    userId: string | null,
    action: string,
    entityType?: string,
    entityId?: string,
    metadata: Record<string, unknown> = {}
  ): Promise<string> {
    const { data, error } = await supabase.rpc('insert_audit_log', {
      _org_id: orgId,
      _user_id: userId,
      _action: action,
      _entity_type: entityType ?? null,
      _entity_id: entityId ?? null,
      _metadata: metadata,
    })
    if (error) throw error
    return data as string
  },

  async list(
    supabase: SupabaseClient,
    orgId: string,
    opts: { limit?: number; offset?: number } = {}
  ): Promise<AuditLogEntry[]> {
    const limit = opts.limit ?? 50
    const offset = opts.offset ?? 0

    const { data, error } = await supabase
      .from('audit_log')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) throw error
    return (data ?? []) as AuditLogEntry[]
  },
}
