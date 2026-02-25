import type { SupabaseClient } from '@supabase/supabase-js'
import type { NotificationOutboxItem, NotificationChannel } from '../types'

export const notificationService = {
  async enqueue(
    supabase: SupabaseClient,
    orgId: string,
    channel: NotificationChannel,
    recipients: string[],
    subject: string,
    body: string
  ): Promise<string> {
    const { data, error } = await supabase
      .from('notification_outbox')
      .insert({
        org_id: orgId,
        channel,
        recipients,
        subject,
        body,
      })
      .select('id')
      .single()
    if (error) throw error
    return data.id as string
  },

  async claimPending(
    supabase: SupabaseClient,
    limit = 10
  ): Promise<NotificationOutboxItem[]> {
    const { data: pending, error: fetchError } = await supabase
      .from('notification_outbox')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(limit)

    if (fetchError || !pending?.length) return []

    const ids = pending.map((n) => n.id)
    const { error: updateError } = await supabase
      .from('notification_outbox')
      .update({ status: 'sent', sent_at: new Date().toISOString() })
      .in('id', ids)

    if (updateError) throw updateError
    return pending as NotificationOutboxItem[]
  },

  async markSent(
    supabase: SupabaseClient,
    notificationId: string
  ): Promise<void> {
    const { error } = await supabase
      .from('notification_outbox')
      .update({ status: 'sent', sent_at: new Date().toISOString() })
      .eq('id', notificationId)
    if (error) throw error
  },

  async markFailed(
    supabase: SupabaseClient,
    notificationId: string
  ): Promise<void> {
    const { error } = await supabase
      .from('notification_outbox')
      .update({ status: 'failed' })
      .eq('id', notificationId)
    if (error) throw error
  },
}
