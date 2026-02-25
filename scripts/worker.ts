import 'dotenv/config'

// Run both workers in a single process
console.log('[worker] Starting combined worker (jobs + outbox)...')

import('./worker-jobs')
import('./worker-outbox')
