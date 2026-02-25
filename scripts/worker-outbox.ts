import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const POLL_INTERVAL_MS = 3000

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

async function drainOutbox(supabase: ReturnType<typeof createServiceClient>) {
  const { data: pending, error } = await supabase
    .from('notification_outbox')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(10)

  if (error) {
    console.error('[worker:outbox] Error fetching outbox:', error.message)
    return 0
  }

  if (!pending || pending.length === 0) return 0

  let processed = 0
  for (const notification of pending) {
    try {
      // Default: log the notification. In production, send email/webhook here.
      console.log(
        `[worker:outbox] SEND [${notification.channel}] to=${JSON.stringify(notification.recipients)} subject="${notification.subject}"`
      )
      console.log(`[worker:outbox]   body: ${notification.body?.slice(0, 200)}`)

      await supabase
        .from('notification_outbox')
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('id', notification.id)

      processed++
    } catch (err) {
      console.error(
        `[worker:outbox] Failed to send ${notification.id}:`,
        err instanceof Error ? err.message : err
      )
      await supabase
        .from('notification_outbox')
        .update({ status: 'failed' })
        .eq('id', notification.id)
    }
  }

  return processed
}

async function main() {
  console.log('[worker:outbox] Starting outbox worker...')
  const supabase = createServiceClient()

  while (true) {
    const count = await drainOutbox(supabase)
    if (count > 0) {
      console.log(`[worker:outbox] Processed ${count} notifications`)
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS))
  }
}

main().catch((err) => {
  console.error('[worker:outbox] Fatal error:', err)
  process.exit(1)
})
