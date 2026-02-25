import type { SupabaseClient } from '@supabase/supabase-js'
import type { JobQueueItem } from '../types'

export const jobService = {
  async enqueue(
    supabase: SupabaseClient,
    orgId: string,
    jobType: string,
    payload: Record<string, unknown> = {}
  ): Promise<string> {
    const { data, error } = await supabase
      .from('job_queue')
      .insert({ org_id: orgId, job_type: jobType, payload })
      .select('id')
      .single()
    if (error) throw error
    return data.id as string
  },

  async claimJob(
    supabase: SupabaseClient,
    jobTypes?: string[]
  ): Promise<JobQueueItem | null> {
    // Atomically claim the oldest pending job
    let query = supabase
      .from('job_queue')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()

    if (jobTypes && jobTypes.length > 0) {
      query = supabase
        .from('job_queue')
        .select('*')
        .eq('status', 'pending')
        .in('job_type', jobTypes)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle()
    }

    const { data: job, error: fetchError } = await query
    if (fetchError || !job) return null

    // Try to claim it
    const { data: claimed, error: claimError } = await supabase
      .from('job_queue')
      .update({ status: 'claimed', claimed_at: new Date().toISOString() })
      .eq('id', job.id)
      .eq('status', 'pending') // Optimistic lock
      .select('*')
      .maybeSingle()

    if (claimError || !claimed) return null
    return claimed as JobQueueItem
  },

  async completeJob(
    supabase: SupabaseClient,
    jobId: string
  ): Promise<void> {
    const { error } = await supabase
      .from('job_queue')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', jobId)
    if (error) throw error
  },

  async failJob(
    supabase: SupabaseClient,
    jobId: string,
    errorMessage: string
  ): Promise<void> {
    const { error } = await supabase
      .from('job_queue')
      .update({
        status: 'failed',
        completed_at: new Date().toISOString(),
        error: errorMessage,
      })
      .eq('id', jobId)
    if (error) throw error
  },
}
