import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import { simulateDrift } from '../packages/module-compliance/src/server/drift-simulator'

const POLL_INTERVAL_MS = 2000

function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
    process.exit(1)
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

async function processJob(supabase: ReturnType<typeof createServiceClient>) {
  // Claim a pending job
  const { data: job, error: fetchError } = await supabase
    .from('job_queue')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (fetchError) {
    console.error('Error fetching job:', fetchError.message)
    return false
  }

  if (!job) return false

  // Claim it
  const { data: claimed, error: claimError } = await supabase
    .from('job_queue')
    .update({ status: 'claimed', claimed_at: new Date().toISOString() })
    .eq('id', job.id)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle()

  if (claimError || !claimed) return false

  console.log(`[worker] Claimed job ${claimed.id} (${claimed.job_type})`)

  try {
    if (claimed.job_type === 'compliance.check.run') {
      await runComplianceCheck(supabase, claimed)
    } else {
      console.log(`[worker] Unknown job type: ${claimed.job_type}`)
    }

    // Mark completed
    await supabase
      .from('job_queue')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', claimed.id)

    console.log(`[worker] Completed job ${claimed.id}`)
    return true
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error(`[worker] Job ${claimed.id} failed:`, message)

    await supabase
      .from('job_queue')
      .update({
        status: 'failed',
        completed_at: new Date().toISOString(),
        error: message,
      })
      .eq('id', claimed.id)

    return true
  }
}

async function runComplianceCheck(
  supabase: ReturnType<typeof createServiceClient>,
  job: { id: string; org_id: string; payload: Record<string, unknown> }
) {
  const checkId = job.payload.check_id as string
  const policyId = job.payload.policy_id as string

  if (!checkId || !policyId) {
    throw new Error('Missing check_id or policy_id in payload')
  }

  // Fetch the policy for its source_value
  const { data: policy, error: policyError } = await supabase
    .from('compliance_policies')
    .select('source_value')
    .eq('id', policyId)
    .single()

  if (policyError || !policy) {
    throw new Error(`Policy ${policyId} not found`)
  }

  // Track run event
  await supabase.rpc('insert_usage_event', {
    _org_id: job.org_id,
    _user_id: null,
    _event_type: 'check.run.completed',
    _metadata: { check_id: checkId },
  })

  // Simulate drift
  const result = simulateDrift(policy.source_value)

  console.log(
    `[worker] Check ${checkId}: drift=${result.hasDrift}, severity=${result.severity}`
  )

  if (result.hasDrift) {
    // Insert finding
    const { data: finding, error: findingError } = await supabase
      .from('compliance_findings')
      .insert({
        org_id: job.org_id,
        policy_id: policyId,
        check_id: checkId,
        severity: result.severity,
        message: result.message,
      })
      .select('id')
      .single()

    if (findingError) {
      console.error('[worker] Error inserting finding:', findingError.message)
    } else {
      // Track finding event
      await supabase.rpc('insert_usage_event', {
        _org_id: job.org_id,
        _user_id: null,
        _event_type: 'finding.created',
        _metadata: { finding_id: finding.id, severity: result.severity },
      })

      // Audit log
      await supabase.rpc('insert_audit_log', {
        _org_id: job.org_id,
        _user_id: null,
        _action: 'finding.created',
        _entity_type: 'compliance_finding',
        _entity_id: finding.id,
        _metadata: { severity: result.severity },
      })

      console.log(`[worker] Created finding ${finding.id} (${result.severity})`)

      // If high severity, enqueue notification
      if (result.severity === 'high') {
        const { data: reminderSettings } = await supabase
          .from('compliance_reminder_settings')
          .select('*')
          .eq('org_id', job.org_id)
          .maybeSingle()

        if (reminderSettings?.enabled) {
          await supabase.from('notification_outbox').insert({
            org_id: job.org_id,
            channel: reminderSettings.channel,
            recipients: reminderSettings.recipients,
            subject: `High severity finding: ${policy.source_value.slice(0, 50)}`,
            body: result.message,
          })
          console.log('[worker] Enqueued high-severity notification')
        }
      }
    }
  }

  // Update next_run_at
  const { data: check } = await supabase
    .from('compliance_checks')
    .select('frequency')
    .eq('id', checkId)
    .single()

  if (check) {
    const now = new Date()
    let nextRun: Date
    switch (check.frequency) {
      case 'daily':
        nextRun = new Date(now.getTime() + 24 * 60 * 60 * 1000)
        break
      case 'weekly':
        nextRun = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
        break
      case 'monthly':
        nextRun = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        break
      default:
        nextRun = new Date(now.getTime() + 24 * 60 * 60 * 1000)
    }

    await supabase
      .from('compliance_checks')
      .update({ next_run_at: nextRun.toISOString() })
      .eq('id', checkId)
  }
}

async function main() {
  console.log('[worker:jobs] Starting job worker...')
  const supabase = createServiceClient()

  while (true) {
    const processed = await processJob(supabase)
    if (!processed) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS))
    }
  }
}

main().catch((err) => {
  console.error('[worker:jobs] Fatal error:', err)
  process.exit(1)
})
