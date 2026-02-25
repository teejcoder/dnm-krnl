import type { SupabaseClient } from '@supabase/supabase-js'
import type { ComplianceReminderSettings } from '../types'

export const reminderService = {
  async get(
    supabase: SupabaseClient,
    orgId: string
  ): Promise<ComplianceReminderSettings | null> {
    const { data, error } = await supabase
      .from('compliance_reminder_settings')
      .select('*')
      .eq('org_id', orgId)
      .maybeSingle()
    if (error) throw error
    return data as ComplianceReminderSettings | null
  },

  async upsert(
    supabase: SupabaseClient,
    orgId: string,
    settings: {
      channel: 'email' | 'webhook'
      recipients: string[]
      enabled: boolean
    }
  ): Promise<void> {
    const { error } = await supabase
      .from('compliance_reminder_settings')
      .upsert({
        org_id: orgId,
        channel: settings.channel,
        recipients: settings.recipients,
        enabled: settings.enabled,
      })
    if (error) throw error
  },
}
