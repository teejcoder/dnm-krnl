import type { SupabaseClient } from '@supabase/supabase-js'

export const usageService = {
  async trackEvent(
    supabase: SupabaseClient,
    orgId: string,
    userId: string | null,
    eventType: string,
    metadata: Record<string, unknown> = {}
  ): Promise<string> {
    const { data, error } = await supabase.rpc('insert_usage_event', {
      _org_id: orgId,
      _user_id: userId,
      _event_type: eventType,
      _metadata: metadata,
    })
    if (error) throw error
    return data as string
  },

  async getMonthlyCount(
    supabase: SupabaseClient,
    orgId: string,
    eventType: string
  ): Promise<number> {
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const { data, error } = await supabase
      .from('usage_daily_rollups')
      .select('count')
      .eq('org_id', orgId)
      .eq('event_type', eventType)
      .gte('date', startOfMonth.toISOString().split('T')[0])

    if (error) throw error
    return (data ?? []).reduce((sum, row) => sum + (row.count ?? 0), 0)
  },

  async getCount(
    supabase: SupabaseClient,
    orgId: string,
    tableName: string
  ): Promise<number> {
    const { count, error } = await supabase
      .from(tableName)
      .select('*', { count: 'exact', head: true })
      .eq('org_id', orgId)

    if (error) throw error
    return count ?? 0
  },
}
